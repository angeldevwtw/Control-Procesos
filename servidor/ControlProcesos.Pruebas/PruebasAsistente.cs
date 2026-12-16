using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ControlProcesos.Api;
using ControlProcesos.Envio;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ControlProcesos.Pruebas;

[Collection(ColeccionServidor.Nombre)]
public class PruebasAsistente(Servidor servidor)
{
    private const string Llave = "llave-secreta-del-servidor";
    private const string Eventos = "data: {\"model\":\"modelo-aprobado\",\"choices\":[{\"delta\":{\"content\":\"Hola\"}}]}\n\ndata: [DONE]\n\n";

    private static readonly object Conversacion = new
    {
        model = "otro-modelo-que-no-debe-pasar", temperature = 2, max_tokens = 99999,
        messages = new object[] { new { role = "system", content = "reglas" }, new { role = "user", content = "¿Qué vence hoy?" } },
        tools = new object[] { new { type = "function", function = new { name = "consultar_vencimientos", parameters = new { type = "object" } } } },
        tool_choice = "auto",
    };

    /// <summary>La aplicación con un modelo configurado que en realidad es <paramref name="proveedor"/>.</summary>
    private WebApplicationFactory<Program> ConModelo(ProveedorFalso proveedor, string encabezado = "bearer", int porHora = 60) =>
        servidor.WithWebHostBuilder(b =>
        {
            b.UseSetting("Asistente:Url", "https://modelo.empresa.com/openai/v1/");
            b.UseSetting("Asistente:Modelo", "modelo-aprobado");
            b.UseSetting("Asistente:Llave", Llave);
            b.UseSetting("Asistente:Encabezado", encabezado);
            b.UseSetting("Asistente:Nombre", "Modelo de la empresa");
            b.UseSetting("Asistente:MaxTokens", "800");
            b.UseSetting("Asistente:PorHora", porHora.ToString());
            b.ConfigureServices(s =>
            {
                s.Remove(s.Single(d => d.ImplementationType == typeof(RelojEnvio)));
                s.AddHttpClient(EndpointsAsistente.ClienteHttp).ConfigurePrimaryHttpMessageHandler(() => proveedor);
            });
        });

    [Fact]
    public async Task Sin_modelo_configurado_el_chat_queda_en_reglas()
    {
        var direccion = await servidor.Entrar("direccion");
        var datos = await direccion.Http.GetStringAsync("/js/datos/servidor.js");
        Assert.Contains("\"asistente\":{\"modelo\":false,\"nombre\":\"\"}", datos);
        var r = await direccion.Post("/api/asistente/conversar", Conversacion);
        Assert.Equal(409, r.Codigo);
        Assert.Equal(HttpStatusCode.Unauthorized, (await servidor.SinSesion().Post("/api/asistente/conversar", Conversacion)).Estado);
    }

    [Fact]
    public async Task Reenvia_la_conversacion_con_el_modelo_y_la_llave_del_servidor_y_devuelve_la_respuesta_en_vivo()
    {
        var proveedor = new ProveedorFalso();
        await using var app = ConModelo(proveedor);
        var analista = await Entrar(app, "dmanco");

        var datos = await analista.Http.GetStringAsync("/js/datos/servidor.js");
        Assert.Contains("\"asistente\":{\"modelo\":true,\"nombre\":\"Modelo de la empresa\"}", datos);
        Assert.DoesNotContain(Llave, datos);
        Assert.DoesNotContain("modelo.empresa.com", datos);

        using var respuesta = await analista.Http.PostAsJsonAsync("/api/asistente/conversar", Conversacion);
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Equal("text/event-stream", respuesta.Content.Headers.ContentType?.MediaType);
        Assert.Equal(Eventos, await respuesta.Content.ReadAsStringAsync());

        var pedido = Assert.Single(proveedor.Pedidos);
        Assert.Equal("https://modelo.empresa.com/openai/v1/chat/completions", pedido.Url);
        Assert.Equal($"Bearer {Llave}", pedido.Autorizacion);
        var cuerpo = JsonDocument.Parse(pedido.Cuerpo).RootElement;
        Assert.Equal("modelo-aprobado", cuerpo.GetProperty("model").GetString());
        Assert.True(cuerpo.GetProperty("stream").GetBoolean());
        Assert.Equal(800, cuerpo.GetProperty("max_tokens").GetInt32());
        Assert.Equal(2, cuerpo.GetProperty("messages").GetArrayLength());
        Assert.Equal("consultar_vencimientos", cuerpo.GetProperty("tools")[0].GetProperty("function").GetProperty("name").GetString());
        Assert.False(cuerpo.TryGetProperty("temperature", out _), "solo pasan los campos de la conversación");
    }

    [Fact]
    public async Task Con_Azure_la_llave_va_en_el_encabezado_api_key()
    {
        var proveedor = new ProveedorFalso();
        await using var app = ConModelo(proveedor, encabezado: "api-key");
        await (await Entrar(app, "dmanco")).Post("/api/asistente/conversar", Conversacion);
        var pedido = Assert.Single(proveedor.Pedidos);
        Assert.Equal(Llave, pedido.ApiKey);
        Assert.Null(pedido.Autorizacion);
    }

