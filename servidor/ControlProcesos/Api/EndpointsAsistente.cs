using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using ControlProcesos.Asistente;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.Extensions.Options;

namespace ControlProcesos.Api;

/// <summary>
/// El chat con el modelo aprobado pasa por aquí: la pantalla arma la conversación con lo que esa persona puede ver
/// (las consultas de asistente.js ya respetan su rol) y el servidor le pone el modelo y la llave, que nunca llegan al navegador,
/// y devuelve la respuesta en vivo tal como la manda el proveedor. Solo pasan los campos de la conversación: el modelo,
/// el tope de respuesta y el resto los decide la configuración.
/// </summary>
public static class EndpointsAsistente
{
    public const string ClienteHttp = "asistente";
    private const int MaxMensajes = 60;
    private const long MaxCuerpo = 512 * 1024;
    private const string SinConexion = "No se pudo conectar con el proveedor del modelo";

    public static void MapAsistente(this IEndpointRouteBuilder rutas)
    {
        rutas.MapPost("/api/asistente/conversar", Conversar).RequireAuthorization();
        rutas.MapPost("/api/espacios/{espacio}/asistente/probar", Probar).RequireAuthorization();
    }

    private static async Task Conversar(HttpContext ctx, IOptions<OpcionesAsistente> config, LimiteAsistente limite,
        IHttpClientFactory http, ILogger<OpcionesAsistente> log)
    {
        var o = config.Value;
        if (!o.Activo) { await Problema(ctx, 409, "El asistente no tiene un modelo configurado en el servidor"); return; }
        if (ctx.Request.ContentLength is null or > MaxCuerpo) { await Problema(ctx, 413, "La conversación es demasiado larga: empieza una nueva"); return; }
        if (!limite.Permitir(ctx.User.CuentaId(), out var minutos))
        {
            await Problema(ctx, 429, $"Llegaste al límite de {o.PorHora} consultas al modelo por hora. Se libera en {minutos} min");
            return;
        }

        JsonObject? enviado;
        try { enviado = await JsonNode.ParseAsync(ctx.Request.Body, cancellationToken: ctx.RequestAborted) as JsonObject; }
        catch (JsonException) { enviado = null; }
        if (enviado?["messages"] is not JsonArray mensajes || mensajes.Count is 0 or > MaxMensajes)
        {
            await Problema(ctx, 400, "La conversación no tiene el formato esperado");
            return;
        }

        var pedido = new JsonObject
        {
            ["model"] = o.Modelo,
            ["stream"] = true,
            ["messages"] = mensajes.DeepClone(),
            ["max_tokens"] = (enviado["max_tokens"] as JsonValue)?.TryGetValue<int>(out var tope) == true ? Math.Clamp(tope, 1, o.MaxTokens) : o.MaxTokens,
        };
        if (enviado["tools"] is JsonArray herramientas)
        {
            pedido["tools"] = herramientas.DeepClone();
            pedido["tool_choice"] = enviado["tool_choice"]?.DeepClone() ?? "auto";
        }

        HttpResponseMessage respuesta;
        try { respuesta = await Enviar(http, o, pedido, HttpCompletionOption.ResponseHeadersRead, ctx.RequestAborted); }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException && !ctx.RequestAborted.IsCancellationRequested)
        {
            log.LogWarning(e, "No se pudo conectar con el proveedor del asistente");
            await Problema(ctx, 502, SinConexion);
            return;
        }
        using var _ = respuesta;
        if (!respuesta.IsSuccessStatusCode)
        {
            var motivo = await MotivoDe(respuesta);
            log.LogWarning("El proveedor del asistente respondió {Estado}: {Motivo}", (int)respuesta.StatusCode, motivo);
            await Problema(ctx, 502, MensajeError(respuesta.StatusCode, motivo));
            return;
        }

