using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Catalogo;

public record ResultadoImportacion(string Espacio, int Nuevas, int Actualizadas, List<string> FueraDelCatalogo, List<string> EditadasEnLaAplicacion);

/// <summary>
/// Carga en la base el catálogo de un espacio. Se puede correr las veces que haga falta: crea lo nuevo y actualiza lo que cambió.
/// Las actividades que ya no vienen no se borran, porque pueden tener cumplimientos registrados; se informan para revisarlas.
/// Las que se crearon o editaron en la aplicación ya no se tocan: desde ese momento mandan los cambios de la aplicación.
/// Lo mismo con coordinaciones y filiales: solo se agregan las que no existan.
/// Una actividad que llega a un espacio que ya se usa rige desde el día en que se importa (como al crearla en la aplicación),
/// para que no aparezca vencida con fechas de antes de existir.
/// </summary>
public class ImportadorCatalogo(ContextoControl contexto)
{
    public async Task<ResultadoImportacion> Importar(CatalogoEspacio catalogo)
    {
        var espacio = await contexto.Espacios
            .Include(e => e.Coordinaciones).Include(e => e.Filiales).Include(e => e.Actividades).ThenInclude(a => a.Responsables)
            .AsSplitQuery()
            .SingleOrDefaultAsync(e => e.Id == catalogo.Espacio);
        var primeraCarga = espacio is null;
        if (espacio is null)
        {
            espacio = new Espacio
            {
                Id = catalogo.Espacio, Pais = "", Grupo = "", Empresa = "", Proyecto = "", InicioSeguimiento = DateOnly.FromDateTime(DateTime.Today),
            };
            contexto.Espacios.Add(espacio);
        }
        (espacio.Pais, espacio.Grupo, espacio.Empresa, espacio.Proyecto) =
            (catalogo.Contexto.Pais, catalogo.Contexto.Grupo, catalogo.Contexto.Empresa, catalogo.Contexto.Proyecto);
        // coordinaciones y filiales se administran en la pantalla: el archivo solo agrega las que falten, sin cambiar ni quitar nada
        foreach (var (nombre, lider) in catalogo.Lideres.Where(l => !espacio.Coordinaciones.Any(c => c.Nombre == l.Key)))
            espacio.Coordinaciones.Add(new Coordinacion { EspacioId = espacio.Id, Nombre = nombre, Lider = lider });
        var orden = espacio.Filiales.Select(f => f.Orden).DefaultIfEmpty(-1).Max();
        foreach (var nombre in catalogo.Filiales.Where(f => !espacio.Filiales.Any(x => x.Nombre == f)))
            espacio.Filiales.Add(new Filial { EspacioId = espacio.Id, Nombre = nombre, Orden = ++orden });

        var existentes = espacio.Actividades.ToDictionary(a => a.Codigo);
        var editadas = (await contexto.CambiosActividad.Where(c => c.EspacioId == espacio.Id).Select(c => c.ActividadCodigo).Distinct().ToListAsync()).ToHashSet();
        var nuevas = 0;
        foreach (var origen in catalogo.Actividades.Where(a => !editadas.Contains(a.Id)))
        {
            if (!existentes.TryGetValue(origen.Id, out var actividad))
            {
                actividad = new Actividad
                {
                    EspacioId = espacio.Id, Codigo = origen.Id, Ramo = "", Proceso = "", Nombre = "", Periodicidad = "", Regla = "", Coordinacion = "",
                    VigenteDesde = origen.VigenteDesde is { } desde ? DateOnly.Parse(desde) : primeraCarga ? null : Permisos.Hoy(),
                };
                espacio.Actividades.Add(actividad);
                nuevas++;
            }
            Copiar(origen, actividad);
        }
        await contexto.SaveChangesAsync();

        var codigos = catalogo.Actividades.Select(a => a.Id).ToHashSet();
        var fuera = existentes.Keys.Where(c => !codigos.Contains(c) && !editadas.Contains(c)).Order().ToList();
        var saltadas = codigos.Where(editadas.Contains).Order().ToList();
        return new ResultadoImportacion(espacio.Id, nuevas, catalogo.Actividades.Count - nuevas - saltadas.Count, fuera, saltadas);
    }

    private static void Copiar(ActividadCatalogo origen, Actividad destino)
    {
        destino.Ramo = origen.Ramo;
        destino.Proceso = origen.Proceso;
        destino.Nombre = origen.Actividad;
        destino.Periodicidad = origen.Periodicidad;
        destino.Regla = origen.Regla.GetRawText();
        destino.FechaPorConfirmar = origen.FechaPorConfirmar;
        destino.ComentarioFecha = origen.ComentarioFecha;
        destino.Insumo = origen.Insumo;
        destino.Entregable = origen.Entregable;
        destino.Backup = origen.Backup;
        destino.Coordinacion = origen.Coordinacion;
        destino.Filial = origen.Filial;
        destino.Aseguradora = origen.Aseguradora;
        destino.Observaciones = origen.Observaciones;
        destino.Riesgos = origen.Riesgos;
        destino.Obligacion = origen.Obligacion;
        destino.Factores = origen.Factores;
        Sincronizar(destino.Responsables,
            origen.Responsables.Select((nombre, i) => new Responsable { EspacioId = destino.EspacioId, ActividadCodigo = destino.Codigo, Nombre = nombre, Orden = i }),
            r => r.Nombre, (de, a) => a.Orden = de.Orden);
    }

    /// <summary>Deja la lista igual a la deseada tocando solo lo que cambió (EF no acepta dos instancias con la misma llave).</summary>
    private static void Sincronizar<T>(List<T> actual, IEnumerable<T> deseado, Func<T, string> llave, Action<T, T> actualizar)
    {
        var deseados = deseado.ToDictionary(llave);
        actual.RemoveAll(x => !deseados.ContainsKey(llave(x)));
        var presentes = actual.ToDictionary(llave);
        foreach (var (clave, nuevo) in deseados)
        {
            if (presentes.TryGetValue(clave, out var existente)) actualizar(nuevo, existente);
            else actual.Add(nuevo);
        }
    }
}
