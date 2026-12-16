using ControlProcesos.Seguridad;
using System.Net;
using System.Text.Json;

namespace ControlProcesos.Pruebas;

/// <summary>Equipo, coordinaciones, filiales, banderas, objetivos e historial.</summary>
[Collection(ColeccionServidor.Nombre)]
public class PruebasAdministracion(Servidor servidor)
{
    private static string Unico(string texto) => $"{texto} {Guid.NewGuid().ToString("N")[..6]}";

    private static async Task<JsonElement> Persona(Cliente c, string nombre) =>
        (await c.Get("equipo")).Cuerpo.EnumerateArray().First(x => x.GetProperty("nombre").GetString() == nombre);

    [Fact]
    public async Task Coordinacion_sin_lider_luego_con_lider_y_renombrada()
    {
        var direccion = await servidor.Entrar("direccion");
        var (coordinacion, persona) = (Unico("Servicio al Cliente"), Unico("Líder Nueva"));
        Assert.Equal(HttpStatusCode.NoContent, (await direccion.Post("coordinaciones", new { nombre = coordinacion, lider = (string?)null })).Estado);
        Assert.Equal("", (await direccion.Catalogo()).GetProperty("lideres").GetProperty(coordinacion).GetString());
        Assert.Equal(400, (await direccion.Post("coordinaciones", new { nombre = coordinacion })).Codigo);

        await direccion.Post("equipo", new { nombre = persona, rol = "analista", coordinacion, correo = "", login = (string?)null });
        Assert.Equal(HttpStatusCode.NoContent, (await direccion.Put($"coordinaciones/{Uri.EscapeDataString(coordinacion)}", new { nombre = coordinacion, lider = persona })).Estado);
        Assert.Equal("lider", (await Persona(direccion, persona)).GetProperty("rol").GetString());

        Assert.Contains("ya es líder", (await direccion.Put($"coordinaciones/{Uri.EscapeDataString(coordinacion)}", new { nombre = coordinacion, lider = Servidor.Lider })).Detalle);

        var renombrada = coordinacion + " R";
        await direccion.Put($"coordinaciones/{Uri.EscapeDataString(coordinacion)}", new { nombre = renombrada, lider = persona });
        Assert.Equal(renombrada, (await Persona(direccion, persona)).GetProperty("coordinacion").GetString());
        Assert.Contains("personas", (await direccion.Delete($"coordinaciones/{Uri.EscapeDataString(renombrada)}")).Detalle);
    }

    [Fact]
    public async Task La_lider_agrega_analistas_solo_en_su_coordinacion_y_no_se_cambia_el_rol()
    {
        var lider = await servidor.Entrar("jzapata");
        var nombre = Unico("Analista Nueva");
        var r = await lider.Post("equipo", new { nombre, rol = "analista", coordinacion = "Otra cualquiera", correo = "nueva@ejemplo.com", login = nombre.Replace(" ", "").ToLowerInvariant() });
        Assert.Equal(HttpStatusCode.OK, r.Estado);
        Assert.False(string.IsNullOrEmpty(r.Cuerpo.GetProperty("clave").GetString()));
        Assert.Equal("Operativa", (await Persona(lider, nombre)).GetProperty("coordinacion").GetString());

        Assert.Contains("dirección", (await lider.Post("equipo", new { nombre = Unico("X"), rol = "direccion" })).Detalle);
        var yo = await Persona(lider, Servidor.Lider);
        Assert.Contains("propio rol", (await lider.Put($"equipo/{yo.GetProperty("id").GetInt32()}", new { rol = "analista", coordinacion = "Operativa", correo = "" })).Detalle);
    }

    [Fact]
    public async Task La_clave_temporal_obliga_a_cambiarla_al_entrar()
    {
        var direccion = await servidor.Entrar("direccion");
        var (nombre, login) = (Unico("Con Cuenta"), Unico("cuenta").Replace(" ", ""));
        var clave = (await direccion.Post("equipo", new { nombre, rol = "analista", coordinacion = "Operativa", correo = "", login })).Cuerpo.GetProperty("clave").GetString();
        var entrada = await servidor.SinSesion().Post("/api/sesion", new { login, clave });
        Assert.Equal(HttpStatusCode.Conflict, entrada.Estado);
        Assert.True(entrada.Cuerpo.GetProperty("debeCambiarClave").GetBoolean());
    }

    [Fact]
    public async Task Renombrar_una_persona_lleva_el_nombre_a_sus_actividades_y_marcas()
    {
        var (direccion, lider) = (await servidor.Entrar("direccion"), await servidor.Entrar("jzapata"));
        var (nombre, nuevo) = (Unico("Antes"), Unico("Después"));
        await direccion.Post("equipo", new { nombre, rol = "analista", coordinacion = "Operativa", correo = "", login = (string?)null });
        var codigo = (await lider.Post("actividades", PruebasActividades.Nueva("De quien se renombra", ("responsables", new[] { nombre }), ("backup", null)))).Cuerpo.GetProperty("id").GetString();
        var vence = Permisos.Hoy().ToString("yyyy-MM-dd");
        await lider.Post("cumplimientos", new { actividad = codigo, vence, nota = "hecho" });
        // la marca queda a su nombre, como si la hubiera hecho ella
        servidor.Con(db => { foreach (var c in db.Cumplimientos.Where(c => c.ActividadCodigo == codigo)) c.Por = nombre; return db.SaveChanges(); });

        var p = await Persona(direccion, nombre);
        Assert.Equal(HttpStatusCode.NoContent, (await direccion.Put($"equipo/{p.GetProperty("id").GetInt32()}", new { nombre = nuevo, rol = "analista", coordinacion = "Operativa", correo = "" })).Estado);

        var act = (await direccion.Catalogo()).GetProperty("actividades").EnumerateArray().First(a => a.GetProperty("id").GetString() == codigo);
        Assert.Equal(nuevo, act.GetProperty("responsables")[0].GetString());
        Assert.Equal(nuevo, servidor.Con(db => db.Cumplimientos.Single(c => c.ActividadCodigo == codigo).Por));
        Assert.Contains("Daniela Manco", (await direccion.Put($"equipo/{p.GetProperty("id").GetInt32()}", new { nombre = Servidor.Analista, rol = "analista", coordinacion = "Operativa", correo = "" })).Detalle);
    }

