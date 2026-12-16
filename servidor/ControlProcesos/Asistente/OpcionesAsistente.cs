namespace ControlProcesos.Asistente;

/// <summary>
/// Sección "Asistente": el modelo de lenguaje aprobado para el chat. Cualquier proveedor con la API de chat de OpenAI
/// (/chat/completions): Azure OpenAI (…/openai/v1), OpenAI, OpenRouter u otro. Sin Url, Modelo y Llave el chat responde con reglas.
/// La llave va en la variable de entorno Asistente__Llave del grupo de aplicaciones, nunca en appsettings.json ni en el repositorio.
/// </summary>
public class OpcionesAsistente
{
    /// <summary>Raíz de la API, sin /chat/completions. Ej.: https://recurso.openai.azure.com/openai/v1</summary>
    public string Url { get; set; } = "";
    /// <summary>El modelo (en Azure, el nombre de la implementación).</summary>
    public string Modelo { get; set; } = "";
    public string Llave { get; set; } = "";
    /// <summary>Cómo va la llave: bearer (Authorization: Bearer, lo normal) o api-key (encabezado api-key, Azure).</summary>
    public string Encabezado { get; set; } = "bearer";
    /// <summary>Cómo se muestra en el chat. Vacío: el nombre del modelo.</summary>
    public string Nombre { get; set; } = "";
    /// <summary>Tope de palabras (tokens) por respuesta.</summary>
    public int MaxTokens { get; set; } = 1500;
    /// <summary>Preguntas al modelo por persona en una hora (cada consulta intermedia cuenta).</summary>
    public int PorHora { get; set; } = 60;

    public bool Activo => Url != "" && Modelo != "" && Llave != "";
    public string NombreVisible => Nombre != "" ? Nombre : Modelo;
    public string UrlChat => Url.TrimEnd('/') + "/chat/completions";
}
