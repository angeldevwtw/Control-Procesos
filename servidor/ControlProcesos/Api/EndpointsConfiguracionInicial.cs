using System.Net;
using ControlProcesos.Cuentas;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record PrimerAdministrador(string Login, string Nombre, string Clave);

/// <summary>
/// La primera cuenta, de administrador, se crea en la página de ingreso y no por consola. Solo se puede mientras
/// no exista ninguna cuenta y desde el propio servidor (escritorio remoto): así nadie más se adelanta desde la red.
/// </summary>
public static class EndpointsConfiguracionInicial
{
    public static void MapConfiguracionInicial(this IEndpointRouteBuilder rutas)
    {
        var inicial = rutas.MapGroup("/api/configuracion-inicial");
        inicial.MapGet("/", async (ContextoControl db, HttpContext http) =>
            Results.Ok(new { pendiente = DesdeElServidor(http) && !await db.Cuentas.AnyAsync() }));
        inicial.MapPost("/", Crear).RequireRateLimiting(EndpointsSesion.PoliticaIngreso);
    }

    private static async Task<IResult> Crear(PrimerAdministrador datos, ContextoControl db, AdministracionCuentas cuentas, HttpContext http)
    {
        if (!DesdeElServidor(http) || await db.Cuentas.AnyAsync()) return Results.Forbid();
        if (Claves.ProblemaConNueva(datos.Clave, datos.Login.Trim()) is { } problema) return Problema(problema);
        var espacios = await db.Espacios.OrderBy(e => e.Id).Select(e => e.Id).ToListAsync();
        if (espacios.Count == 0) return Problema("Primero hay que cargar el catálogo (importar-catalogo)");

        // dirección en todos los espacios; la clave la eligió la persona, así que no es temporal
        var (cuenta, resultado) = await cuentas.Crear(datos.Login, datos.Nombre, datos.Clave, true, new Acceso(espacios[0], "direccion", null));
        if (cuenta is null) return Problema(resultado.Error!);
        foreach (var espacio in espacios.Skip(1)) await cuentas.DarAcceso(cuenta, new Acceso(espacio, "direccion", null));
        cuenta.DebeCambiarClave = false;
        await db.SaveChangesAsync();
        await EndpointsSesion.AbrirSesion(http, cuenta);
        return Results.NoContent();
    }

    /// <summary>Quien abre la página en el propio servidor llega desde la misma dirección en la que el servidor escucha.</summary>
    private static bool DesdeElServidor(HttpContext http)
    {
        var remota = http.Connection.RemoteIpAddress;
        return remota is not null && (IPAddress.IsLoopback(remota) || remota.Equals(http.Connection.LocalIpAddress));
    }

    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
