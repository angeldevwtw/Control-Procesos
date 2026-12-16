using System.Security.Claims;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record Ingreso(string Login, string Clave, string? Nueva);
public record CambioClave(string Actual, string Nueva);

/// <summary>Entrar con usuario y clave propios de la aplicación, salir y cambiar la clave.</summary>
public static class EndpointsSesion
{
    public const string PoliticaIngreso = "ingreso";
    private const string ClaimSello = "sello";
    private const int IntentosAntesDeBloquear = 5;
    private static readonly TimeSpan Bloqueo = TimeSpan.FromMinutes(15);
    // para que una cuenta que no existe tarde lo mismo que una clave equivocada
    private static readonly string HashDeRelleno = Claves.Cifrar(Guid.NewGuid().ToString());

    public static void MapSesion(this IEndpointRouteBuilder rutas)
    {
        var sesion = rutas.MapGroup("/api/sesion");
        sesion.MapPost("/", Entrar).RequireRateLimiting(PoliticaIngreso);
        sesion.MapDelete("/", Salir);
        sesion.MapGet("/", (ClaimsPrincipal p) => Results.Ok(new { nombre = p.Identity!.Name })).RequireAuthorization();
        sesion.MapPost("/clave", CambiarClave).RequireAuthorization().RequireRateLimiting(PoliticaIngreso);
    }

    private static async Task<IResult> Entrar(Ingreso ingreso, ContextoControl db, HttpContext http)
    {
        const string rechazo = "Usuario o clave incorrectos";
        var login = ingreso.Login.Trim();
        var cuenta = await db.Cuentas.SingleOrDefaultAsync(c => c.Login == login);
        if (cuenta is null || !cuenta.Activa)
        {
            Claves.Coincide(ingreso.Clave, HashDeRelleno);
            return Problema(rechazo);
        }
        if (cuenta.BloqueadaHasta > DateTimeOffset.Now)
            return Problema($"Cuenta bloqueada por intentos fallidos. Prueba de nuevo después de las {cuenta.BloqueadaHasta:HH:mm}");
        if (!Claves.Coincide(ingreso.Clave, cuenta.ClaveHash))
        {
            cuenta.IntentosFallidos++;
            if (cuenta.IntentosFallidos >= IntentosAntesDeBloquear)
            {
                cuenta.BloqueadaHasta = DateTimeOffset.Now.Add(Bloqueo);
                cuenta.IntentosFallidos = 0;
            }
            await db.SaveChangesAsync();
            return Problema(rechazo);
        }

        cuenta.IntentosFallidos = 0;
        cuenta.BloqueadaHasta = null;
        if (cuenta.DebeCambiarClave)
        {
            // con la clave temporal no se abre sesión: primero se cambia
            if (string.IsNullOrEmpty(ingreso.Nueva))
            {
                await db.SaveChangesAsync();
                return Results.Conflict(new { debeCambiarClave = true });
            }
            if (Claves.ProblemaConNueva(ingreso.Nueva, cuenta.Login) is { } problema) return Problema(problema);
            if (ingreso.Nueva == ingreso.Clave) return Problema("La clave nueva debe ser distinta de la temporal");
            PonerClave(cuenta, ingreso.Nueva);
        }
        await db.SaveChangesAsync();
        await AbrirSesion(http, cuenta);
        return Results.NoContent();
    }

    private static async Task<IResult> CambiarClave(CambioClave cambio, ClaimsPrincipal p, ContextoControl db, HttpContext http)
    {
        var cuenta = await db.Cuentas.SingleAsync(c => c.Id == p.CuentaId());
        if (!Claves.Coincide(cambio.Actual, cuenta.ClaveHash)) return Problema("La clave actual no es correcta");
        if (Claves.ProblemaConNueva(cambio.Nueva, cuenta.Login) is { } problema) return Problema(problema);
        PonerClave(cuenta, cambio.Nueva);
        await db.SaveChangesAsync();
        // el sello cambió: se vuelve a abrir la sesión de este navegador y las demás quedan cerradas
        await AbrirSesion(http, cuenta);
        return Results.NoContent();
    }

    private static async Task Salir(HttpContext http)
    {
        await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        http.Response.StatusCode = StatusCodes.Status204NoContent;
    }

    private static void PonerClave(Cuenta cuenta, string clave)
    {
        cuenta.ClaveHash = Claves.Cifrar(clave);
        cuenta.DebeCambiarClave = false;
        cuenta.Sello = Guid.NewGuid().ToString("N");
    }

    public static Task AbrirSesion(HttpContext http, Cuenta cuenta)
    {
        var identidad = new ClaimsIdentity([
            new Claim(ClaimTypes.NameIdentifier, cuenta.Id.ToString()),
            new Claim(ClaimTypes.Name, cuenta.Nombre),
            new Claim(ClaimSello, cuenta.Sello),
        ], CookieAuthenticationDefaults.AuthenticationScheme);
        return http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identidad));
    }

    /// <summary>En cada petición: la sesión deja de valer si la cuenta se desactivó o se cambió la clave en otro lado.</summary>
    public static async Task Validar(CookieValidatePrincipalContext contexto)
    {
        var db = contexto.HttpContext.RequestServices.GetRequiredService<ContextoControl>();
        var id = contexto.Principal!.CuentaId();
        var sello = contexto.Principal!.FindFirstValue(ClaimSello);
        if (!await db.Cuentas.AnyAsync(c => c.Id == id && c.Activa && c.Sello == sello))
        {
            contexto.RejectPrincipal();
            await contexto.HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        }
    }

    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
