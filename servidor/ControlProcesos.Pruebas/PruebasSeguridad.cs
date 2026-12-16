using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace ControlProcesos.Pruebas;

[Collection(ColeccionServidor.Nombre)]
public class PruebasSeguridad(Servidor servidor)
{
    [Fact]
    public async Task Sin_sesion_la_api_responde_401()
    {
        var r = await servidor.SinSesion().Get(Cliente.En("catalogo"));
        Assert.Equal(HttpStatusCode.Unauthorized, r.Estado);
    }

    [Fact]
    public async Task Clave_equivocada_no_abre_sesion_ni_dice_si_el_usuario_existe()
    {
        var cliente = servidor.SinSesion();
        var mala = await cliente.Post("/api/sesion", new { login = "dmanco", clave = "otra-clave" });
        var noExiste = await cliente.Post("/api/sesion", new { login = "nadie-asi", clave = "otra-clave" });
        Assert.Equal(400, mala.Codigo);
        Assert.Equal(mala.Detalle, noExiste.Detalle);
    }

    [Fact]
    public void La_aplicacion_no_arranca_contra_una_base_ajena()
    {
        using var ajena = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Development");
            b.UseContentRoot(Path.Combine(Servidor.Raiz, "servidor", "ControlProcesos"));
            b.UseSetting("Pantalla:Ruta", Path.Combine(Servidor.Raiz, "mvp"));
            b.UseSetting("ConnectionStrings:Control", "Server=(localdb)\\MSSQLLocalDB;Database=OtraBaseDeOtroEquipo;Trusted_Connection=True");
            b.UseSetting("Envio:Modo", "apagado");
        });
        var error = Assert.ThrowsAny<Exception>(() => ajena.Services);
        Assert.Contains("solo se permite", error.ToString());
    }

    [Fact]
    public async Task La_analista_solo_ve_las_actividades_a_su_cargo()
    {
        var analista = await servidor.Entrar("dmanco");
        var actividades = (await analista.Catalogo()).GetProperty("actividades").EnumerateArray().ToList();
        Assert.NotEmpty(actividades);
        Assert.All(actividades, a => Assert.True(
            a.GetProperty("responsables").EnumerateArray().Any(n => n.GetString() == Servidor.Analista) || a.GetProperty("backup").GetString() == Servidor.Analista));
    }

    [Fact]
    public async Task La_lider_solo_ve_su_coordinacion()
    {
        var lider = await servidor.Entrar("jzapata");
        var catalogo = await lider.Catalogo();
        Assert.All(catalogo.GetProperty("actividades").EnumerateArray(), a => Assert.Equal("Operativa", a.GetProperty("coordinacion").GetString()));
    }

    [Theory]
    [InlineData("GET", "equipo")]
    [InlineData("POST", "coordinaciones")]
    [InlineData("POST", "banderas")]
    [InlineData("POST", "actividades")]
    [InlineData("GET", "historial")]
    public async Task La_analista_no_administra(string metodo, string ruta)
    {
        var analista = await servidor.Entrar("dmanco");
        var r = metodo == "GET" ? await analista.Get(ruta) : await analista.Post(ruta, new { nombre = "x", color = "info", coordinacion = "Operativa" });
        Assert.Equal(HttpStatusCode.Forbidden, r.Estado);
    }

    [Fact]
    public async Task Solo_el_administrador_entra_a_cuentas()
    {
        Assert.Equal(HttpStatusCode.Forbidden, (await (await servidor.Entrar("jzapata")).Get("/api/admin/")).Estado);
        Assert.Equal(HttpStatusCode.OK, (await (await servidor.Entrar("direccion")).Get("/api/admin/")).Estado);
    }
}
