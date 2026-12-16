using System.Security.Claims;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record CoordinacionEnviada(string? Nombre, string? Lider);
public record FilialEnviada(string? Nombre);
public record OrdenFiliales(List<string>? Nombres);

/// <summary>
/// Coordinaciones y filiales del espacio, solo para la dirección (vistas/estructura.js). Renombrar lleva el nombre nuevo a las
/// actividades y personas que lo usan; borrar solo se puede si nadie lo usa. Cada cambio queda en CambiosAdministracion.
/// </summary>
public static class EndpointsEstructura
{
    private const int LargoNombre = 100;

    public static void MapEstructura(this IEndpointRouteBuilder rutas)
    {
        var api = rutas.MapGroup("/api/espacios/{espacio}").RequireAuthorization();
        api.MapPost("/coordinaciones", CrearCoordinacion);
        api.MapPut("/coordinaciones/{nombre}", EditarCoordinacion);
        api.MapDelete("/coordinaciones/{nombre}", BorrarCoordinacion);
        api.MapPost("/filiales", CrearFilial);
        api.MapPut("/filiales/orden", OrdenarFiliales);
        api.MapPut("/filiales/{nombre}", RenombrarFilial);
        api.MapDelete("/filiales/{nombre}", BorrarFilial);
        api.MapGet("/historial", Historial);
    }

