using ControlProcesos.Seguridad;
using System.Net;
using System.Text.Json;
using ControlProcesos.Catalogo;

namespace ControlProcesos.Pruebas;

/// <summary>Crear, editar (con fechas por tramos) y dar de baja actividades; el importador ya no toca lo editado en la aplicación.</summary>
[Collection(ColeccionServidor.Nombre)]
public class PruebasActividades(Servidor servidor)
{
    public static Dictionary<string, object?> Nueva(string actividad, params (string Campo, object? Valor)[] cambios)
    {
        var d = new Dictionary<string, object?>
        {
            ["coordinacion"] = "Operativa", ["ramo"] = "Ramo de prueba", ["proceso"] = "Proceso de prueba", ["actividad"] = actividad,
            ["regla"] = new { tipo = "mensual", desde = 1, hasta = 10 }, ["responsables"] = new[] { Servidor.Analista },
            ["insumo"] = "Base", ["entregable"] = "Reporte", ["backup"] = Servidor.OtraAnalista, ["filial"] = null, ["criticidad"] = "Media",
        };
        foreach (var (campo, valor) in cambios) d[campo] = valor;
        return d;
    }

    private static string Texto(JsonElement e, string campo) => e.GetProperty(campo).GetString() ?? "";

    [Fact]
    public async Task La_lider_crea_una_actividad_con_codigo_nuevo_y_queda_en_el_catalogo()
    {
        var lider = await servidor.Entrar("jzapata");
        var antes = (await lider.Catalogo()).GetProperty("actividades").EnumerateArray().Select(a => Texto(a, "id")).ToList();
        var r = await lider.Post("actividades", Nueva("Crear de prueba"));
        Assert.Equal(HttpStatusCode.OK, r.Estado);
        var codigo = Texto(r.Cuerpo, "id");
        Assert.Matches("^A\\d{3}$", codigo);
        Assert.DoesNotContain(codigo, antes);
        Assert.Contains((await (await servidor.Entrar("dmanco")).Catalogo()).GetProperty("actividades").EnumerateArray(), a => Texto(a, "id") == codigo);
        Assert.Equal("creada", (await lider.Estado()).GetProperty("cambiosActividad").GetProperty(codigo)[0].GetProperty("tipo").GetString());
    }