    [Fact]
    public async Task Filiales_se_crean_renombran_y_solo_se_borran_si_nadie_las_usa()
    {
        var direccion = await servidor.Entrar("direccion");
        var filial = Unico("Filial");
        await direccion.Post("filiales", new { nombre = filial });
        Assert.Equal(HttpStatusCode.NoContent, (await direccion.Put($"filiales/{Uri.EscapeDataString(filial)}", new { nombre = filial + " B" })).Estado);
        Assert.Contains("actividades la usan", (await direccion.Delete("filiales/Empleados")).Detalle);
        Assert.Equal(HttpStatusCode.NoContent, (await direccion.Delete($"filiales/{Uri.EscapeDataString(filial + " B")}")).Estado);
        Assert.Equal(HttpStatusCode.Forbidden, (await (await servidor.Entrar("jzapata")).Post("filiales", new { nombre = "x" })).Estado);
    }

    [Fact]
    public async Task Banderas_se_ponen_a_las_actividades_y_al_borrarlas_se_quitan()
    {
        var (direccion, lider) = (await servidor.Entrar("direccion"), await servidor.Entrar("jzapata"));
        var bandera = Unico("SOX");
        Assert.Equal(400, (await direccion.Post("banderas", new { nombre = bandera, color = "fucsia" })).Codigo);
        await direccion.Post("banderas", new { nombre = bandera, descripcion = "Control SOX", color = "morado" });
        Assert.Contains("no existe", (await lider.Post("actividades", PruebasActividades.Nueva("Con bandera rara", ("banderas", new[] { "Nope" })))).Detalle);
        var codigo = (await lider.Post("actividades", PruebasActividades.Nueva("Con bandera", ("banderas", new[] { bandera })))).Cuerpo.GetProperty("id").GetString();

        JsonElement Banderas(JsonElement catalogo) => catalogo.GetProperty("actividades").EnumerateArray().First(a => a.GetProperty("id").GetString() == codigo).GetProperty("banderas");
        Assert.Equal(bandera, Banderas(await lider.Catalogo())[0].GetString());
        await direccion.Put($"banderas/{Uri.EscapeDataString(bandera)}", new { nombre = bandera + "2", descripcion = "", color = "info" });
        Assert.Equal(bandera + "2", Banderas(await lider.Catalogo())[0].GetString());
        await direccion.Delete($"banderas/{Uri.EscapeDataString(bandera + "2")}");
        Assert.Equal(0, Banderas(await lider.Catalogo()).GetArrayLength());
    }

    [Fact]
    public async Task El_objetivo_del_proceso_lo_escribe_la_lider_y_lo_ve_la_analista()
    {
        var (lider, analista) = (await servidor.Entrar("jzapata"), await servidor.Entrar("dmanco"));
        var a = (await analista.Catalogo()).GetProperty("actividades")[0];
        var (ramo, proceso) = (a.GetProperty("ramo").GetString(), a.GetProperty("proceso").GetString());
        Assert.Equal(HttpStatusCode.Forbidden, (await analista.Put("objetivos", new { ramo, proceso, objetivo = "x" })).Estado);
        Assert.Equal(HttpStatusCode.NotFound, (await lider.Put("objetivos", new { ramo = "No", proceso = "Existe", objetivo = "x" })).Estado);
        Assert.Equal(HttpStatusCode.NoContent, (await lider.Put("objetivos", new { ramo, proceso, objetivo = "Que llegue a tiempo." })).Estado);
        Assert.Equal("Que llegue a tiempo.", (await analista.Catalogo()).GetProperty("objetivos").GetProperty($"{ramo} › {proceso}").GetString());
    }

    [Fact]
    public async Task Lo_administrado_queda_en_el_historial_que_solo_ve_la_direccion()
    {
        var direccion = await servidor.Entrar("direccion");
        var filial = Unico("Para el historial");
        await direccion.Post("filiales", new { nombre = filial });
        var historial = (await direccion.Get("historial")).Cuerpo;
        Assert.Contains(historial.EnumerateArray(), h => h.GetProperty("detalle").GetString() == $"Creó la filial {filial}" && h.GetProperty("por").GetString() == Servidor.Direccion);
        Assert.Equal(HttpStatusCode.Forbidden, (await (await servidor.Entrar("jzapata")).Get("historial")).Estado);
    }

    [Fact]
    public async Task El_administrador_crea_espacios_con_nombre_sin_tildes()
    {
        var r = await (await servidor.Entrar("direccion")).Post("/api/admin/espacios", new { pais = "Panamá", grupo = "Grupo Cibest", empresa = "Banistmo", proyecto = Unico("Empleados") });
        Assert.Equal(HttpStatusCode.OK, r.Estado);
        Assert.StartsWith("panama-grupo-cibest-banistmo-empleados-", r.Cuerpo.GetProperty("id").GetString());
    }
}
