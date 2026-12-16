using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Net.Mime;
using System.Text.Json;

namespace ControlProcesos.Envio;

/// <summary>
/// Entrega un correo armado: en simulacro lo escribe como .eml (se abre con Outlook); en envío lo manda por SMTP
/// o por Microsoft Graph, según Envio:Via. Todos usan el mismo contenido, así lo que se revisa en el simulacro es lo que después sale.
/// </summary>
public class Cartero(OpcionesEnvio opciones, HttpClient? http = null)
{
    private const string CidLogo = "logo-wtw";
    private const string Graph = "https://graph.microsoft.com/v1.0";
    private (string Token, DateTimeOffset Vence)? token;

    /// <summary>A quién va de verdad: el correo de prueba si hay uno; si no, el de la persona.</summary>
    public string ParaDe(CorreoArmado correo) => opciones.CorreoPrueba != "" ? opciones.CorreoPrueba : correo.Correo;

    /// <param name="para">Si viene, va ahí sin pasar por CorreoPrueba (la prueba de envío desde la pantalla).</param>
    public async Task Entregar(CorreoArmado correo, byte[] logo, string? para = null)
    {
        var aPrueba = para is null && opciones.CorreoPrueba != "";
        para ??= ParaDe(correo);
        var asunto = (aPrueba ? $"[PRUEBA para {correo.Destinatario}] " : "") + correo.Asunto;
        if (opciones.Modo == OpcionesEnvio.Real && opciones.Faltantes() is { Count: > 0 } faltan)
            throw new InvalidOperationException($"Falta configurar {string.Join(", ", faltan)} para enviar los correos");
        if (opciones.Modo == OpcionesEnvio.Real && opciones.PorGraph)
        {
            await EnviarPorGraph(para, asunto, correo, logo);
            return;
        }
        using var mensaje = Mensaje(para, asunto, correo, logo);
        using var smtp = Cliente();
        await smtp.SendMailAsync(mensaje);
    }

