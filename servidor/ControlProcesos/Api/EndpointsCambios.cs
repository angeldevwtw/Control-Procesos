using System.Security.Claims;
using ControlProcesos.Datos;
using ControlProcesos.Envio;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record NuevoCumplimiento(string Actividad, DateOnly Vence, string? Nota);
public record Revision(string Actividad, DateOnly Vence, bool Aprobar, string? Nota);
public record EscalamientoAjuste(int? Lider, int? Direccion);
public record AjusteEnviado(string? Backup, string? Criticidad, string? Filial, int? MesAnual, EscalamientoAjuste? Escalamiento);
public record Reglas(int Lider, int Direccion, decimal Meta);
public record NuevaAusencia(string Persona, string Tipo, DateOnly Desde, DateOnly Hasta, string? Reemplazo);
public record NuevoAvisoAusencia(string A);
public record NuevoAvisoCorreo(List<string> Ejecuciones, string Tipo, List<string>? Para);
public record CorreoPersona(string Nombre, string? Correo);
public record AvatarEnviado(string Avatar);

/// <summary>
/// Lo que la pantalla cambia, una ruta por cada acción de mvp/js/logica/acciones.js. Quien hace el cambio sale de la sesión,
/// nunca de lo que mande el navegador, y cada permiso se revisa de nuevo aquí.
/// </summary>
public static class EndpointsCambios
{
    private const int LargoNota = 2000;

    public static void MapCambios(this IEndpointRouteBuilder rutas)
    {
        var api = rutas.MapGroup("/api/espacios/{espacio}").RequireAuthorization();
        api.MapPost("/cumplimientos", RegistrarCumplimiento);
        api.MapPost("/cumplimientos/revision", RevisarCumplimiento);
        api.MapPut("/actividades/{codigo}/ajuste", GuardarAjuste);
        api.MapPut("/reglas", GuardarReglas);
        api.MapPost("/ausencias", RegistrarAusencia);
        api.MapDelete("/ausencias/{id:int}", QuitarAusencia);
        api.MapPost("/ausencias/{id:int}/avisos", RegistrarAvisoAusencia);
        api.MapPost("/avisos", RegistrarAvisoCorreo);
        api.MapPut("/correos", GuardarCorreo);
        api.MapPut("/avatar", GuardarAvatar);
    }

