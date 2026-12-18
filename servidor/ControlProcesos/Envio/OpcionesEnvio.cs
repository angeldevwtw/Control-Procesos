namespace ControlProcesos.Envio;

/// <summary>
/// Sección "Envio" de la configuración. Lo que lleva claves (Smtp:Clave, Graph:Secreto) va en variables de entorno
/// del grupo de aplicaciones (Envio__Smtp__Clave, Envio__Graph__Secreto), nunca en appsettings.json ni en el repositorio.
/// </summary>
public class OpcionesEnvio
{
    /// <summary>apagado: no corre; simulacro: arma los correos y los deja como .eml en Carpeta; envio: los envía por Via.</summary>
    public string Modo { get; set; } = "simulacro";
    /// <summary>Por dónde sale el modo envio: smtp (un relay o un buzón) o graph (Microsoft Graph con un registro de aplicación).</summary>
    public string Via { get; set; } = "smtp";
    /// <summary>Desde qué hora (de ZonaHoraria) sale el envío del día. Si a esa hora la aplicación estaba apagada, sale apenas arranque.</summary>
    public TimeOnly Hora { get; set; } = new(7, 0);
    public string ZonaHoraria { get; set; } = "SA Pacific Standard Time";
    /// <summary>Dónde quedan los .eml del simulacro. Vacía: la carpeta temporal de la aplicación, en ControlProcesos\correos.</summary>
    public string Carpeta { get; set; } = "";
    /// <summary>Si tiene un correo, todo va ahí con el destinatario real en el asunto: sirve para probar el envío.</summary>
    public string CorreoPrueba { get; set; } = "";
    /// <summary>El buzón que envía. Con Graph, además, es el buzón desde el que se envía (users/{Remitente}/sendMail).</summary>
    public string Remitente { get; set; } = "";
    /// <summary>El nombre que ve quien recibe en "De:". Va aparte para que Remitente sea solo la dirección.</summary>
    public string NombreRemitente { get; set; } = "Control de Procesos";
    /// <summary>Si los analistas también reciben su reporte diario (hoy solo líderes y dirección).</summary>
    public bool Analistas { get; set; }
    /// <summary>Si la líder recibe un aviso al momento cuando le marcan algo que vence hoy o ya venció.</summary>
    public bool AvisoAprobacion { get; set; } = true;
    public OpcionesSmtp Smtp { get; set; } = new();
    public OpcionesGraph Graph { get; set; } = new();

    public const string Apagado = "apagado", Simulacro = "simulacro", Real = "envio";
    public const string ViaSmtp = "smtp", ViaGraph = "graph";

    public bool PorGraph => Via.Equals(ViaGraph, StringComparison.OrdinalIgnoreCase);

    /// <summary>Solo la dirección del remitente, aunque se haya escrito "Nombre <correo>" o le falte un signo al pegarla.</summary>
    public string CorreoRemitente => DireccionDe(Remitente);

    private static readonly System.Text.RegularExpressions.Regex Direccion = new(@"[^\s<>""';,()\[\]]+@[^\s<>""';,()\[\]]+\.[^\s<>""';,()\[\]]+");

    /// <summary>Las direcciones de un texto, sin nombres ni signos: "Nombre <a@b.com>; c@d.co" da a@b.com y c@d.co.</summary>
    public static List<string> DireccionesDe(string? texto) => Direccion.Matches(texto ?? "").Select(m => m.Value).ToList();

    /// <summary>La primera dirección de un texto; vacío si no hay.</summary>
    public static string DireccionDe(string? texto) => DireccionesDe(texto).FirstOrDefault() ?? "";

    public TimeZoneInfo Zona() => TimeZoneInfo.FindSystemTimeZoneById(ZonaHoraria);

    public string CarpetaSimulacro() => Carpeta != "" ? Carpeta : Path.Combine(Path.GetTempPath(), "ControlProcesos", "correos");

    /// <summary>Lo que falta configurar para que el modo actual pueda enviar (nombres de las claves, sin sus valores).</summary>
    public List<string> Faltantes()
    {
        if (Modo != Real) return [];
        var faltan = new List<string>();
        if (CorreoRemitente == "") faltan.Add("Envio:Remitente");
        if (PorGraph)
        {
            if (Graph.Inquilino == "") faltan.Add("Envio:Graph:Inquilino");
            if (Graph.Cliente == "") faltan.Add("Envio:Graph:Cliente");
            if (Graph.Secreto == "") faltan.Add("Envio:Graph:Secreto");
        }
        else if (Smtp.Servidor == "") faltan.Add("Envio:Smtp:Servidor");
        return faltan;
    }

    /// <summary>Por dónde sale, en palabras y sin claves: para la pantalla y el historial.</summary>
    public string Canal() => Modo switch
    {
        Apagado => "apagado",
        Simulacro => $"simulacro (.eml en {CarpetaSimulacro()})",
        _ when PorGraph => $"Microsoft Graph desde {CorreoRemitente}",
        _ => $"SMTP {Smtp.Servidor}:{Smtp.Puerto}{(Smtp.Ssl ? " con TLS" : "")}{(Smtp.Usuario != "" ? " con usuario" : Smtp.CredencialesWindows ? " con la cuenta de Windows" : "")}",
    };
}

public class OpcionesSmtp
{
    public string Servidor { get; set; } = "";
    public int Puerto { get; set; } = 25;
    public bool Ssl { get; set; }
    public string Usuario { get; set; } = "";
    public string Clave { get; set; } = "";
    /// <summary>Relay que autentica con la cuenta de Windows del grupo de aplicaciones (UseDefaultCredentials), sin usuario ni clave.</summary>
    public bool CredencialesWindows { get; set; }
}

/// <summary>
/// Registro de aplicación en Entra ID (Azure) con el permiso de aplicación Mail.Send, idealmente limitado
/// al buzón Remitente con una directiva de acceso de Exchange. El secreto va en Envio__Graph__Secreto.
/// </summary>
public class OpcionesGraph
{
    /// <summary>Id del inquilino (tenant) de Entra ID.</summary>
    public string Inquilino { get; set; } = "";
    /// <summary>Id de la aplicación (client id) del registro.</summary>
    public string Cliente { get; set; } = "";
    public string Secreto { get; set; } = "";
}
