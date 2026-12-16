using ControlProcesos.Datos;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Seguridad;

/// <summary>
/// Lo que una persona puede ver de su espacio, con las reglas de permisos.js (veActividad):
/// la dirección todo; el líder las actividades de su coordinación; el analista las que tiene a cargo o de backup.
/// Con las actividades vienen las personas que las tocan (responsables, backups y líderes), para sus ausencias,
/// correos y avatares: sin ellas la pantalla no sabría a quién pasa una tarea cuando alguien falta.
/// </summary>
public sealed record Alcance(HashSet<string>? Actividades, HashSet<string>? Personas, HashSet<string>? Coordinaciones)
{
    public static readonly Alcance Todo = new(null, null, null);

    public bool VeActividad(string codigo) => Actividades is null || Actividades.Contains(codigo);
    public bool VePersona(string nombre) => Personas is null || Personas.Contains(nombre);
    public bool VeCoordinacion(string coordinacion) => Coordinaciones is null || Coordinaciones.Contains(coordinacion);

    public static async Task<Alcance> De(Usuario u, ContextoControl db)
    {
        u = await db.ConReemplazo(u);
        if (u.Puede(Permisos.VerTodo)) return Todo;
        var actividades = await db.Actividades.AsNoTracking().Include(a => a.Responsables).Where(a => a.EspacioId == u.EspacioId).ToListAsync();
        var backups = await db.Ajustes.AsNoTracking().Where(a => a.EspacioId == u.EspacioId && a.Backup != null)
            .ToDictionaryAsync(a => a.ActividadCodigo, a => a.Backup!);
        string Backup(Actividad a) => backups.GetValueOrDefault(a.Codigo) ?? a.Backup;

        var visibles = actividades.Where(a => u.Puede(Permisos.VerCoordinacion)
            ? a.Coordinacion == u.CoordinacionVigente
            : a.Responsables.Any(r => r.Nombre == u.Nombre) || Backup(a) == u.Nombre).ToList();
        var coordinaciones = visibles.Select(a => a.Coordinacion).Append(u.CoordinacionVigente).OfType<string>().ToHashSet();
        var lideres = await db.Coordinaciones.AsNoTracking()
            .Where(c => c.EspacioId == u.EspacioId && coordinaciones.Contains(c.Nombre)).Select(c => c.Lider).ToListAsync();
        // la líder ve a todo su equipo, también a quien todavía no tiene actividades, para poder asignárselas
        var equipo = u.Puede(Permisos.VerCoordinacion)
            ? await db.Usuarios.AsNoTracking().Where(x => x.EspacioId == u.EspacioId && x.Coordinacion == u.CoordinacionVigente).Select(x => x.Nombre).ToListAsync()
            : [];
        var personas = visibles.SelectMany(a => a.Responsables.Select(r => r.Nombre).Append(Backup(a)))
            .Concat(lideres).Concat(equipo).Append(u.Nombre).Where(n => n != "").ToHashSet();
        return new Alcance(visibles.Select(a => a.Codigo).ToHashSet(), personas, coordinaciones);
    }
}