    private static async Task<IResult> CrearCoordinacion(string espacio, CoordinacionEnviada c, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        var nombre = Texto(c.Nombre);
        if (ProblemaNombre(nombre) is { } problema) return Problema(problema);
        if (await db.Coordinaciones.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nombre)) return Problema($"Ya existe la coordinación {nombre}");
        var coordinacion = new Coordinacion { EspacioId = espacio, Nombre = nombre, Lider = "" };
        db.Coordinaciones.Add(coordinacion);
        var lider = Texto(c.Lider);
        if (lider != "" && await PonerLider(db, coordinacion, lider) is { } error) return Problema(error);
        Registrar(db, espacio, u, lider == "" ? $"Creó la coordinación {nombre}, sin líder" : $"Creó la coordinación {nombre} con {lider} como líder");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Cambia el nombre (y lo lleva a actividades y personas) o la líder; la líder anterior queda como analista de la coordinación.</summary>
    private static async Task<IResult> EditarCoordinacion(string espacio, string nombre, CoordinacionEnviada c, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        if (await db.Coordinaciones.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre) is not { } coordinacion) return Results.NotFound();
        var nuevo = Texto(c.Nombre);
        if (ProblemaNombre(nuevo) is { } problema) return Problema(problema);
        await using var transaccion = await db.Database.BeginTransactionAsync();
        if (nuevo != nombre)
        {
            if (await db.Coordinaciones.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nuevo)) return Problema($"Ya existe la coordinación {nuevo}");
            // el nombre es la llave: se crea la nueva, se mueve todo y se quita la anterior
            var renombrada = new Coordinacion { EspacioId = espacio, Nombre = nuevo, Lider = coordinacion.Lider };
            db.Coordinaciones.Remove(coordinacion);
            db.Coordinaciones.Add(renombrada);
            await db.SaveChangesAsync();
            await db.Actividades.Where(a => a.EspacioId == espacio && a.Coordinacion == nombre).ExecuteUpdateAsync(s => s.SetProperty(a => a.Coordinacion, nuevo));
            await db.Usuarios.Where(x => x.EspacioId == espacio && x.Coordinacion == nombre).ExecuteUpdateAsync(s => s.SetProperty(x => x.Coordinacion, nuevo));
            Registrar(db, espacio, u, $"Renombró la coordinación {nombre} a {nuevo}");
            coordinacion = renombrada;
        }
        var lider = Texto(c.Lider);
        if (lider != coordinacion.Lider)
        {
            var anterior = coordinacion.Lider;
            if (lider == "") await QuitarLider(db, coordinacion);
            else if (await PonerLider(db, coordinacion, lider) is { } error) return Problema(error);
            Registrar(db, espacio, u, lider == "" ? $"Dejó la coordinación {coordinacion.Nombre} sin líder (antes: {anterior})"
                : anterior == "" ? $"Asignó a {lider} como líder de {coordinacion.Nombre}" : $"Cambió la líder de {coordinacion.Nombre}: {anterior} → {lider}");
        }
        await db.SaveChangesAsync();
        await transaccion.CommitAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> BorrarCoordinacion(string espacio, string nombre, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        if (await db.Coordinaciones.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre) is not { } coordinacion) return Results.NotFound();
        var actividades = await db.Actividades.CountAsync(a => a.EspacioId == espacio && a.Coordinacion == nombre);
        var personas = await db.Usuarios.CountAsync(x => x.EspacioId == espacio && x.Coordinacion == nombre);
        if (actividades + personas > 0)
            return Problema($"No se puede borrar: tiene {actividades} actividades y {personas} personas. Muévelas a otra coordinación primero.");
        db.Coordinaciones.Remove(coordinacion);
        Registrar(db, espacio, u, $"Borró la coordinación {nombre}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>La líder es una persona del espacio que no lidera otra coordinación; queda con rol líder en esta.</summary>
    private static async Task<string?> PonerLider(ContextoControl db, Coordinacion coordinacion, string lider)
    {
        if (await db.Usuarios.SingleOrDefaultAsync(x => x.EspacioId == coordinacion.EspacioId && x.Nombre == lider) is not { } persona)
            return $"{lider} no está en el equipo: créala primero en Equipo";
        if (persona.Rol == "direccion") return $"{lider} es de la dirección: cámbiale el rol en Equipo si va a ser líder";
        var otra = await db.Coordinaciones.Where(x => x.EspacioId == coordinacion.EspacioId && x.Lider == lider && x.Nombre != coordinacion.Nombre)
            .Select(x => x.Nombre).FirstOrDefaultAsync();
        if (otra is not null) return $"{lider} ya es líder de {otra}";
        await QuitarLider(db, coordinacion);
        coordinacion.Lider = lider;
        (persona.Rol, persona.Coordinacion) = ("lider", coordinacion.Nombre);
        return null;
    }

    private static async Task QuitarLider(ContextoControl db, Coordinacion coordinacion)
    {
        if (coordinacion.Lider != "" && await db.Usuarios.SingleOrDefaultAsync(x => x.EspacioId == coordinacion.EspacioId && x.Nombre == coordinacion.Lider) is { Rol: "lider" } anterior)
            (anterior.Rol, anterior.Coordinacion) = ("analista", coordinacion.Nombre);
        coordinacion.Lider = "";
    }

    private static async Task<IResult> CrearFilial(string espacio, FilialEnviada f, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        var nombre = Texto(f.Nombre);
        if (ProblemaNombre(nombre) is { } problema) return Problema(problema);
        if (await db.Filiales.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nombre)) return Problema($"Ya existe la filial {nombre}");
        var orden = await db.Filiales.Where(x => x.EspacioId == espacio).Select(x => (int?)x.Orden).MaxAsync() ?? -1;
        db.Filiales.Add(new Filial { EspacioId = espacio, Nombre = nombre, Orden = orden + 1 });
        Registrar(db, espacio, u, $"Creó la filial {nombre}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> RenombrarFilial(string espacio, string nombre, FilialEnviada f, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        if (await db.Filiales.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre) is not { } filial) return Results.NotFound();
        var nuevo = Texto(f.Nombre);
        if (ProblemaNombre(nuevo) is { } problema) return Problema(problema);
        if (nuevo == nombre) return Results.NoContent();
        if (await db.Filiales.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nuevo)) return Problema($"Ya existe la filial {nuevo}");
        await using var transaccion = await db.Database.BeginTransactionAsync();
        db.Filiales.Remove(filial);
        db.Filiales.Add(new Filial { EspacioId = espacio, Nombre = nuevo, Orden = filial.Orden });
        Registrar(db, espacio, u, $"Renombró la filial {nombre} a {nuevo}");
        await db.SaveChangesAsync();
        await db.Actividades.Where(a => a.EspacioId == espacio && a.Filial == nombre).ExecuteUpdateAsync(s => s.SetProperty(a => a.Filial, nuevo));
        await db.Ajustes.Where(a => a.EspacioId == espacio && a.Filial == nombre).ExecuteUpdateAsync(s => s.SetProperty(a => a.Filial, nuevo));
        await transaccion.CommitAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> OrdenarFiliales(string espacio, OrdenFiliales o, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        var filiales = await db.Filiales.Where(x => x.EspacioId == espacio).ToListAsync();
        var nombres = o.Nombres ?? [];
        if (nombres.Count != filiales.Count || filiales.Any(f => !nombres.Contains(f.Nombre))) return Problema("La lista no trae todas las filiales");
        foreach (var f in filiales) f.Orden = nombres.IndexOf(f.Nombre);
        Registrar(db, espacio, u, $"Ordenó las filiales: {string.Join(", ", nombres)}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> BorrarFilial(string espacio, string nombre, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        if (await db.Filiales.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre) is not { } filial) return Results.NotFound();
        var usos = (await db.Actividades.Where(a => a.EspacioId == espacio && a.Filial == nombre).Select(a => a.Codigo).ToListAsync())
            .Union(await db.Ajustes.Where(a => a.EspacioId == espacio && a.Filial == nombre).Select(a => a.ActividadCodigo).ToListAsync()).Count();
        if (usos > 0) return Problema($"No se puede borrar: {usos} actividades la usan. Cámbiales la filial primero.");
        db.Filiales.Remove(filial);
        Registrar(db, espacio, u, $"Borró la filial {nombre}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Lo administrado en el espacio, lo más reciente primero (solo la dirección).</summary>
    private static async Task<IResult> Historial(string espacio, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is null) return Results.Forbid();
        return Results.Ok(await db.CambiosAdministracion.AsNoTracking().Where(c => c.EspacioId == espacio).OrderByDescending(c => c.Fecha).Take(300)
            .Select(c => new { fecha = c.Fecha, por = c.Por, detalle = c.Detalle }).ToListAsync());
    }

    /// <summary>Quien administra la estructura: la dirección del espacio (permiso de usuarios).</summary>
    private static async Task<Usuario?> Direccion(ContextoControl db, ClaimsPrincipal p, string espacio) =>
        await db.UsuarioEn(p, espacio) is { } u && u.Puede(Permisos.Usuarios) ? u : null;

    public static void Registrar(ContextoControl db, string espacio, Usuario u, string detalle) =>
        db.CambiosAdministracion.Add(new CambioAdministracion { EspacioId = espacio, Fecha = DateTimeOffset.Now, Por = u.Nombre, Detalle = detalle.Length > 1000 ? detalle[..1000] : detalle });

    private static string? ProblemaNombre(string nombre) =>
        nombre == "" ? "Falta el nombre" : nombre.Length > LargoNombre ? $"El nombre no puede pasar de {LargoNombre} caracteres" : null;

    private static string Texto(string? texto) => (texto ?? "").Trim();
    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
