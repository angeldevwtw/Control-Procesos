using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ControlProcesos.Envio;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace ControlProcesos.Pruebas;

[Collection(ColeccionServidor.Nombre)]
public class PruebasEnvio(Servidor servidor)
{
    private static readonly CorreoArmado Correo = new("Juliana Zapata", "lider", "juliana@empresa.com", 3, "Reporte diario", "<p>Hola <img src=\"cid:logo-wtw\"></p>", "Hola", null);

    private static OpcionesEnvio PorGraph() => new()
    {
        Modo = OpcionesEnvio.Real, Via = OpcionesEnvio.ViaGraph, Remitente = "control@empresa.com",
        Graph = { Inquilino = "inquilino-1", Cliente = "cliente-1", Secreto = "secreto-1" },
    };

    [Fact]
    public async Task Por_Graph_pide_el_token_una_vez_y_envia_desde_el_buzon_con_el_logo_en_linea()
    {
        var graph = new GraphFalso();
        var cartero = new Cartero(PorGraph(), new HttpClient(graph));
        await cartero.Entregar(Correo, [1, 2, 3]);
        await cartero.Entregar(Correo with { Correo = "otra@empresa.com; tercera@empresa.com" }, [1, 2, 3]);

        var token = Assert.Single(graph.Pedidos, p => p.Url.Contains("login.microsoftonline.com"));
        Assert.Equal("https://login.microsoftonline.com/inquilino-1/oauth2/v2.0/token", token.Url);
        Assert.Contains("grant_type=client_credentials", token.Cuerpo);
        Assert.Contains("client_secret=secreto-1", token.Cuerpo);

        var envios = graph.Pedidos.Where(p => p.Url.Contains("sendMail")).ToList();
        Assert.Equal(2, envios.Count);
        Assert.All(envios, e => Assert.Equal("https://graph.microsoft.com/v1.0/users/control%40empresa.com/sendMail", e.Url));
        Assert.All(envios, e => Assert.Equal("Bearer token-falso", e.Autorizacion));
        var mensaje = JsonDocument.Parse(envios[0].Cuerpo).RootElement.GetProperty("message");
        Assert.Equal("Reporte diario", mensaje.GetProperty("subject").GetString());
        Assert.Equal("HTML", mensaje.GetProperty("body").GetProperty("contentType").GetString());
        Assert.Equal("juliana@empresa.com", mensaje.GetProperty("toRecipients")[0].GetProperty("emailAddress").GetProperty("address").GetString());
        var logo = mensaje.GetProperty("attachments")[0];
        Assert.Equal("logo-wtw", logo.GetProperty("contentId").GetString());
        Assert.True(logo.GetProperty("isInline").GetBoolean());
        Assert.Equal(Convert.ToBase64String([1, 2, 3]), logo.GetProperty("contentBytes").GetString());
        var dos = JsonDocument.Parse(envios[1].Cuerpo).RootElement.GetProperty("message").GetProperty("toRecipients");
        Assert.Equal(2, dos.GetArrayLength());
    }

    [Fact]
    public async Task Por_Graph_un_rechazo_trae_el_motivo_de_Microsoft()
    {
        var sinPermiso = new GraphFalso { Envio = (HttpStatusCode.Forbidden, """{"error":{"code":"ErrorAccessDenied","message":"Access is denied. Check credentials and try again."}}""") };
        var e = await Assert.ThrowsAsync<InvalidOperationException>(() => new Cartero(PorGraph(), new HttpClient(sinPermiso)).Entregar(Correo, []));
        Assert.Equal("Graph no aceptó el correo (403): Access is denied. Check credentials and try again.", e.Message);

        var secretoMalo = new GraphFalso { Token = (HttpStatusCode.Unauthorized, """{"error":"invalid_client","error_description":"AADSTS7000215: Invalid client secret provided. Trace ID: x Correlation ID: y Timestamp: z"}""") };
        e = await Assert.ThrowsAsync<InvalidOperationException>(() => new Cartero(PorGraph(), new HttpClient(secretoMalo)).Entregar(Correo, []));
        Assert.Equal("Entra ID no entregó el token (401): AADSTS7000215: Invalid client secret provided.", e.Message);
    }

