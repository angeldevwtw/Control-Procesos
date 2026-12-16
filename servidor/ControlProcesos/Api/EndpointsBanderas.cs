using System.Security.Claims;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record BanderaEnviada(string? Nombre, string? Descripcion, string? Color);
public record OrdenBanderas(List<string>? Nombres);
public record ObjetivoEnviado(string? Ramo, string? Proceso, string? Objetivo);

/// <summary>
/// Banderas del espacio (la dirección las define; se ponen a cada actividad al editarla) y objetivo de cada proceso
/// (lo escribe la líder de una coordinación que tenga actividades en ese proceso, o la dirección). Todo queda en el historial.
/// </summary>
public static class EndpointsBanderas
{
    public static readonly string[] Colores = ["info", "morado", "alerta", "mal", "bien"];
    private const int LargoObjetivo = 2000;

    public static void MapBanderas(this IEndpointRouteBuilder rutas)
    {
        var api = rutas.MapGroup("/api/espacios/{espacio}").RequireAuthorization();
        api.MapPost("/banderas", Crear);
        api.MapPut("/banderas/orden", Ordenar);
        api.MapPut("/banderas/{nombre}", Editar);
        api.MapDelete("/banderas/{nombre}", Borrar);
        api.MapPut("/objetivos", GuardarObjetivo);
    }

    private static async Task<IResult> Crear(string espacio, BanderaEnviada b, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        var (nombre, descripcion, color) = (Texto(b.Nombre), Texto(b.Descripcion), Texto(b.Color));
        if (Problema(nombre, descripcion, color) is { } problema) return Error(problema);
        if (await db.Banderas.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nombre)) return Error($"Ya existe la bandera {nombre}");
        var orden = await db.Banderas.Where(x => x.EspacioId == espacio).Select(x => (int?)x.Orden).MaxAsync() ?? -1;
        db.Banderas.Add(new Bandera { EspacioId = espacio, Nombre = nombre, Descripcion = descripcion, Color = color, Orden = orden + 1 });
        EndpointsEstructura.Registrar(db, espacio, u, $"Creó la bandera {nombre}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Cambia descripción y color, o el nombre: el nuevo pasa a las actividades que la tienen.</summary>
    private static async Task<IResult> Editar(string espacio, string nombre, BanderaEnviada b, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        if (await db.Banderas.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre) is not { } bandera) return Results.NotFound();
        var (nuevo, descripcion, color) = (Texto(b.Nombre), Texto(b.Descripcion), Texto(b.Color));
        if (Problema(nuevo, descripcion, color) is { } problema) return Error(problema);
        await using var transaccion = await db.Database.BeginTransactionAsync();
        if (nuevo != nombre)
        {
            if (await db.Banderas.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nuevo)) return Error($"Ya existe la bandera {nuevo}");
            db.Banderas.Remove(bandera);
            db.Banderas.Add(new Bandera { EspacioId = espacio, Nombre = nuevo, Descripcion = descripcion, Color = color, Orden = bandera.Orden });
            EndpointsEstructura.Registrar(db, espacio, u, $"Renombró la bandera {nombre} a {nuevo}");
            await db.SaveChangesAsync();
            await db.BanderasActividad.Where(x => x.EspacioId == espacio && x.Bandera == nombre).ExecuteUpdateAsync(s => s.SetProperty(x => x.Bandera, nuevo));
        }
        else if (descripcion != bandera.Descripcion || color != bandera.Color)
        {
            (bandera.Descripcion, bandera.Color) = (descripcion, color);
            EndpointsEstructura.Registrar(db, espacio, u, $"Cambió la descripción o el color de la bandera {nombre}");
            await db.SaveChangesAsync();
        }
        await transaccion.CommitAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> Ordenar(string espacio, OrdenBanderas o, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        var banderas = await db.Banderas.Where(x => x.EspacioId == espacio).ToListAsync();
        var nombres = o.Nombres ?? [];
        if (nombres.Count != banderas.Count || banderas.Any(b => !nombres.Contains(b.Nombre))) return Error("La lista no trae todas las banderas");
        foreach (var b in banderas) b.Orden = nombres.IndexOf(b.Nombre);
        EndpointsEstructura.Registrar(db, espacio, u, $"Ordenó las banderas: {string.Join(", ", nombres)}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Borrarla la quita de las actividades que la tenían.</summary>
    private static async Task<IResult> Borrar(string espacio, string nombre, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Direccion(db, p, espacio) is not { } u) return Results.Forbid();
        if (await db.Banderas.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre) is not { } bandera) return Results.NotFound();
        await using var transaccion = await db.Database.BeginTransactionAsync();
        var quitadas = await db.BanderasActividad.Where(x => x.EspacioId == espacio && x.Bandera == nombre).ExecuteDeleteAsync();
        db.Banderas.Remove(bandera);
        EndpointsEstructura.Registrar(db, espacio, u, $"Borró la bandera {nombre}" + (quitadas switch { 0 => "", 1 => " (la tenía 1 actividad)", _ => $" (la tenían {quitadas} actividades)" }));
        await db.SaveChangesAsync();
        await transaccion.CommitAsync();
        return Results.NoContent();
    }

