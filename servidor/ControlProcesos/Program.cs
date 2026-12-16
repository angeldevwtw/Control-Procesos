using System.Threading.RateLimiting;
using ControlProcesos.Api;
using ControlProcesos.Catalogo;
using ControlProcesos.Cuentas;
using ControlProcesos.Datos;
using ControlProcesos.Asistente;
using ControlProcesos.Envio;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);
var conexion = builder.Configuration.GetConnectionString("Control")
               ?? throw new InvalidOperationException("Falta la cadena de conexión ConnectionStrings:Control");
// en el SQL Server hay bases de otros equipos: la aplicación se niega a arrancar si la conexión apunta a otra
var baseDatos = new SqlConnectionStringBuilder(conexion).InitialCatalog;
if (!baseDatos.StartsWith(ContextoControl.PrefijoBase, StringComparison.OrdinalIgnoreCase))
    throw new InvalidOperationException($"La conexión apunta a la base '{baseDatos}'; solo se permite una que empiece por '{ContextoControl.PrefijoBase}'");
builder.Services.AddDbContext<ContextoControl>(o => o.UseSqlServer(conexion,
    sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", ContextoControl.Esquema)));
builder.Services.AddScoped<ImportadorCatalogo>();
builder.Services.AddScoped<AdministracionCuentas>();
builder.Services.AddScoped<ComandosCuentas>();
builder.Services.Configure<OpcionesEnvio>(builder.Configuration.GetSection("Envio"));
builder.Services.AddScoped<EnvioDiario>();
builder.Services.AddHttpClient(nameof(Cartero), c => c.Timeout = TimeSpan.FromSeconds(60));
builder.Services.AddHostedService<RelojEnvio>();
builder.Services.Configure<OpcionesAsistente>(builder.Configuration.GetSection("Asistente"));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<LimiteAsistente>();
builder.Services.AddHttpClient(EndpointsAsistente.ClienteHttp, c => c.Timeout = TimeSpan.FromMinutes(2));
ConfigurarSesiones(builder);

var app = builder.Build();

if (args.FirstOrDefault() == "importar-catalogo")
    return await ImportarCatalogo(app, args.ElementAtOrDefault(1));
if (args.FirstOrDefault() == "enviar-correos")
    return await EnviarCorreos(app, args[1..]);
if (ComandosCuentas.EsComando(args.FirstOrDefault()))
{
    using var alcance = app.Services.CreateScope();
    return await alcance.ServiceProvider.GetRequiredService<ComandosCuentas>().Ejecutar(args);
}

// en IIS la app vive en /ControlProcesos: sin la barra final las rutas relativas de la pantalla no resuelven
app.Use((http, siguiente) =>
{
    if (http.Request.PathBase.HasValue && http.Request.Path == "")
    {
        http.Response.Redirect($"{http.Request.PathBase}/{http.Request.QueryString}");
        return Task.CompletedTask;
    }
    http.Response.Headers.XContentTypeOptions = "nosniff";
    http.Response.Headers.XFrameOptions = "SAMEORIGIN";
    return siguiente(http);
});
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
// la pantalla de ingreso se ve como /ingreso, sin extensión; quien tenga guardado el link anterior llega igual.
// sin sesión, la pantalla principal manda a ingresar
app.Use((http, siguiente) =>
{
    var ruta = http.Request.Path.Value;
    if (ruta is "/login.html" or "/ingreso.html" ||
        (http.User.Identity?.IsAuthenticated != true && ruta is "/" or "/index.html"))
    {
        http.Response.Redirect($"{http.Request.PathBase}/ingreso");
        return Task.CompletedTask;
    }
    if (ruta == "/ingreso")
        http.Request.Path = "/ingreso.html";
    return siguiente(http);
});
// en desarrollo la pantalla se sirve directo de mvp/; publicada, de wwwroot. Las rutas de la API y los datos de la pantalla ganan sobre los archivos
var pantalla = new PhysicalFileProvider(Path.GetFullPath(app.Configuration["Pantalla:Ruta"] ?? "wwwroot", app.Environment.ContentRootPath));
app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = pantalla });
// no-cache: el navegador revalida cada archivo, así después de publicar nadie se queda con el JavaScript anterior
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = pantalla,
    OnPrepareResponse = c => c.Context.Response.Headers.CacheControl = "no-cache",
});
app.MapSesion();
app.MapEspacios();
app.MapCambios();
app.MapActividades();
app.MapEstructura();
app.MapEquipo();
app.MapBanderas();
app.MapPantalla();
app.MapAdministracion();
app.MapEnvio();
app.MapAsistente();
app.MapConfiguracionInicial();
app.Run();
return 0;

