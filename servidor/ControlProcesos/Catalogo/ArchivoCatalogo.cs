using System.Text.Json;

namespace ControlProcesos.Catalogo;

/// <summary>La forma de cada espacio en mvp/js/datos/catalogo.js, que arma scripts/generar_catalogo.py.</summary>
public record CatalogoEspacio(
    string Espacio, ContextoEspacio Contexto, List<string> Filiales, Dictionary<string, string> Lideres, List<ActividadCatalogo> Actividades,
    List<BanderaCatalogo>? Banderas = null, Dictionary<string, string>? Objetivos = null);

/// <summary>Bandera del espacio como la usa la pantalla; los objetivos van por "Ramo › Proceso".</summary>
public record BanderaCatalogo(string Nombre, string Descripcion, string Color);

public record ContextoEspacio(string Pais, string Grupo, string Empresa, string Proyecto);

public record ActividadCatalogo(
    string Id, string Ramo, string Proceso, string Actividad, string Periodicidad, JsonElement Regla, bool FechaPorConfirmar,
    string ComentarioFecha, string Insumo, string Entregable, List<string> Responsables, string Backup, string Coordinacion,
    string Filial, string Aseguradora, string Observaciones, string Riesgos, string Obligacion, string Factores,
    string? VigenteDesde = null, string? Baja = null, List<ReglaAnterior>? ReglasAnteriores = null, List<string>? Banderas = null);

/// <summary>Una regla de fechas que la actividad tuvo antes: rige para lo que vence antes de Hasta.</summary>
public record ReglaAnterior(string Hasta, JsonElement Regla);

public static class ArchivoCatalogo
{
    public static readonly JsonSerializerOptions Formato = new(JsonSerializerDefaults.Web);

    /// <summary>El archivo es JSON envuelto en (window.ESPACIOS = ...).push(...); se toma lo que va entre la primera y la última llave.</summary>
    public static CatalogoEspacio Leer(string ruta)
    {
        var texto = File.ReadAllText(ruta);
        var inicio = texto.IndexOf('{');
        var fin = texto.LastIndexOf('}');
        if (inicio < 0 || fin < inicio)
            throw new InvalidDataException($"{ruta} no trae el catálogo de un espacio");
        return JsonSerializer.Deserialize<CatalogoEspacio>(texto[inicio..(fin + 1)], Formato)
               ?? throw new InvalidDataException($"{ruta} está vacío");
    }
}
