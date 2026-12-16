using System.Text.Json.Nodes;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

/// <summary>
/// El estado de un espacio con la forma de logica/almacenamiento.js (la ejecución se identifica como "A001|2026-12-15"),
/// solo con lo que entra en el alcance de quien lo pide.
/// </summary>
public static class EstadoEspacio
{
    private static string Ejecucion(string codigo, DateOnly vence) => $"{codigo}|{vence:yyyy-MM-dd}";
    private static string Dia(DateOnly dia) => dia.ToString("yyyy-MM-dd");

    public static async Task<object> Armar(Espacio espacio, ContextoControl db, Alcance alcance)
    {
        var id = espacio.Id;
        var cumplimientos = (await db.Cumplimientos.AsNoTracking().Where(c => c.EspacioId == id).ToListAsync()).Where(c => alcance.VeActividad(c.ActividadCodigo));
        var ajustes = (await db.Ajustes.AsNoTracking().Where(a => a.EspacioId == id).ToListAsync()).Where(a => alcance.VeActividad(a.ActividadCodigo));
        var ausencias = (await db.Ausencias.AsNoTracking().Include(a => a.Avisos).Where(a => a.EspacioId == id).OrderBy(a => a.Desde).ToListAsync())
            .Where(a => alcance.VePersona(a.Persona));
        var devoluciones = (await db.Devoluciones.AsNoTracking().Where(d => d.EspacioId == id).OrderBy(d => d.Fecha).ToListAsync()).Where(d => alcance.VeActividad(d.ActividadCodigo));
        var avisos = (await db.AvisosCorreo.AsNoTracking().Where(a => a.EspacioId == id).OrderBy(a => a.Fecha).ToListAsync()).Where(a => alcance.VeActividad(a.ActividadCodigo));
        var cambios = (await db.CambiosActividad.AsNoTracking().Where(c => c.EspacioId == id).OrderBy(c => c.Fecha).ToListAsync()).Where(c => alcance.VeActividad(c.ActividadCodigo));
        var usuarios = (await db.Usuarios.AsNoTracking().Where(u => u.EspacioId == id).ToListAsync()).Where(u => alcance.VePersona(u.Nombre)).ToList();

        return new
        {
            cumplimientos = cumplimientos.ToDictionary(c => Ejecucion(c.ActividadCodigo, c.Vence),
                c => new
                {
                    fecha = c.Fecha, por = c.Por, nota = c.Nota, evidencia = c.RutaEvidencia, porRevisar = c.PorRevisar ? true : (bool?)null,
                    revision = c.RevisadoEn is { } en ? new { fecha = en, por = c.RevisadoPor, nota = c.NotaRevision } : null,
                }),
            devoluciones = devoluciones.GroupBy(d => Ejecucion(d.ActividadCodigo, d.Vence)).ToDictionary(g => g.Key,
                g => g.Select(d => new { fecha = d.Fecha, por = d.Por, motivo = d.Motivo, marca = new { fecha = d.MarcadoEn, por = d.MarcadoPor, nota = d.NotaMarca } })),
            escalamiento = new { lider = espacio.EscalamientoLider, direccion = espacio.EscalamientoDireccion },
            meta = espacio.Meta,
            inicio = espacio.InicioSeguimiento is { } inicio ? Dia(inicio) : null,
            ajustes = ajustes.ToDictionary(a => a.ActividadCodigo, Ajuste),
            ausencias = ausencias.Select(a => new
            {
                id = a.Id.ToString(), persona = a.Persona, tipo = a.Tipo, desde = Dia(a.Desde), hasta = Dia(a.Hasta), por = a.Por, reemplazo = a.Reemplazo,
                avisos = a.Avisos.OrderBy(v => v.Fecha).Select(v => new { a = v.A, fecha = v.Fecha, por = v.Por }),
            }),
            avisos = avisos.GroupBy(a => Ejecucion(a.ActividadCodigo, a.Vence)).ToDictionary(g => g.Key,
                g => g.Select(a => new { fecha = a.Fecha, por = a.Por, tipo = a.Tipo, para = a.Para.Split(';', StringSplitOptions.RemoveEmptyEntries) })),
            correos = usuarios.Where(u => !string.IsNullOrEmpty(u.Correo)).ToDictionary(u => u.Nombre, u => u.Correo),
            avatares = usuarios.Where(u => !string.IsNullOrEmpty(u.Avatar)).ToDictionary(u => u.Nombre, u => u.Avatar),
            // quienes se pueden poner a cargo de una actividad aunque todavía no tengan ninguna
            personas = usuarios.Select(u => new { nombre = u.Nombre, rol = u.Rol, coordinacion = u.Coordinacion }),
            cambiosActividad = cambios.GroupBy(c => c.ActividadCodigo).ToDictionary(g => g.Key,
                g => g.Select(c => new { fecha = c.Fecha, por = c.Por, tipo = c.Tipo, detalle = JsonNode.Parse(c.Detalle) })),
        };
    }

    /// <summary>Solo lo que el líder definió, como en acciones.js: lo que no está, sigue lo del check list.</summary>
    private static Dictionary<string, object> Ajuste(AjusteActividad a)
    {
        var ajuste = new Dictionary<string, object>();
        if (a.Backup is not null) ajuste["backup"] = a.Backup;
        if (a.Criticidad is not null) ajuste["criticidad"] = a.Criticidad;
        if (a.Filial is not null) ajuste["filial"] = a.Filial;
        if (a.MesAnual is not null) ajuste["mesAnual"] = a.MesAnual;
        var escalamiento = new Dictionary<string, int>();
        if (a.EscalamientoLider is not null) escalamiento["lider"] = a.EscalamientoLider.Value;
        if (a.EscalamientoDireccion is not null) escalamiento["direccion"] = a.EscalamientoDireccion.Value;
        if (escalamiento.Count > 0) ajuste["escalamiento"] = escalamiento;
        return ajuste;
    }
}
