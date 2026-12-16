using System.Security.Claims;
using System.Text.Json;
using ControlProcesos.Asistente;
using ControlProcesos.Catalogo;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace ControlProcesos.Api;

/// <summary>
/// La pantalla carga sus datos con &lt;script&gt; antes de arrancar. Con servidor esos dos archivos se arman desde la base
/// para la persona que entró, en lugar de los fijos de mvp/js/datos: así la pantalla no cambia su forma de arrancar.
/// </summary>
public static class EndpointsPantalla
{
    public static void MapPantalla(this IEndpointRouteBuilder rutas)
    {
        // son datos de la persona: no se guardan en caché
        var datos = rutas.MapGroup("/js/datos").RequireAuthorization()
            .AddEndpointFilter(async (c, siguiente) =>
            {
                c.HttpContext.Response.Headers.CacheControl = "no-store";
                return await siguiente(c);
            });
        datos.MapGet("/catalogo.js", Catalogo);
        datos.MapGet("/servidor.js", Servidor);
    }

    private static async Task<IResult> Catalogo(ContextoControl db, ClaimsPrincipal p) =>
        Script("ESPACIOS", await EndpointsEspacios.Catalogos(db, await Alcances(db, p.CuentaId())));

    private static async Task<Dictionary<string, Alcance>> Alcances(ContextoControl db, int cuenta)
    {
        var alcances = new Dictionary<string, Alcance>();
        foreach (var u in await db.Usuarios.AsNoTracking().Where(u => u.CuentaId == cuenta).ToListAsync())
            alcances[u.EspacioId] = await Alcance.De(u, db);
        return alcances;
    }

    private static async Task<IResult> Servidor(ContextoControl db, ClaimsPrincipal p, IOptions<OpcionesAsistente> asistente)
    {
        var cuenta = await db.Cuentas.AsNoTracking().SingleAsync(c => c.Id == p.CuentaId());
        var usuarios = await db.Usuarios.AsNoTracking().Where(u => u.CuentaId == cuenta.Id).ToListAsync();
        var ids = usuarios.Select(u => u.EspacioId).ToList();
        var espacios = await db.Espacios.AsNoTracking().Where(e => ids.Contains(e.Id)).ToListAsync();
        var estados = new Dictionary<string, object>();
        foreach (var espacio in espacios)
            estados[espacio.Id] = await EstadoEspacio.Armar(espacio, db, await Alcance.De(usuarios.Single(u => u.EspacioId == espacio.Id), db));
        return Script("SERVIDOR", new
        {
            cuenta = new { nombre = cuenta.Nombre, login = cuenta.Login, administrador = cuenta.Administrador },
            usuarios = usuarios.ToDictionary(u => u.EspacioId, u => new { id = u.Nombre, nombre = u.Nombre, rol = u.Rol, coordinacion = u.Coordinacion }),
            estados,
            // si hay modelo aprobado y cómo se llama; la llave y la dirección se quedan en el servidor
            asistente = new { modelo = asistente.Value.Activo, nombre = asistente.Value.Activo ? asistente.Value.NombreVisible : "" },
        });
    }

    // System.Text.Json escapa < > & y lo no ASCII, así que el JSON va tal cual como expresión de JavaScript
    private static IResult Script(string variable, object datos)
    {
        var json = JsonSerializer.Serialize(datos, ArchivoCatalogo.Formato);
        return Results.Text($"window.{variable} = {json};\n", "text/javascript; charset=utf-8");
    }
}