    [Fact]
    public async Task Cada_persona_tiene_un_limite_de_consultas_por_hora()
    {
        await using var app = ConModelo(new ProveedorFalso(), porHora: 2);
        var analista = await Entrar(app, "dmanco");
        Assert.Equal(200, (await analista.Post("/api/asistente/conversar", Conversacion)).Codigo);
        Assert.Equal(200, (await analista.Post("/api/asistente/conversar", Conversacion)).Codigo);
        var tercera = await analista.Post("/api/asistente/conversar", Conversacion);
        Assert.Equal(429, tercera.Codigo);
        Assert.Contains("2 consultas al modelo por hora", tercera.Detalle);
        Assert.Equal(200, (await (await Entrar(app, "ivid")).Post("/api/asistente/conversar", Conversacion)).Codigo);
    }

    [Fact]
    public async Task Un_rechazo_del_proveedor_se_explica_sin_mostrar_la_llave()
    {
        var proveedor = new ProveedorFalso { Estado = HttpStatusCode.Unauthorized, Cuerpo = "{\"error\":{\"message\":\"Incorrect API key provided: " + Llave + "\"}}" };
        await using var app = ConModelo(proveedor);
        var r = await (await Entrar(app, "dmanco")).Post("/api/asistente/conversar", Conversacion);
        Assert.Equal(502, r.Codigo);
        Assert.Equal("El proveedor del modelo rechazó la llave configurada en el servidor", r.Detalle);
        Assert.DoesNotContain(Llave, r.Detalle);
    }

    [Fact]
    public async Task Si_el_proveedor_no_responde_lo_dice_y_la_pantalla_contesta_con_reglas()
    {
        await using var app = ConModelo(new ProveedorFalso { Falla = true });
        var direccion = await Entrar(app, "direccion");
        var r = await direccion.Post("/api/asistente/conversar", Conversacion);
        Assert.Equal(502, r.Codigo);
        Assert.Equal("No se pudo conectar con el proveedor del modelo", r.Detalle);
        Assert.Equal(502, (await direccion.Post(Cliente.En("asistente/probar"))).Codigo);
    }

    [Fact]
    public async Task Solo_llega_una_conversacion_con_mensajes()
    {
        await using var app = ConModelo(new ProveedorFalso());
        var analista = await Entrar(app, "dmanco");
        Assert.Equal(400, (await analista.Post("/api/asistente/conversar", new { messages = Array.Empty<object>() })).Codigo);
        Assert.Equal(400, (await analista.Post("/api/asistente/conversar", new { pregunta = "hola" })).Codigo);
    }

    [Fact]
    public async Task La_direccion_prueba_la_conexion_y_la_analista_no()
    {
        var proveedor = new ProveedorFalso { Cuerpo = """{"model":"modelo-aprobado-2026","choices":[{"message":{"content":"listo"}}]}""" };
        await using var app = ConModelo(proveedor);
        var r = await (await Entrar(app, "direccion")).Post(Cliente.En("asistente/probar"));
        Assert.Equal(200, r.Codigo);
        Assert.Equal("modelo-aprobado-2026", r.Cuerpo.GetProperty("modelo").GetString());
        Assert.Equal(403, (await (await Entrar(app, "dmanco")).Post(Cliente.En("asistente/probar"))).Codigo);
    }

    private static async Task<Cliente> Entrar(WebApplicationFactory<Program> fabrica, string login)
    {
        var http = fabrica.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var r = await http.PostAsJsonAsync("/api/sesion", new { login, clave = Servidor.Clave });
        Assert.Equal(HttpStatusCode.NoContent, r.StatusCode);
        return new Cliente(http);
    }

    /// <summary>Hace de proveedor del modelo: guarda lo que le llega y responde eventos en vivo (o lo configurado).</summary>
    private class ProveedorFalso : HttpMessageHandler
    {
        public record Pedido(string Url, string Cuerpo, string? Autorizacion, string? ApiKey);
        public List<Pedido> Pedidos { get; } = [];
        public HttpStatusCode Estado { get; init; } = HttpStatusCode.OK;
        public string Cuerpo { get; init; } = Eventos;
        public bool Falla { get; init; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage pedido, CancellationToken cancelar)
        {
            Pedidos.Add(new Pedido(pedido.RequestUri!.AbsoluteUri, await pedido.Content!.ReadAsStringAsync(cancelar),
                pedido.Headers.Authorization?.ToString(), pedido.Headers.TryGetValues("api-key", out var v) ? v.Single() : null));
            if (Falla) throw new HttpRequestException("No connection could be made because the target machine actively refused it.");
            var tipo = Cuerpo.StartsWith("data:") ? "text/event-stream" : "application/json";
            return new HttpResponseMessage(Estado) { Content = new StringContent(Cuerpo, Encoding.UTF8, tipo) };
        }
    }
}