    private MailMessage Mensaje(string para, string asunto, CorreoArmado correo, byte[] logo)
    {
        var remitente = opciones.CorreoRemitente is { Length: > 0 } correoRemitente ? correoRemitente : "control-procesos@simulacro.invalid";
        var destinos = OpcionesEnvio.DireccionesDe(para);
        if (destinos.Count == 0)
            destinos = para.Trim() == "" ? ["sin-correo@simulacro.invalid"] : throw new InvalidOperationException($"\"{para}\" no es un correo válido");
        var mensaje = new MailMessage
        {
            From = new MailAddress(remitente, opciones.NombreRemitente),
            Subject = asunto,
            SubjectEncoding = System.Text.Encoding.UTF8,
        };
        foreach (var destino in destinos) mensaje.To.Add(new MailAddress(destino));
        mensaje.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(correo.Texto, System.Text.Encoding.UTF8, MediaTypeNames.Text.Plain));
        var html = AlternateView.CreateAlternateViewFromString(correo.Html, System.Text.Encoding.UTF8, MediaTypeNames.Text.Html);
        if (logo.Length > 0)
            html.LinkedResources.Add(new LinkedResource(new MemoryStream(logo), "image/png") { ContentId = CidLogo });
        mensaje.AlternateViews.Add(html);
        return mensaje;
    }

    private SmtpClient Cliente()
    {
        if (opciones.Modo == OpcionesEnvio.Simulacro)
        {
            Directory.CreateDirectory(opciones.CarpetaSimulacro());
            return new SmtpClient { DeliveryMethod = SmtpDeliveryMethod.SpecifiedPickupDirectory, PickupDirectoryLocation = opciones.CarpetaSimulacro() };
        }
        var cliente = new SmtpClient(opciones.Smtp.Servidor, opciones.Smtp.Puerto) { EnableSsl = opciones.Smtp.Ssl };
        if (opciones.Smtp.Usuario != "")
            cliente.Credentials = new NetworkCredential(opciones.Smtp.Usuario, opciones.Smtp.Clave);
        else if (opciones.Smtp.CredencialesWindows)
            cliente.UseDefaultCredentials = true;
        return cliente;
    }

    /// <summary>users/{Remitente}/sendMail con un token de aplicación (client credentials). El logo va como adjunto en línea.</summary>
    private async Task EnviarPorGraph(string para, string asunto, CorreoArmado correo, byte[] logo)
    {
        if (para == "") throw new InvalidOperationException("No hay a quién enviarlo");
        var cliente = http ?? throw new InvalidOperationException("Falta el cliente HTTP para Graph");
        var adjuntos = logo.Length == 0 ? [] : new object[]
        {
            new Dictionary<string, object>
            {
                ["@odata.type"] = "#microsoft.graph.fileAttachment", ["name"] = "logo.png", ["contentType"] = "image/png",
                ["contentBytes"] = Convert.ToBase64String(logo), ["contentId"] = CidLogo, ["isInline"] = true,
            },
        };
        var cuerpo = new
        {
            message = new
            {
                subject = asunto,
                body = new { contentType = "HTML", content = correo.Html },
                toRecipients = para.Split([',', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Select(c => new { emailAddress = new { address = c } }),
                attachments = adjuntos,
            },
            saveToSentItems = false,
        };
        using var pedido = new HttpRequestMessage(HttpMethod.Post, $"{Graph}/users/{Uri.EscapeDataString(opciones.CorreoRemitente)}/sendMail")
        {
            Content = JsonContent.Create(cuerpo),
        };
        pedido.Headers.Authorization = new("Bearer", await Token(cliente));
        using var respuesta = await cliente.SendAsync(pedido);
        if (!respuesta.IsSuccessStatusCode)
            throw new InvalidOperationException($"Graph no aceptó el correo ({(int)respuesta.StatusCode}): {await ErrorDe(respuesta)}");
    }

    private async Task<string> Token(HttpClient cliente)
    {
        if (token is { } t && t.Vence > DateTimeOffset.UtcNow.AddMinutes(2)) return t.Token;
        var g = opciones.Graph;
        using var respuesta = await cliente.PostAsync($"https://login.microsoftonline.com/{Uri.EscapeDataString(g.Inquilino)}/oauth2/v2.0/token",
            new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["client_id"] = g.Cliente, ["client_secret"] = g.Secreto,
                ["scope"] = "https://graph.microsoft.com/.default", ["grant_type"] = "client_credentials",
            }));
        if (!respuesta.IsSuccessStatusCode)
            throw new InvalidOperationException($"Entra ID no entregó el token ({(int)respuesta.StatusCode}): {await ErrorDe(respuesta)}");
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
        var valor = json.RootElement.GetProperty("access_token").GetString()!;
        var segundos = json.RootElement.TryGetProperty("expires_in", out var e) && e.TryGetInt32(out var s) ? s : 3600;
        token = (valor, DateTimeOffset.UtcNow.AddSeconds(segundos));
        return valor;
    }

    /// <summary>El mensaje de error de Graph o de Entra ID, sin el resto de la respuesta.</summary>
    private static async Task<string> ErrorDe(HttpResponseMessage respuesta)
    {
        var texto = await respuesta.Content.ReadAsStringAsync();
        try
        {
            using var json = JsonDocument.Parse(texto);
            var raiz = json.RootElement;
            // Entra ID agrega "Trace ID: … Correlation ID: … Timestamp: …", que no ayuda a quien lo lee
            if (raiz.TryGetProperty("error_description", out var d))
                return (d.GetString() ?? "").Split(["\n", " Trace ID:"], StringSplitOptions.None)[0].Trim();
            if (raiz.TryGetProperty("error", out var error))
                return error.ValueKind == JsonValueKind.Object && error.TryGetProperty("message", out var m) ? m.GetString() ?? "" : error.ToString();
        }
        catch (JsonException) { }
        return texto.Length > 300 ? texto[..300] : texto;
    }
}
