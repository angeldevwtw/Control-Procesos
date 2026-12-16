using ControlProcesos.Seguridad;
using System.Net;
using System.Text.Json;

namespace ControlProcesos.Pruebas;

/// <summary>Marcar con la descripción de lo que se hizo y el doble check: la líder aprueba o devuelve.</summary>
[Collection(ColeccionServidor.Nombre)]
public class PruebasMarcas(Servidor servidor)
{
    /// <summary>Cada prueba usa un vencimiento distinto para no pisarse con las demás.</summary>
    private static int siguiente;
    private static string Vence() => Permisos.Hoy().AddDays(-Interlocked.Increment(ref siguiente)).ToString("yyyy-MM-dd");

    private static async Task<string> ActividadDe(Cliente analista) =>
        (await analista.Catalogo()).GetProperty("actividades").EnumerateArray()
        .First(a => a.GetProperty("responsables").EnumerateArray().Any(n => n.GetString() == Servidor.Analista)).GetProperty("id").GetString()!;

    private static JsonElement? Marca(JsonElement estado, string actividad, string vence) =>
        estado.GetProperty("cumplimientos").TryGetProperty($"{actividad}|{vence}", out var m) ? m : null;

    [Fact]
    public async Task Marcar_exige_describir_que_se_hizo()
    {
        var analista = await servidor.Entrar("dmanco");
        var r = await analista.Post("cumplimientos", new { actividad = await ActividadDe(analista), vence = Vence(), nota = "   " });
        Assert.Equal(400, r.Codigo);
        Assert.Contains("qué se hizo", r.Detalle);
    }

    [Fact]
    public async Task La_marca_de_la_analista_queda_por_revisar_y_la_lider_la_aprueba()
    {
        var (analista, lider) = (await servidor.Entrar("dmanco"), await servidor.Entrar("jzapata"));
        var (actividad, vence) = (await ActividadDe(analista), Vence());

        Assert.Equal(HttpStatusCode.NoContent, (await analista.Post("cumplimientos", new { actividad, vence, nota = "conciliado contra la base" })).Estado);
        var marca = Marca(await analista.Estado(), actividad, vence)!.Value;
        Assert.True(marca.GetProperty("porRevisar").GetBoolean());
        Assert.Equal("Conciliado contra la base", marca.GetProperty("nota").GetString());

        Assert.Equal(HttpStatusCode.Conflict, (await analista.Post("cumplimientos", new { actividad, vence, nota = "otra vez" })).Estado);
        Assert.Equal(HttpStatusCode.Forbidden, (await analista.Post("cumplimientos/revision", new { actividad, vence, aprobar = true })).Estado);

        Assert.Equal(HttpStatusCode.NoContent, (await lider.Post("cumplimientos/revision", new { actividad, vence, aprobar = true, nota = "ok" })).Estado);
        var aprobada = Marca(await lider.Estado(), actividad, vence)!.Value;
        Assert.Equal(JsonValueKind.Null, aprobada.GetProperty("porRevisar").ValueKind);
    }

    [Fact]
    public async Task Devolver_exige_el_motivo_y_quita_la_marca()
    {
        var (analista, lider) = (await servidor.Entrar("dmanco"), await servidor.Entrar("jzapata"));
        var (actividad, vence) = (await ActividadDe(analista), Vence());
        await analista.Post("cumplimientos", new { actividad, vence, nota = "enviado" });

        Assert.Equal(400, (await lider.Post("cumplimientos/revision", new { actividad, vence, aprobar = false, nota = "" })).Codigo);
        Assert.Equal(HttpStatusCode.NoContent, (await lider.Post("cumplimientos/revision", new { actividad, vence, aprobar = false, nota = "falta el soporte" })).Estado);
        Assert.Null(Marca(await analista.Estado(), actividad, vence));
        Assert.Equal(1, servidor.Con(db => db.Devoluciones.Count(d => d.ActividadCodigo == actividad && d.Motivo == "Falta el soporte")));
    }

    [Fact]
    public async Task La_marca_de_la_lider_en_su_equipo_queda_aprobada()
    {
        var lider = await servidor.Entrar("jzapata");
        var actividad = await ActividadDe(await servidor.Entrar("dmanco"));
        var vence = Vence();
        await lider.Post("cumplimientos", new { actividad, vence, nota = "lo hice yo por la ausencia" });
        Assert.Equal(JsonValueKind.Null, Marca(await lider.Estado(), actividad, vence)!.Value.GetProperty("porRevisar").ValueKind);
    }

    [Fact]
    public async Task Nadie_marca_lo_que_no_esta_a_su_cargo()
    {
        var otra = await servidor.Entrar("ivid");
        var ajena = (await (await servidor.Entrar("direccion")).Catalogo()).GetProperty("actividades").EnumerateArray()
            .First(a => !a.GetProperty("responsables").EnumerateArray().Any(n => n.GetString() == Servidor.OtraAnalista)
                        && a.GetProperty("backup").GetString() != Servidor.OtraAnalista).GetProperty("id").GetString();
        var r = await otra.Post("cumplimientos", new { actividad = ajena, vence = Vence(), nota = "x" });
        Assert.True(r.Estado is HttpStatusCode.Forbidden or HttpStatusCode.NotFound);
    }
}