    [Theory]
    [InlineData("entregable", "", "entregable")]
    [InlineData("backup", Servidor.Analista, "backup")]
    [InlineData("responsables", "Persona Que No Existe", "no es una persona")]
    [InlineData("coordinacion", "No existe", "coordinación")]
    public async Task Crear_valida_los_datos(string campo, string valor, string mensaje)
    {
        var lider = await servidor.Entrar("jzapata");
        object? dato = campo == "responsables" ? new[] { valor } : valor;
        var r = await lider.Post("actividades", Nueva("Inválida", (campo, dato)));
        Assert.True(r.Codigo is 400 or 403, $"{r.Codigo} {r.Detalle}");
        if (r.Codigo == 400) Assert.Contains(mensaje, r.Detalle, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Regla_invalida_se_rechaza()
    {
        var lider = await servidor.Entrar("jzapata");
        var r = await lider.Post("actividades", Nueva("Regla mala", ("regla", new { tipo = "mensual", desde = 20, hasta = 5 })));
        Assert.Equal(400, r.Codigo);
    }

    [Fact]
    public async Task Cambiar_las_fechas_desde_un_dia_guarda_la_regla_anterior()
    {
        var lider = await servidor.Entrar("jzapata");
        var codigo = Texto((await lider.Post("actividades", Nueva("Cambia de fechas"))).Cuerpo, "id");
        var desde = Permisos.Hoy().AddDays(20).ToString("yyyy-MM-dd");
        var r = await lider.Put($"actividades/{codigo}", Nueva("Cambia de fechas", ("regla", new { tipo = "semanal", dias = new[] { 1, 3 } }), ("aplicaDesde", desde)));
        Assert.Equal(HttpStatusCode.OK, r.Estado);
        Assert.Equal("semanal", r.Cuerpo.GetProperty("regla").GetProperty("tipo").GetString());
        var anterior = r.Cuerpo.GetProperty("reglasAnteriores")[0];
        Assert.Equal(desde, Texto(anterior, "hasta"));
        Assert.Equal("mensual", anterior.GetProperty("regla").GetProperty("tipo").GetString());
    }

    [Fact]
    public async Task Editar_sin_cambios_no_deja_registro()
    {
        var lider = await servidor.Entrar("jzapata");
        var codigo = Texto((await lider.Post("actividades", Nueva("Sin cambios"))).Cuerpo, "id");
        await lider.Put($"actividades/{codigo}", Nueva("Sin cambios"));
        Assert.Equal(1, (await lider.Estado()).GetProperty("cambiosActividad").GetProperty(codigo).GetArrayLength());
    }

    [Fact]
    public async Task Dar_de_baja_y_reactivar()
    {
        var lider = await servidor.Entrar("jzapata");
        var codigo = Texto((await lider.Post("actividades", Nueva("Se da de baja"))).Cuerpo, "id");
        var baja = await lider.Put($"actividades/{codigo}/baja", new { baja = true });
        Assert.Equal(Permisos.Hoy().ToString("yyyy-MM-dd"), Texto(baja.Cuerpo, "baja"));
        var reactivada = await lider.Put($"actividades/{codigo}/baja", new { baja = false });
        Assert.Equal(JsonValueKind.Null, reactivada.Cuerpo.GetProperty("baja").ValueKind);
    }

    [Fact]
    public async Task La_lider_no_toca_otra_coordinacion_y_la_analista_no_crea()
    {
        var (direccion, lider, analista) = (await servidor.Entrar("direccion"), await servidor.Entrar("jzapata"), await servidor.Entrar("dmanco"));
        await direccion.Post("coordinaciones", new { nombre = "Coordinación ajena" });
        var ajena = await direccion.Post("actividades", Nueva("Ajena", ("coordinacion", "Coordinación ajena"), ("backup", null)));
        Assert.Equal(HttpStatusCode.OK, ajena.Estado);
        Assert.Equal(HttpStatusCode.Forbidden, (await lider.Put($"actividades/{Texto(ajena.Cuerpo, "id")}", Nueva("Ajena"))).Estado);
        Assert.Equal(HttpStatusCode.Forbidden, (await analista.Post("actividades", Nueva("No"))).Estado);
    }

    [Fact]
    public async Task Importar_el_check_list_no_toca_lo_editado_en_la_aplicacion_ni_la_estructura()
    {
        var (direccion, lider) = (await servidor.Entrar("direccion"), await servidor.Entrar("jzapata"));
        var a = (await lider.Catalogo()).GetProperty("actividades").EnumerateArray().First(x => Texto(x, "id") == "A002");
        var editada = Nueva(Texto(a, "actividad"), ("ramo", Texto(a, "ramo")), ("proceso", Texto(a, "proceso")),
            ("entregable", "Entregable cambiado en la aplicación"), ("regla", a.GetProperty("regla")),
            ("responsables", a.GetProperty("responsables").EnumerateArray().Select(n => n.GetString()).ToArray()), ("backup", null));
        Assert.Equal(HttpStatusCode.OK, (await lider.Put("actividades/A002", editada)).Estado);
        await direccion.Post("filiales", new { nombre = "Filial creada en la aplicación" });

        var resultado = await servidor.Usar(s => ((ImportadorCatalogo)s.GetService(typeof(ImportadorCatalogo))!)
            .Importar(ArchivoCatalogo.Leer(Path.Combine(Servidor.Raiz, "mvp", "js", "datos", "catalogo.js"))));

        Assert.Contains("A002", resultado.EditadasEnLaAplicacion);
        var catalogo = await direccion.Catalogo();
        Assert.Equal("Entregable cambiado en la aplicación", Texto(catalogo.GetProperty("actividades").EnumerateArray().First(x => Texto(x, "id") == "A002"), "entregable"));
        Assert.Contains(catalogo.GetProperty("filiales").EnumerateArray(), f => f.GetString() == "Filial creada en la aplicación");
    }

    [Fact]
    public async Task Una_actividad_nueva_del_check_list_rige_desde_el_dia_en_que_se_importa()
    {
        var archivo = ArchivoCatalogo.Leer(Path.Combine(Servidor.Raiz, "mvp", "js", "datos", "catalogo.js"));
        var nueva = archivo.Actividades[0] with { Id = "A100", Actividad = "Llega en una importación posterior", Responsables = ["Persona sin cuenta"], Backup = "" };
        await servidor.Usar(s => ((ImportadorCatalogo)s.GetService(typeof(ImportadorCatalogo))!)
            .Importar(archivo with { Actividades = [.. archivo.Actividades, nueva] }));

        var catalogo = await (await servidor.Entrar("direccion")).Catalogo();
        var importada = catalogo.GetProperty("actividades").EnumerateArray().First(x => Texto(x, "id") == "A100");
        Assert.Equal(Permisos.Hoy().ToString("yyyy-MM-dd"), Texto(importada, "vigenteDesde"));
        Assert.Equal(JsonValueKind.Null, catalogo.GetProperty("actividades").EnumerateArray().First(x => Texto(x, "id") == "A101").GetProperty("vigenteDesde").ValueKind);
    }
}
