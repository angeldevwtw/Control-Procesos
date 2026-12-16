using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ControlProcesos.Catalogo;
using ControlProcesos.Cuentas;
using ControlProcesos.Datos;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ControlProcesos.Pruebas;

/// <summary>
/// La aplicación completa contra una base propia en LocalDB (Automatizaciones_Pruebas_...), con el check list de mvp/ cargado
/// y cuatro cuentas: dirección, la líder de Operativa y dos analistas. La base se crea al empezar y se borra al terminar,
/// así las pruebas nunca tocan la base de desarrollo ni la del servidor.
/// </summary>
public sealed class Servidor : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string Espacio = "co-grupo-cibest-bancolombia-empleados";
    public const string Clave = "PruebaAutomatica2026!";
    public const string Direccion = "Dirección de Operaciones", Lider = "Juliana Zapata", Analista = "Daniela Manco", OtraAnalista = "Isabel Vidales";

    public static readonly string Raiz = BuscarRaiz();
    public readonly string Conexion = $"Server=(localdb)\\MSSQLLocalDB;Database=Automatizaciones_Pruebas_{Guid.NewGuid():N};Trusted_Connection=True;TrustServerCertificate=True";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseContentRoot(Path.Combine(Raiz, "servidor", "ControlProcesos"));
        builder.UseSetting("ConnectionStrings:Control", Conexion);
        builder.UseSetting("Pantalla:Ruta", Path.Combine(Raiz, "mvp"));
        builder.UseSetting("Envio:Modo", "apagado");
        builder.UseSetting("Ingreso:IntentosPorMinuto", "100000");
    }

    async Task IAsyncLifetime.InitializeAsync()
    {
        // la base se crea antes de arrancar la aplicación, que al arrancar ya lee de ella sus llaves de sesión
        await using (var nueva = Contexto()) await nueva.Database.MigrateAsync();
        using var alcance = Services.CreateScope();
        var db = alcance.ServiceProvider.GetRequiredService<ContextoControl>();
        await alcance.ServiceProvider.GetRequiredService<ImportadorCatalogo>().Importar(ArchivoCatalogo.Leer(Path.Combine(Raiz, "mvp", "js", "datos", "catalogo.js")));
        var cuentas = alcance.ServiceProvider.GetRequiredService<AdministracionCuentas>();
        foreach (var (login, nombre, rol, coordinacion, admin) in new[]
                 {
                     ("direccion", Direccion, "direccion", (string?)null, true), ("jzapata", Lider, "lider", "Operativa", false),
                     ("dmanco", Analista, "analista", "Operativa", false), ("ivid", OtraAnalista, "analista", "Operativa", false),
                 })
        {
            var (cuenta, r) = await cuentas.Crear(login, nombre, Clave, admin, new Acceso(Espacio, rol, coordinacion));
            if (cuenta is null) throw new InvalidOperationException($"No se creó la cuenta {login}: {r.Error}");
        }
        await db.Cuentas.ExecuteUpdateAsync(s => s.SetProperty(c => c.DebeCambiarClave, false));
    }

    /// <summary>Primero se apaga la aplicación (que deja de usar la base) y luego se borra la base de pruebas.</summary>
    async Task IAsyncLifetime.DisposeAsync()
    {
        await DisposeAsync();
        await using var db = Contexto();
        Microsoft.Data.SqlClient.SqlConnection.ClearAllPools();
        await db.Database.EnsureDeletedAsync();
    }

    private ContextoControl Contexto() => new(new DbContextOptionsBuilder<ContextoControl>()
        .UseSqlServer(Conexion, sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", ContextoControl.Esquema)).Options);

    /// <summary>Un navegador con la sesión de esa cuenta abierta.</summary>
    public async Task<Cliente> Entrar(string login, string clave = Clave)
    {
        var http = CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var r = await http.PostAsJsonAsync("/api/sesion", new { login, clave });
        if (r.StatusCode != HttpStatusCode.NoContent) throw new InvalidOperationException($"{login} no pudo entrar: {r.StatusCode}");
        return new Cliente(http);
    }

    public Cliente SinSesion() => new(CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true }));

    public T Con<T>(Func<ContextoControl, T> consulta)
    {
        using var alcance = Services.CreateScope();
        return consulta(alcance.ServiceProvider.GetRequiredService<ContextoControl>());
    }

    public async Task<T> Usar<T>(Func<IServiceProvider, Task<T>> accion)
    {
        using var alcance = Services.CreateScope();
        return await accion(alcance.ServiceProvider);
    }

    private static string BuscarRaiz()
    {
        for (var d = new DirectoryInfo(AppContext.BaseDirectory); d is not null; d = d.Parent)
            if (Directory.Exists(Path.Combine(d.FullName, "mvp")) && Directory.Exists(Path.Combine(d.FullName, "servidor")))
                return d.FullName;
        throw new DirectoryNotFoundException("No encuentro la carpeta del proyecto (con mvp/ y servidor/)");
    }
}

/// <summary>Respuesta de la API: el código, el cuerpo en JSON si lo hay y el detalle del error.</summary>
public record Respuesta(HttpStatusCode Estado, JsonElement Cuerpo, string Detalle)
{
    public int Codigo => (int)Estado;
}

public class Cliente(HttpClient http)
{
    public HttpClient Http => http;

    public Task<Respuesta> Get(string ruta) => Enviar(HttpMethod.Get, ruta, null);
    public Task<Respuesta> Post(string ruta, object? cuerpo = null) => Enviar(HttpMethod.Post, ruta, cuerpo);
    public Task<Respuesta> Put(string ruta, object? cuerpo = null) => Enviar(HttpMethod.Put, ruta, cuerpo);
    public Task<Respuesta> Delete(string ruta) => Enviar(HttpMethod.Delete, ruta, null);

    /// <summary>Rutas relativas al espacio de pruebas: "equipo" es /api/espacios/{espacio}/equipo.</summary>
    public static string En(string ruta) => $"/api/espacios/{Servidor.Espacio}/{ruta}";

    public async Task<JsonElement> Catalogo() => (await Get(En("catalogo"))).Cuerpo;
    public async Task<JsonElement> Estado() => (await Get(En("estado"))).Cuerpo;

    private async Task<Respuesta> Enviar(HttpMethod metodo, string ruta, object? cuerpo)
    {
        using var pedido = new HttpRequestMessage(metodo, ruta.StartsWith('/') ? ruta : En(ruta));
        if (cuerpo is not null) pedido.Content = JsonContent.Create(cuerpo);
        using var r = await http.SendAsync(pedido);
        var texto = await r.Content.ReadAsStringAsync();
        var json = texto.Length > 0 && texto[0] is '{' or '[' ? JsonDocument.Parse(texto).RootElement.Clone() : default;
        var detalle = json.ValueKind == JsonValueKind.Object && json.TryGetProperty("detail", out var d) ? d.GetString() ?? "" : "";
        return new Respuesta(r.StatusCode, json, detalle);
    }
}

[CollectionDefinition(Nombre)]
public class ColeccionServidor : ICollectionFixture<Servidor>
{
    public const string Nombre = "Servidor";
}
