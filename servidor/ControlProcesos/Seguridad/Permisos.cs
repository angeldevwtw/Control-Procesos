using System.Security.Claims;
using ControlProcesos.Datos;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Seguridad;

/// <summary>Los mismos roles y permisos de mvp/js/logica/roles.js: la pantalla esconde lo que no se puede y aquí se vuelve a revisar.</summary>
public static class Permisos
{
    public const string VerTodo = "ver_todo";
    public const string VerCoordinacion = "ver_coordinacion";
    public const string MarcarEquipo = "marcar_equipo";
    public const string Configurar = "configurar";
    public const string Usuarios = "usuarios";

    public static readonly IReadOnlyDictionary<string, string[]> PorRol = new Dictionary<string, string[]>
    {
        ["direccion"] = [VerTodo, "alertas_direccion", "reportes", Configurar, Usuarios],
        ["lider"] = [VerCoordinacion, "alertas_lider", MarcarEquipo, "reportes", Configurar],
        ["analista"] = ["ver_propias", "marcar"],
    };

    public static bool Puede(this Usuario u, string permiso) => PorRol.TryGetValue(u.RolVigente, out var p) && p.Contains(permiso);

    /// <summary>El líder solo toca lo de su coordinación; la dirección (sin coordinación) todo.</summary>
    public static bool AlcanzaCoordinacion(this Usuario u, string? coordinacion) =>
        u.CoordinacionVigente is null || u.CoordinacionVigente == coordinacion;

    /// <summary>Hoy en Colombia, como en la pantalla.</summary>
    public static DateOnly Hoy() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.Now, TimeZoneInfo.FindSystemTimeZoneById("SA Pacific Standard Time")).DateTime);

    /// <summary>Quien hace de líder de una coordinación hoy: la líder o, si está ausente, su reemplazo (ausencias.js, liderDe).</summary>
    public static async Task<string> LiderHoy(this ContextoControl db, string espacio, string coordinacion)
    {
        var hoy = Hoy();
        var lider = await db.Coordinaciones.Where(c => c.EspacioId == espacio && c.Nombre == coordinacion).Select(c => c.Lider).SingleOrDefaultAsync() ?? "";
        var reemplazo = lider == "" ? null : await db.Ausencias.Where(a => a.EspacioId == espacio && a.Persona == lider && a.Desde <= hoy && a.Hasta >= hoy)
            .OrderBy(a => a.Id).Select(a => a.Reemplazo).FirstOrDefaultAsync();
        return string.IsNullOrEmpty(reemplazo) ? lider : reemplazo;
    }

    /// <summary>La analista que reemplaza hoy a una líder ausente trabaja como líder de esa coordinación (ausencias.js, usuarioVigente).</summary>
    public static async Task<Usuario> ConReemplazo(this ContextoControl db, Usuario u)
    {
        if (u.Rol != "analista") return u;
        foreach (var c in await db.Coordinaciones.AsNoTracking().Where(c => c.EspacioId == u.EspacioId && c.Lider != "" && c.Lider != u.Nombre).ToListAsync())
            if (await db.LiderHoy(u.EspacioId, c.Nombre) == u.Nombre) { u.Reemplaza = c.Nombre; break; }
        return u;
    }

    public static int CuentaId(this ClaimsPrincipal p) => int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);

    /// <summary>El usuario de la sesión en ese espacio, o null si no tiene acceso a él.</summary>
    public static async Task<Usuario?> UsuarioEn(this ContextoControl db, ClaimsPrincipal p, string espacio)
    {
        var cuenta = p.CuentaId();
        var u = await db.Usuarios.SingleOrDefaultAsync(u => u.EspacioId == espacio && u.CuentaId == cuenta);
        return u is null ? null : await db.ConReemplazo(u);
    }
}