    /// <summary>Vacío lo borra. La líder solo en procesos con actividades de su coordinación.</summary>
    private static async Task<IResult> GuardarObjetivo(string espacio, ObjetivoEnviado o, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u || !u.Puede(Permisos.Configurar)) return Results.Forbid();
        var (ramo, proceso, texto) = (Texto(o.Ramo), Texto(o.Proceso), Texto(o.Objetivo));
        var coordinaciones = await db.Actividades.Where(a => a.EspacioId == espacio && a.Ramo == ramo && a.Proceso == proceso)
            .Select(a => a.Coordinacion).Distinct().ToListAsync();
        if (coordinaciones.Count == 0) return Results.NotFound();
        if (!coordinaciones.Any(u.AlcanzaCoordinacion)) return Results.Forbid();
        if (texto.Length > LargoObjetivo) return Error($"El objetivo no puede pasar de {LargoObjetivo} caracteres");

        var actual = await db.ObjetivosProceso.FindAsync(espacio, ramo, proceso);
        if ((actual?.Objetivo ?? "") == texto) return Results.NoContent();
        if (texto == "") db.ObjetivosProceso.Remove(actual!);
        else if (actual is null) db.ObjetivosProceso.Add(new ObjetivoProceso { EspacioId = espacio, Ramo = ramo, Proceso = proceso, Objetivo = texto, Por = u.Nombre, Fecha = DateTimeOffset.Now });
        else (actual.Objetivo, actual.Por, actual.Fecha) = (texto, u.Nombre, DateTimeOffset.Now);
        EndpointsEstructura.Registrar(db, espacio, u, texto == "" ? $"Quitó el objetivo de {EndpointsEspacios.LlaveProceso(ramo, proceso)}"
            : $"{(actual is null ? "Definió" : "Cambió")} el objetivo de {EndpointsEspacios.LlaveProceso(ramo, proceso)}: {texto}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<Usuario?> Direccion(ContextoControl db, ClaimsPrincipal p, string espacio) =>
        await db.UsuarioEn(p, espacio) is { } u && u.Puede(Permisos.Usuarios) ? u : null;

    private static string? Problema(string nombre, string descripcion, string color) =>
        nombre == "" ? "Falta el nombre" : nombre.Length > 60 ? "El nombre no puede pasar de 60 caracteres"
        : descripcion.Length > 500 ? "La descripción no puede pasar de 500 caracteres"
        : !Colores.Contains(color) ? "Elige el color" : null;

    private static string Texto(string? texto) => (texto ?? "").Trim();
    private static IResult Error(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