        // en vivo: cada pedazo sale apenas llega, sin que IIS lo acumule
        ctx.Features.Get<IHttpResponseBodyFeature>()?.DisableBuffering();
        ctx.Response.ContentType = "text/event-stream; charset=utf-8";
        ctx.Response.Headers.CacheControl = "no-store";
        await using var origen = await respuesta.Content.ReadAsStreamAsync(ctx.RequestAborted);
        var buffer = new byte[8192];
        int leidos;
        while ((leidos = await origen.ReadAsync(buffer, ctx.RequestAborted)) > 0)
        {
            await ctx.Response.Body.WriteAsync(buffer.AsMemory(0, leidos), ctx.RequestAborted);
            await ctx.Response.Body.FlushAsync(ctx.RequestAborted);
        }
    }

    /// <summary>Una pregunta corta para comprobar la configuración (dirección): devuelve el modelo que respondió.</summary>
    private static async Task<IResult> Probar(string espacio, ContextoControl db, ClaimsPrincipal p, IOptions<OpcionesAsistente> config, IHttpClientFactory http)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!u.Puede(Permisos.Usuarios)) return Results.Forbid();
        var o = config.Value;
        if (!o.Activo) return Results.Problem(detail: "El asistente no tiene un modelo configurado en el servidor", statusCode: 409);
        var pedido = new JsonObject
        {
            ["model"] = o.Modelo, ["max_tokens"] = 20,
            ["messages"] = new JsonArray(new JsonObject { ["role"] = "user", ["content"] = "Responde solo: listo" }),
        };
        HttpResponseMessage respuesta;
        try { respuesta = await Enviar(http, o, pedido, HttpCompletionOption.ResponseContentRead, CancellationToken.None); }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            return Results.Problem(detail: $"{SinConexion} ({e.Message})", statusCode: 502);
        }
        using var _ = respuesta;
        if (!respuesta.IsSuccessStatusCode)
            return Results.Problem(detail: MensajeError(respuesta.StatusCode, await MotivoDe(respuesta)), statusCode: 502);
        var cuerpo = JsonNode.Parse(await respuesta.Content.ReadAsStringAsync());
        return Results.Ok(new { modelo = cuerpo?["model"]?.GetValue<string>() ?? o.Modelo, nombre = o.NombreVisible });
    }

    private static Task<HttpResponseMessage> Enviar(IHttpClientFactory http, OpcionesAsistente o, JsonObject pedido,
        HttpCompletionOption completar, CancellationToken cancelar)
    {
        var mensaje = new HttpRequestMessage(HttpMethod.Post, o.UrlChat)
        {
            Content = new StringContent(pedido.ToJsonString(), Encoding.UTF8, "application/json"),
        };
        if (o.Encabezado.Equals("api-key", StringComparison.OrdinalIgnoreCase)) mensaje.Headers.Add("api-key", o.Llave);
        else mensaje.Headers.Authorization = new AuthenticationHeaderValue("Bearer", o.Llave);
        return http.CreateClient(ClienteHttp).SendAsync(mensaje, completar, cancelar);
    }

    /// <summary>Lo que dice el proveedor, sin repetir la llave aunque viniera en el mensaje.</summary>
    private static async Task<string> MotivoDe(HttpResponseMessage respuesta)
    {
        var texto = await respuesta.Content.ReadAsStringAsync();
        try
        {
            var error = JsonNode.Parse(texto)?["error"];
            texto = error is JsonObject ? error["message"]?.ToString() ?? "" : error?.ToString() ?? texto;
        }
        catch (JsonException) { }
        return texto.Length > 300 ? texto[..300] : texto;
    }

    private static string MensajeError(HttpStatusCode estado, string motivo) => estado switch
    {
        HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => "El proveedor del modelo rechazó la llave configurada en el servidor",
        HttpStatusCode.TooManyRequests => "El proveedor del modelo está al límite de uso: intenta en un momento",
        HttpStatusCode.NotFound => $"El proveedor no encontró el modelo o la dirección configurada{(motivo != "" ? $": {motivo}" : "")}",
        _ => $"El proveedor del modelo respondió {(int)estado}{(motivo != "" ? $": {motivo}" : "")}",
    };

    private static Task Problema(HttpContext ctx, int estado, string detalle) =>
        Results.Problem(detail: detalle, statusCode: estado).ExecuteAsync(ctx);
}
