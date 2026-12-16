using System.Security.Claims;
using System.Text.Json;
using ControlProcesos.Catalogo;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

/// <summary>
/// Lectura por espacio, con la misma forma que hoy usa la pantalla: el catálogo como el de datos/catalogo.js
/// y el estado como el que se guarda en el navegador. Así la pantalla cambia de fuente sin cambiar su lógica.
/// Cada quien ve solo los espacios en los que tiene usuario.
/// </summary>
public static class EndpointsEspacios
{
    public static void MapEspacios(this IEndpointRouteBuilder rutas)
    {
        var api = rutas.MapGroup("/api/espacios").RequireAuthorization();
        api.MapGet("/", ListarEspacios);
        api.MapGet("/{id}/catalogo", LeerCatalogo);
        api.MapGet("/{id}/estado", LeerEstado);
    }

    public static IQueryable<string> EspaciosDe(this ContextoControl db, ClaimsPrincipal p)
    {
        var cuenta = p.CuentaId();
        return db.Usuarios.Where(u => u.CuentaId == cuenta).Select(u => u.EspacioId);
    }

    private static async Task<IResult> ListarEspacios(ContextoControl db, ClaimsPrincipal p) =>
        Results.Ok(await db.Espacios.Where(e => db.EspaciosDe(p).Contains(e.Id)).OrderBy(e => e.Id)
            .Select(e => new { espacio = e.Id, contexto = new ContextoEspacio(e.Pais, e.Grupo, e.Empresa, e.Proyecto) })
            .ToListAsync());

    private static async Task<IResult> LeerCatalogo(string id, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, id) is not { } u) return Results.NotFound();
        return Results.Ok((await Catalogos(db, new() { [id] = await Alcance.De(u, db) })).Single());
    }

    private static async Task<IResult> LeerEstado(string id, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, id) is not { } u) return Results.NotFound();
        var espacio = await db.Espacios.AsNoTracking().SingleAsync(e => e.Id == id);
        return Results.Ok(await EstadoEspacio.Armar(espacio, db, await Alcance.De(u, db)));
    }

    /// <summary>El catálogo de cada espacio recortado al alcance de quien lo pide.</summary>
    public static async Task<List<CatalogoEspacio>> Catalogos(ContextoControl db, Dictionary<string, Alcance> alcances)
    {
        var ids = alcances.Keys.ToList();
        var espacios = await db.Espacios.AsNoTracking()
            .Include(e => e.Coordinaciones).Include(e => e.Filiales).Include(e => e.Actividades).ThenInclude(a => a.Responsables)
            .Include(e => e.Actividades).ThenInclude(a => a.Banderas)
            .AsSplitQuery()
            .Where(e => ids.Contains(e.Id)).OrderBy(e => e.Id)
            .ToListAsync();
        var banderas = (await db.Banderas.AsNoTracking().Where(b => ids.Contains(b.EspacioId)).OrderBy(b => b.Orden).ToListAsync()).ToLookup(b => b.EspacioId);
        var objetivos = (await db.ObjetivosProceso.AsNoTracking().Where(o => ids.Contains(o.EspacioId)).ToListAsync()).ToLookup(o => o.EspacioId);
        return espacios.Select(espacio =>
        {
            var alcance = alcances[espacio.Id];
            return new CatalogoEspacio(
                espacio.Id,
                new ContextoEspacio(espacio.Pais, espacio.Grupo, espacio.Empresa, espacio.Proyecto),
                espacio.Filiales.OrderBy(f => f.Orden).Select(f => f.Nombre).ToList(),
                espacio.Coordinaciones.Where(c => alcance.VeCoordinacion(c.Nombre)).ToDictionary(c => c.Nombre, c => c.Lider),
                espacio.Actividades.Where(a => alcance.VeActividad(a.Codigo)).OrderBy(a => a.Codigo).Select(ACatalogo).ToList(),
                banderas[espacio.Id].Select(b => new BanderaCatalogo(b.Nombre, b.Descripcion, b.Color)).ToList(),
                objetivos[espacio.Id].ToDictionary(o => LlaveProceso(o.Ramo, o.Proceso), o => o.Objetivo));
        }).ToList();
    }

    public static ActividadCatalogo ACatalogo(Actividad a) => new(
        a.Codigo, a.Ramo, a.Proceso, a.Nombre, a.Periodicidad, JsonSerializer.Deserialize<JsonElement>(a.Regla), a.FechaPorConfirmar,
        a.ComentarioFecha, a.Insumo, a.Entregable, a.Responsables.OrderBy(r => r.Orden).Select(r => r.Nombre).ToList(), a.Backup,
        a.Coordinacion, a.Filial, a.Aseguradora, a.Observaciones, a.Riesgos, a.Obligacion, a.Factores,
        a.VigenteDesde?.ToString("yyyy-MM-dd"), a.Baja?.ToString("yyyy-MM-dd"), ReglasAnteriores(a.ReglasAnteriores),
        a.Banderas.Select(b => b.Bandera).Order().ToList());

    /// <summary>Cómo se nombra un proceso en los objetivos del catálogo (objetivoDe en consultas.js).</summary>
    public static string LlaveProceso(string ramo, string proceso) => $"{ramo} › {proceso}";

    public static List<ReglaAnterior> ReglasAnteriores(string json) =>
        string.IsNullOrWhiteSpace(json) ? [] : JsonSerializer.Deserialize<List<ReglaAnterior>>(json, ArchivoCatalogo.Formato) ?? [];
}