    [Fact]
    public async Task El_remitente_sale_con_su_nombre_aunque_se_haya_pegado_con_signos_de_mas_o_de_menos()
    {
        var carpeta = Path.Combine(Path.GetTempPath(), "ControlProcesos-pruebas", Guid.NewGuid().ToString("N"));
        try
        {
            foreach (var remitente in new[] { "control.procesos@empresa.com", "Control de Procesos <control.procesos@empresa.com", "\"Control <control.procesos@empresa.com>\"" })
            {
                var o = new OpcionesEnvio { Modo = OpcionesEnvio.Simulacro, Carpeta = carpeta, Remitente = remitente };
                Assert.Equal("control.procesos@empresa.com", o.CorreoRemitente);
                await new Cartero(o).Entregar(Correo with { Correo = "Juliana <juliana@empresa.com>; otra@empresa.com" }, []);
            }
            foreach (var eml in Directory.GetFiles(carpeta, "*.eml"))
            {
                var texto = await File.ReadAllTextAsync(eml);
                Assert.Contains("From: \"Control de Procesos\" <control.procesos@empresa.com>", texto);
                Assert.Contains("juliana@empresa.com", texto);
                Assert.Contains("otra@empresa.com", texto);
            }
            Assert.Equal(3, Directory.GetFiles(carpeta, "*.eml").Length);
            Assert.Equal(["Envio:Remitente"], new OpcionesEnvio { Modo = OpcionesEnvio.Real, Remitente = "Control de Procesos", Smtp = { Servidor = "relay" } }.Faltantes());
        }
        finally { if (Directory.Exists(carpeta)) Directory.Delete(carpeta, true); }
    }

    [Fact]
    public async Task Sin_configurar_no_intenta_enviar_y_dice_que_falta()
    {
        var o = PorGraph();
        o.Graph.Secreto = "";
        o.Remitente = "";
        var graph = new GraphFalso();
        var e = await Assert.ThrowsAsync<InvalidOperationException>(() => new Cartero(o, new HttpClient(graph)).Entregar(Correo, []));
        Assert.Equal("Falta configurar Envio:Remitente, Envio:Graph:Secreto para enviar los correos", e.Message);
        Assert.Empty(graph.Pedidos);
        Assert.Equal(["Envio:Smtp:Servidor"], new OpcionesEnvio { Modo = OpcionesEnvio.Real, Remitente = "a@b.co" }.Faltantes());
        Assert.Empty(new OpcionesEnvio { Modo = OpcionesEnvio.Simulacro }.Faltantes());
    }

    [Fact]
    public async Task Con_correo_de_prueba_todo_va_ahi_con_el_destinatario_en_el_asunto()
    {
        var o = PorGraph();
        o.CorreoPrueba = "pruebas@empresa.com";
        var graph = new GraphFalso();
        await new Cartero(o, new HttpClient(graph)).Entregar(Correo, []);
        var mensaje = JsonDocument.Parse(graph.Pedidos.Single(p => p.Url.Contains("sendMail")).Cuerpo).RootElement.GetProperty("message");
        Assert.Equal("[PRUEBA para Juliana Zapata] Reporte diario", mensaje.GetProperty("subject").GetString());
        Assert.Equal("pruebas@empresa.com", mensaje.GetProperty("toRecipients")[0].GetProperty("emailAddress").GetProperty("address").GetString());
    }

    [Fact]
    public async Task La_prueba_desde_la_pantalla_deja_el_correo_y_queda_en_el_historial()
    {
        var carpeta = Path.Combine(Path.GetTempPath(), "ControlProcesos-pruebas-" + Guid.NewGuid().ToString("N"));
        await using var simulacro = servidor.WithWebHostBuilder(b =>
        {
            b.UseSetting("Envio:Modo", "simulacro");
            b.UseSetting("Envio:Carpeta", carpeta);
            // sin el reloj: aquí solo se prueba el botón, no el envío del día
            b.ConfigureServices(s => s.Remove(s.Single(d => d.ImplementationType == typeof(RelojEnvio))));
        });
        try
        {
            var direccion = await Entrar(simulacro, "direccion");
            var estado = await direccion.Get(Cliente.En("envios"));
            Assert.Equal("simulacro", estado.Cuerpo.GetProperty("modo").GetString());
            Assert.Equal(0, estado.Cuerpo.GetProperty("faltan").GetArrayLength());

            var r = await direccion.Post(Cliente.En("envios/prueba"), new { para = "yo@empresa.com" });
            Assert.Equal(200, r.Codigo);
            Assert.Equal("Simulacro", r.Cuerpo.GetProperty("resultado").GetString());
            var eml = File.ReadAllText(Assert.Single(Directory.GetFiles(carpeta, "*.eml")));
            Assert.Contains("yo@empresa.com", eml);
            Assert.Contains("logo-wtw", eml);

            var historial = (await direccion.Get(Cliente.En("envios"))).Cuerpo.GetProperty("historial")[0];
            Assert.Equal(EnvioDiario.RolPrueba, historial.GetProperty("rol").GetString());
            Assert.Equal(Servidor.Direccion, historial.GetProperty("destinatario").GetString());

            Assert.Equal(400, (await direccion.Post(Cliente.En("envios/prueba"), new { para = "no-es-correo" })).Codigo);
            var analista = await Entrar(simulacro, "dmanco");
            Assert.Equal(403, (await analista.Post(Cliente.En("envios/prueba"), new { para = "yo@empresa.com" })).Codigo);
        }
        finally
        {
            if (Directory.Exists(carpeta)) Directory.Delete(carpeta, true);
        }
    }