    private static async Task<IResult> RegistrarCumplimiento(string espacio, NuevoCumplimiento c, ContextoControl db, ClaimsPrincipal p,
        IServiceScopeFactory alcances)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (await ActividadDe(db, espacio, c.Actividad) is not { } act) return Results.NotFound();
        var backup = (await db.Ajustes.FindAsync(espacio, act.Codigo))?.Backup ?? act.Backup;
        if (!AcargoDe(u, act, backup) && !(u.Puede(Permisos.MarcarEquipo) && u.AlcanzaCoordinacion(act.Coordinacion)))
            return Results.Forbid();
        if (c.Vence > DateOnly.FromDateTime(DateTime.Today).AddYears(1)) return Problema("Fecha de vencimiento fuera de rango");
        var nota = (c.Nota ?? "").Trim();
        if (nota.Length == 0) return Problema("Describe qué se hizo para marcarla");
        if (nota.Length > LargoNota) return Problema($"La descripción de lo que se hizo no puede pasar de {LargoNota} caracteres");
        if (await db.Cumplimientos.AnyAsync(x => x.EspacioId == espacio && x.ActividadCodigo == act.Codigo && x.Vence == c.Vence))
            return Results.Conflict(new { detail = "Esa ejecución ya estaba marcada" });
        // doble check: la marca de quien revisa queda aprobada de una vez (salvo en sus propias actividades); las demás, por revisar
        var aprobada = await RevisaHoy(db, u, act) && !act.Responsables.Any(r => r.Nombre == u.Nombre);
        var ahora = DateTimeOffset.Now;
        db.Cumplimientos.Add(new Cumplimiento
        {
            EspacioId = espacio, ActividadCodigo = act.Codigo, Vence = c.Vence, Fecha = ahora, Por = u.Nombre, Nota = Oracion(nota),
            PorRevisar = !aprobada, RevisadoEn = aprobada ? ahora : null, RevisadoPor = aprobada ? u.Nombre : null,
        });
        await db.SaveChangesAsync();
        if (!aprobada) AvisarAprobacion(alcances, espacio, act.Codigo, c.Vence);
        return Results.NoContent();
    }

    /// <summary>
    /// El aviso a la líder sale aparte, para que marcar no espere a armar y enviar el correo; si falla, la marca ya quedó
    /// y el error se registra (y queda en el historial de envíos si alcanzó a intentarlo).
    /// </summary>
    private static void AvisarAprobacion(IServiceScopeFactory alcances, string espacio, string actividad, DateOnly vence) =>
        _ = Task.Run(async () =>
        {
            try
            {
                using var alcance = alcances.CreateScope();
                try { await alcance.ServiceProvider.GetRequiredService<EnvioDiario>().AvisarAprobacion(espacio, actividad, vence); }
                catch (Exception e)
                {
                    alcance.ServiceProvider.GetRequiredService<ILogger<EnvioDiario>>().LogWarning(e, "No salió el aviso de aprobación de {Actividad} ({Vence})", actividad, vence);
                }
            }
            catch (ObjectDisposedException) { }   // la aplicación se estaba apagando
        });

    /// <summary>La líder (o su reemplazo, o la dirección) aprueba la marca o la devuelve con el motivo. Nadie revisa lo que marcó.</summary>
    private static async Task<IResult> RevisarCumplimiento(string espacio, Revision r, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (await ActividadDe(db, espacio, r.Actividad) is not { } act) return Results.NotFound();
        var marca = await db.Cumplimientos.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.ActividadCodigo == act.Codigo && x.Vence == r.Vence);
        if (marca is not { PorRevisar: true }) return Results.Conflict(new { detail = "Esa ejecución ya no está por revisar" });
        if (marca.Por == u.Nombre || !await RevisaHoy(db, u, act)) return Results.Forbid();
        var nota = Oracion((r.Nota ?? "").Trim());
        if (nota.Length > LargoNota) return Problema($"El comentario no puede pasar de {LargoNota} caracteres");
        if (r.Aprobar)
            (marca.PorRevisar, marca.RevisadoEn, marca.RevisadoPor, marca.NotaRevision) = (false, DateTimeOffset.Now, u.Nombre, nota);
        else
        {
            if (nota.Length == 0) return Problema("Escribe por qué la devuelves");
            db.Devoluciones.Add(new Devolucion
            {
                EspacioId = espacio, ActividadCodigo = act.Codigo, Vence = r.Vence, MarcadoEn = marca.Fecha, MarcadoPor = marca.Por, NotaMarca = marca.Nota,
                Fecha = DateTimeOffset.Now, Por = u.Nombre, Motivo = nota,
            });
            db.Cumplimientos.Remove(marca);
        }
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Como en permisos.js (revisaHoy): la dirección o quien hace de líder de la coordinación hoy.</summary>
    private static async Task<bool> RevisaHoy(ContextoControl db, Usuario u, Actividad act) =>
        u.Puede(Permisos.VerTodo) || await db.LiderHoy(u.EspacioId, act.Coordinacion) == u.Nombre;

    private static string Oracion(string texto) => texto.Length > 0 ? char.ToUpper(texto[0]) + texto[1..] : "";

    /// <summary>El responsable o el backup, que es quien recibe la tarea si el responsable está ausente (si no hay backup, el líder).</summary>
    private static bool AcargoDe(Usuario u, Actividad act, string backup) =>
        act.Responsables.Any(r => r.Nombre == u.Nombre) || backup == u.Nombre;

    private static async Task<IResult> GuardarAjuste(string espacio, string codigo, AjusteEnviado a, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (await ActividadDe(db, espacio, codigo) is not { } act) return Results.NotFound();
        if (!u.Puede(Permisos.Configurar) || !u.AlcanzaCoordinacion(act.Coordinacion)) return Results.Forbid();
        if (a.MesAnual is < 0 or > 11) return Problema("Mes fuera de rango");
        var ajuste = await db.Ajustes.FindAsync(espacio, act.Codigo);
        if (ajuste is null) db.Ajustes.Add(ajuste = new AjusteActividad { EspacioId = espacio, ActividadCodigo = act.Codigo });
        ajuste.Backup = Vacio(a.Backup);
        ajuste.Criticidad = Vacio(a.Criticidad);
        ajuste.Filial = Vacio(a.Filial);
        ajuste.MesAnual = a.MesAnual;
        ajuste.EscalamientoLider = a.Escalamiento?.Lider;
        ajuste.EscalamientoDireccion = a.Escalamiento?.Direccion;
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> GuardarReglas(string espacio, Reglas r, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!u.Puede(Permisos.Usuarios)) return Results.Forbid();
        if (r.Lider < 0 || r.Direccion <= r.Lider || r.Meta is <= 0 or > 1) return Problema("Regla de escalamiento o meta fuera de rango");
        var e = await db.Espacios.SingleAsync(x => x.Id == espacio);
        (e.EscalamientoLider, e.EscalamientoDireccion, e.Meta) = (r.Lider, r.Direccion, r.Meta);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> RegistrarAusencia(string espacio, NuevaAusencia a, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!await PuedeRegistrarAusencia(db, u, a.Persona)) return Results.Forbid();
        if (a.Tipo.Length is 0 or > 200) return Problema("Tipo de ausencia no válido");
        // siempre hay una líder: si la ausente es una líder, se deja quién la reemplaza
        var reemplazo = Vacio(a.Reemplazo);
        var esLider = await db.Coordinaciones.AnyAsync(c => c.EspacioId == espacio && c.Lider == a.Persona);
        if (esLider && (reemplazo is null || reemplazo == a.Persona)) return Problema("Elige la líder de reemplazo");
        var ausencia = new Ausencia
        {
            EspacioId = espacio, Persona = a.Persona, Tipo = a.Tipo, Desde = a.Desde, Hasta = a.Hasta < a.Desde ? a.Desde : a.Hasta, Por = u.Nombre,
            Reemplazo = esLider ? reemplazo : null,
        };
        db.Ausencias.Add(ausencia);
        await db.SaveChangesAsync();
        return Results.Ok(new { id = ausencia.Id.ToString() });
    }

    private static async Task<IResult> QuitarAusencia(string espacio, int id, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        var ausencia = await db.Ausencias.Include(a => a.Avisos).SingleOrDefaultAsync(a => a.Id == id && a.EspacioId == espacio);
        if (ausencia is null) return Results.NotFound();
        if (!await PuedeRegistrarAusencia(db, u, ausencia.Persona)) return Results.Forbid();
        db.AvisosAusencia.RemoveRange(ausencia.Avisos);
        db.Ausencias.Remove(ausencia);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> RegistrarAvisoAusencia(string espacio, int id, NuevoAvisoAusencia aviso, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!await db.Ausencias.AnyAsync(a => a.Id == id && a.EspacioId == espacio)) return Results.NotFound();
        db.AvisosAusencia.Add(new AvisoAusencia { AusenciaId = id, A = aviso.A, Fecha = DateTimeOffset.Now, Por = u.Nombre });
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>La ejecución viene como en la pantalla: "A001|2026-12-15".</summary>
    private static async Task<IResult> RegistrarAvisoCorreo(string espacio, NuevoAvisoCorreo aviso, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        var fecha = DateTimeOffset.Now;
        var para = string.Join(';', aviso.Para ?? []);
        foreach (var ejecucion in aviso.Ejecuciones)
        {
            var partes = ejecucion.Split('|');
            if (partes.Length != 2 || !DateOnly.TryParse(partes[1], out var vence)) return Problema($"Ejecución mal escrita: {ejecucion}");
            if (await ActividadDe(db, espacio, partes[0]) is null) return Results.NotFound();
            db.AvisosCorreo.Add(new AvisoCorreo { EspacioId = espacio, ActividadCodigo = partes[0], Vence = vence, Fecha = fecha, Por = u.Nombre, Tipo = aviso.Tipo, Para = para });
        }
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> GuardarCorreo(string espacio, CorreoPersona c, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!u.Puede(Permisos.Usuarios)) return Results.Forbid();
        var persona = await PersonaEn(db, espacio, c.Nombre);
        persona.Correo = Vacio(c.Correo);
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> GuardarAvatar(string espacio, AvatarEnviado a, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (a.Avatar is not ("mujer" or "hombre" or "neutro")) return Problema("Avatar desconocido");
        u.Avatar = a.Avatar;
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Como en permisos.js: cada quien las suyas; el líder las de su coordinación y la dirección las de todos.</summary>
    private static async Task<bool> PuedeRegistrarAusencia(ContextoControl db, Usuario u, string persona)
    {
        if (persona == u.Nombre) return true;
        if (!u.Puede(Permisos.Configurar)) return false;
        var coordinacion = u.CoordinacionVigente;
        if (coordinacion is null) return true;
        if (await db.Coordinaciones.AnyAsync(c => c.EspacioId == u.EspacioId && c.Nombre == coordinacion && c.Lider == persona)) return true;
        return await db.Responsables.AnyAsync(r => r.EspacioId == u.EspacioId && r.Nombre == persona
            && db.Actividades.Any(a => a.EspacioId == r.EspacioId && a.Codigo == r.ActividadCodigo && a.Coordinacion == coordinacion));
    }

    private static Task<Actividad?> ActividadDe(ContextoControl db, string espacio, string codigo) =>
        db.Actividades.Include(a => a.Responsables).SingleOrDefaultAsync(a => a.EspacioId == espacio && a.Codigo == codigo);

    /// <summary>Quien no tiene cuenta igual queda como persona del espacio para guardar su correo.</summary>
    private static async Task<Usuario> PersonaEn(ContextoControl db, string espacio, string nombre)
    {
        var persona = await db.Usuarios.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Nombre == nombre);
        if (persona is null) db.Usuarios.Add(persona = new Usuario { EspacioId = espacio, Nombre = nombre, Rol = "analista" });
        return persona;
    }

    private static string? Vacio(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