static void ConfigurarSesiones(WebApplicationBuilder builder)
{
    builder.Services.AddDataProtection().SetApplicationName("ControlProcesos").PersistKeysToDbContext<ContextoControl>();
    builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
    {
        o.Cookie.Name = "ControlProcesos.Sesion";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        o.ExpireTimeSpan = TimeSpan.FromHours(10);
        o.SlidingExpiration = true;
        // es una API: sin sesión o sin permiso responde 401/403 en vez de redirigir
        o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
        o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
        o.Events.OnValidatePrincipal = EndpointsSesion.Validar;
    });
    builder.Services.AddAuthorization();
    // contra quien prueba claves: 10 intentos por minuto desde la misma dirección, además del bloqueo por cuenta (las pruebas automáticas suben el tope)
    var intentos = builder.Configuration.GetValue("Ingreso:IntentosPorMinuto", 10);
    builder.Services.AddRateLimiter(o =>
    {
        o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
        o.AddPolicy(EndpointsSesion.PoliticaIngreso, http => RateLimitPartition.GetFixedWindowLimiter(
            http.Connection.RemoteIpAddress?.ToString() ?? "", _ => new FixedWindowRateLimiterOptions { PermitLimit = intentos, Window = TimeSpan.FromMinutes(1) }));
    });
}

static async Task<int> ImportarCatalogo(WebApplication app, string? ruta)
{
    ruta ??= Path.GetFullPath(app.Configuration["Catalogo:Ruta"] ?? throw new InvalidOperationException("Falta Catalogo:Ruta"),
        app.Environment.ContentRootPath);
    using var alcance = app.Services.CreateScope();
    var resultado = await alcance.ServiceProvider.GetRequiredService<ImportadorCatalogo>().Importar(ArchivoCatalogo.Leer(ruta));
    Console.WriteLine($"{resultado.Espacio}: {resultado.Nuevas} actividades nuevas, {resultado.Actualizadas} actualizadas ({ruta})");
    if (resultado.FueraDelCatalogo.Count > 0)
        Console.WriteLine($"Ya no vienen en el catálogo y siguen en la base: {string.Join(", ", resultado.FueraDelCatalogo)}");
    if (resultado.EditadasEnLaAplicacion.Count > 0)
        Console.WriteLine($"No se tocaron porque se editaron en la aplicación: {string.Join(", ", resultado.EditadasEnLaAplicacion)}");
    return 0;
}

// enviar-correos [espacio] [--fecha=2026-12-07] [--reporte=mensual|semanal] [--forzar]: el envío del día a mano, con el modo de Envio:Modo
static async Task<int> EnviarCorreos(WebApplication app, string[] args)
{
    string? Opcion(string nombre) => args.FirstOrDefault(a => a.StartsWith($"--{nombre}="))?.Split('=', 2)[1];
    using var alcance = app.Services.CreateScope();
    var envio = alcance.ServiceProvider.GetRequiredService<EnvioDiario>();
    var ahora = Opcion("fecha") is { } fecha ? DateOnly.Parse(fecha).ToDateTime(new TimeOnly(7, 0)) : envio.Ahora();
    var db = alcance.ServiceProvider.GetRequiredService<ContextoControl>();
    var espacios = args.FirstOrDefault(a => !a.StartsWith("--")) is { } uno ? [uno] : await db.Espacios.Select(e => e.Id).ToListAsync();
    foreach (var espacio in espacios)
    {
        var r = await envio.Ejecutar(espacio, ahora, Opcion("reporte"), args.Contains("--forzar"));
        Console.WriteLine($"{r.Espacio} · {r.Fecha}: {r.Resultado}");
        foreach (var c in r.Correos)
            Console.WriteLine($"  {c.Resultado,-11} {c.Destinatario} · {c.Rol} ({c.Alertas} alertas) -> {(c.Para == "" ? "sin correo" : c.Para)}{(c.Detalle == "" ? "" : " · " + c.Detalle)}");
    }
    if (app.Services.GetRequiredService<Microsoft.Extensions.Options.IOptions<OpcionesEnvio>>().Value is { Modo: OpcionesEnvio.Simulacro } o)
        Console.WriteLine($"Los .eml del simulacro quedan en {o.CarpetaSimulacro()}");
    return 0;
}

/// <summary>Visible para las pruebas automáticas (ControlProcesos.Pruebas).</summary>
public partial class Program;