    [Fact]
    public async Task La_direccion_ve_un_aviso_si_el_envio_no_salio_o_tuvo_errores()
    {
        var zona = TimeZoneInfo.FindSystemTimeZoneById("SA Pacific Standard Time");
        var ahora = TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, zona);
        // la hora del envío quedó más de una hora atrás (antes de la 1:00 no se puede: se prueba solo lo demás)
        var hora = ahora.Hour >= 1 ? "00:00" : "23:59";
        await using var envio = servidor.WithWebHostBuilder(b =>
        {
            b.UseSetting("Envio:Modo", "simulacro");
            b.UseSetting("Envio:Hora", hora);
            b.ConfigureServices(s => s.Remove(s.Single(d => d.ImplementationType == typeof(RelojEnvio))));
        });
        var direccion = await Entrar(envio, "direccion");
        string? Aviso(Respuesta r) => r.Cuerpo.GetProperty("aviso").GetString();
        using var alcance = envio.Services.CreateScope();
        var db = alcance.ServiceProvider.GetRequiredService<ControlProcesos.Datos.ContextoControl>();
        var hoy = await db.EnviosAlerta.Where(e => e.EspacioId == Servidor.Espacio).ToListAsync();
        db.EnviosAlerta.RemoveRange(hoy);
        await db.SaveChangesAsync();
        try
        {
            if (hora == "00:00") Assert.Contains("Hoy no salió", Aviso(await direccion.Get(Cliente.En("envios/aviso"))));

            ControlProcesos.Datos.EnvioAlerta Fila(string destinatario, string rol, string resultado) => new()
            {
                EspacioId = Servidor.Espacio, FechaHora = DateTimeOffset.Now, Modo = "envio", Destinatario = destinatario, Rol = rol,
                Para = "", Asunto = "Reporte diario", Resultado = resultado, Detalle = "",
            };
            db.EnviosAlerta.Add(Fila("(todos)", EnvioDiario.RolEjecucion, "2 de 3 correos (envio)"));
            db.EnviosAlerta.Add(Fila(Servidor.Lider, "lider", "Enviado"));
            db.EnviosAlerta.Add(Fila(Servidor.Direccion, "direccion", "Sin correo"));
            await db.SaveChangesAsync();
            Assert.Equal($"{Servidor.Direccion} no recibió el reporte del {ahora:dd/MM} porque no tiene correo registrado en Equipo.",
                Aviso(await direccion.Get(Cliente.En("envios/aviso"))));

            db.EnviosAlerta.Add(Fila(Servidor.OtraAnalista, "analista", "Error"));
            await db.SaveChangesAsync();
            Assert.Equal($"En el envío del {ahora:dd/MM} no salió 1 correo por un error.", Aviso(await direccion.Get(Cliente.En("envios/aviso"))));

            // la líder y la analista no lo ven
            Assert.Null(Aviso(await (await Entrar(envio, "jzapata")).Get(Cliente.En("envios/aviso"))));
        }
        finally
        {
            db.EnviosAlerta.RemoveRange(db.EnviosAlerta.Where(e => e.EspacioId == Servidor.Espacio));
            await db.SaveChangesAsync();
        }
    }

    [Fact]
    public async Task Con_el_envio_apagado_la_prueba_lo_dice()
    {
        var r = await (await servidor.Entrar("direccion")).Post(Cliente.En("envios/prueba"), new { para = "yo@empresa.com" });
        Assert.Equal(400, r.Codigo);
        Assert.Contains("apagado", r.Detalle);
    }

    private static async Task<Cliente> Entrar(WebApplicationFactory<Program> fabrica, string login)
    {
        var http = fabrica.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
        var r = await http.PostAsJsonAsync("/api/sesion", new { login, clave = Servidor.Clave });
        Assert.Equal(HttpStatusCode.NoContent, r.StatusCode);
        return new Cliente(http);
    }

    /// <summary>Hace de Entra ID y de Graph: guarda lo que le piden y responde lo configurado.</summary>
    private class GraphFalso : HttpMessageHandler
    {
        public record Pedido(string Url, string Cuerpo, string? Autorizacion);
        public List<Pedido> Pedidos { get; } = [];
        public (HttpStatusCode, string) Token { get; init; } = (HttpStatusCode.OK, """{"access_token":"token-falso","expires_in":3599}""");
        public (HttpStatusCode, string) Envio { get; init; } = (HttpStatusCode.Accepted, "");

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage pedido, CancellationToken cancelar)
        {
            var url = pedido.RequestUri!.AbsoluteUri;
            Pedidos.Add(new Pedido(url, pedido.Content is null ? "" : await pedido.Content.ReadAsStringAsync(cancelar), pedido.Headers.Authorization?.ToString()));
            var (estado, cuerpo) = url.Contains("login.microsoftonline.com") ? Token : Envio;
            return new HttpResponseMessage(estado) { Content = new StringContent(cuerpo) };
        }
    }
}
