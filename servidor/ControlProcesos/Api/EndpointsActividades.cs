using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using ControlProcesos.Catalogo;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record ActividadEnviada(
    string? Coordinacion, string? Ramo, string? Proceso, string? Actividad, JsonElement Regla, List<string>? Responsables,
    string? Insumo, string? Entregable, string? Backup, string? Filial, string? Criticidad,
    string? Aseguradora, string? Observaciones, string? Riesgos, string? Obligacion, string? Factores, DateOnly? AplicaDesde,
    List<string>? Banderas = null);
public record BajaEnviada(bool Baja);

/// <summary>
/// Crear, editar y dar de baja actividades desde la pantalla (logica/actividades.js): la líder en su coordinación y la dirección en todas.
/// Cada cambio queda en CambiosActividad con quién, cuándo y qué cambió, e importar-catalogo ya no pisa esas actividades.
/// Un cambio de fechas rige desde AplicaDesde: lo que vencía antes sigue con la regla anterior.
/// </summary>
public static class EndpointsActividades
{
    private static readonly Dictionary<string, string> Periodicidades = new()
    {
        ["diario"] = "Diaria", ["semanal"] = "Semanal", ["quincenal"] = "Quincenal", ["mensual"] = "Mensual", ["anual"] = "Anual",
    };

    public static void MapActividades(this IEndpointRouteBuilder rutas)
    {
        var api = rutas.MapGroup("/api/espacios/{espacio}/actividades").RequireAuthorization();
        api.MapPost("/", Crear);
        api.MapPut("/{codigo}", Editar);
        api.MapPut("/{codigo}/baja", CambiarBaja);
    }

    private static async Task<IResult> Crear(string espacio, ActividadEnviada a, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!u.Puede(Permisos.Configurar) || !u.AlcanzaCoordinacion(a.Coordinacion)) return Results.Forbid();
        var (regla, error) = await Validar(db, espacio, a);
        if (error is not null) return Problema(error);

        var codigos = await db.Actividades.Where(x => x.EspacioId == espacio).Select(x => x.Codigo).ToListAsync();
        var siguiente = codigos.Select(c => c.StartsWith('A') && int.TryParse(c[1..], out var n) ? n : 0).DefaultIfEmpty().Max() + 1;
        var act = new Actividad
        {
            EspacioId = espacio, Codigo = $"A{siguiente:000}", Ramo = "", Proceso = "", Nombre = "", Periodicidad = "", Regla = regla!, Coordinacion = "",
            VigenteDesde = a.AplicaDesde ?? Permisos.Hoy(),
        };
        Copiar(a, act, regla!);
        db.Actividades.Add(act);
        var ajuste = new AjusteActividad { EspacioId = espacio, ActividadCodigo = act.Codigo };
        CopiarAjuste(a, ajuste);
        db.Ajustes.Add(ajuste);
        db.CambiosActividad.Add(Cambio(act, u, "creada", []));
        await db.SaveChangesAsync();
        return Results.Ok(EndpointsEspacios.ACatalogo(act));
    }

    private static async Task<IResult> Editar(string espacio, string codigo, ActividadEnviada a, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (await ActividadDe(db, espacio, codigo) is not { } act) return Results.NotFound();
        if (!u.Puede(Permisos.Configurar) || !u.AlcanzaCoordinacion(act.Coordinacion) || !u.AlcanzaCoordinacion(a.Coordinacion)) return Results.Forbid();
        var (regla, error) = await Validar(db, espacio, a);
        if (error is not null) return Problema(error);

        var ajuste = await db.Ajustes.FindAsync(espacio, codigo);
        if (ajuste is null) db.Ajustes.Add(ajuste = new AjusteActividad { EspacioId = espacio, ActividadCodigo = codigo });
        var antes = Foto(act, ajuste);
        if (regla != (antes["regla"] as JsonNode)!.ToJsonString())
        {
            act.ReglasAnteriores = ConReglaAnterior(act, ajuste, a.AplicaDesde ?? Permisos.Hoy());
            (act.FechaPorConfirmar, act.ComentarioFecha) = (false, "");
        }
        Copiar(a, act, regla!);
        CopiarAjuste(a, ajuste);
        var cambios = Diferencias(antes, Foto(act, ajuste));
        if (cambios.Count > 0) db.CambiosActividad.Add(Cambio(act, u, "editada", cambios));
        await db.SaveChangesAsync();
        return Results.Ok(EndpointsEspacios.ACatalogo(act));
    }

    /// <summary>La baja rige desde hoy: lo que vencía antes se conserva (y lo vencido sin cumplir sigue a la vista).</summary>
    private static async Task<IResult> CambiarBaja(string espacio, string codigo, BajaEnviada b, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (await ActividadDe(db, espacio, codigo) is not { } act) return Results.NotFound();
        if (!u.Puede(Permisos.Configurar) || !u.AlcanzaCoordinacion(act.Coordinacion)) return Results.Forbid();
        if (b.Baja != act.Baja.HasValue)
        {
            act.Baja = b.Baja ? Permisos.Hoy() : null;
            db.CambiosActividad.Add(Cambio(act, u, b.Baja ? "baja" : "reactivada", []));
            await db.SaveChangesAsync();
        }
        return Results.Ok(EndpointsEspacios.ACatalogo(act));
    }

    private static async Task<(string? Regla, string? Error)> Validar(ContextoControl db, string espacio, ActividadEnviada a)
    {
        if (!await db.Coordinaciones.AnyAsync(c => c.EspacioId == espacio && c.Nombre == a.Coordinacion)) return (null, "Elige la coordinación");
        if (Texto(a.Ramo) == "" || Texto(a.Proceso) == "" || Texto(a.Actividad) == "") return (null, "Faltan el ramo, el proceso o la actividad");
        if (Texto(a.Ramo).Length > 200 || Texto(a.Proceso).Length > 200 || Texto(a.Actividad).Length > 500) return (null, "El ramo, el proceso o la actividad son muy largos");
        if (Texto(a.Entregable) == "") return (null, "Falta el entregable");
        if (new[] { a.Insumo, a.Entregable, a.Observaciones, a.Riesgos, a.Obligacion, a.Factores }.Any(t => Texto(t).Length > 4000))
            return (null, "Un texto pasa de 4000 caracteres");
        if (new[] { a.Aseguradora, a.Backup, a.Filial, a.Criticidad }.Any(t => Texto(t).Length > 200)) return (null, "Un dato pasa de 200 caracteres");
        var responsables = Responsables(a);
        if (responsables.Count == 0) return (null, "Elige al menos un responsable");
        var personas = await PersonasDe(db, espacio);
        if (responsables.Append(Texto(a.Backup)).FirstOrDefault(n => n != "" && !personas.Contains(n)) is { } desconocida)
            return (null, $"{desconocida} no es una persona del espacio");
        if (responsables.Contains(Texto(a.Backup))) return (null, "El backup no puede ser uno de los responsables");
        if (a.Banderas is { Count: > 0 } banderas)
        {
            var existen = await db.Banderas.Where(b => b.EspacioId == espacio).Select(b => b.Nombre).ToListAsync();
            if (banderas.FirstOrDefault(b => !existen.Contains(b)) is { } rara) return (null, $"La bandera {rara} no existe");
        }
        if (a.AplicaDesde is { } desde && (desde < Permisos.Hoy() || desde > Permisos.Hoy().AddYears(1)))
            return (null, "La fecha desde la que aplica debe ser de hoy en adelante");
        var regla = NormalizarRegla(a.Regla, out var error);
        return (regla, error);
    }

    /// <summary>Quienes pueden quedar a cargo: los usuarios del espacio, los responsables de hoy y las líderes.</summary>
    private static async Task<HashSet<string>> PersonasDe(ContextoControl db, string espacio) =>
        (await db.Usuarios.Where(x => x.EspacioId == espacio).Select(x => x.Nombre).ToListAsync())
        .Concat(await db.Responsables.Where(x => x.EspacioId == espacio).Select(x => x.Nombre).ToListAsync())
        .Concat(await db.Coordinaciones.Where(x => x.EspacioId == espacio).Select(x => x.Lider).ToListAsync())
        .ToHashSet();

    /// <summary>La regla con solo lo que aplica a su tipo y en el orden de periodicidad.js (normalizarRegla), para poder compararla.</summary>
    public static string? NormalizarRegla(JsonElement r, out string? error)
    {
        error = null;
        var tipo = r.ValueKind == JsonValueKind.Object && r.TryGetProperty("tipo", out var t) && t.ValueKind == JsonValueKind.String ? t.GetString()! : "";
        if (!Periodicidades.ContainsKey(tipo)) { error = "Elige la periodicidad"; return null; }
        int? Numero(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetInt32(out var n) ? n : null;
        var habil = r.TryGetProperty("habil", out var h) && h.ValueKind == JsonValueKind.True;
        var tope = habil ? 23 : 31;
        bool Rango(int? desde, int? hasta) => desde is >= 1 && hasta is { } fin && fin >= desde && fin <= tope;
        var regla = new JsonObject { ["tipo"] = tipo };
        switch (tipo)
        {
            case "semanal":
                var dias = r.TryGetProperty("dias", out var d) && d.ValueKind == JsonValueKind.Array
                    ? d.EnumerateArray().Select(x => x.TryGetInt32(out var n) ? n : 0).Distinct().Order().ToList() : [];
                if (dias.Count == 0 || dias.Any(n => n is < 1 or > 5)) { error = "Elige los días de la semana"; return null; }
                regla["dias"] = new JsonArray(dias.Select(n => (JsonNode)n).ToArray());
                break;
            case "quincenal":
                var cortes = r.TryGetProperty("cortes", out var c) && c.ValueKind == JsonValueKind.Array
                    ? c.EnumerateArray().Select(x => x.ValueKind == JsonValueKind.Array ? x.EnumerateArray().Select(y => y.TryGetInt32(out var n) ? n : 0).ToList() : []).ToList() : [];
                if (cortes.Count is < 1 or > 2 || cortes.Any(x => x.Count != 2 || !Rango(x[0], x[1]))) { error = "Revisa los días de cada quincena"; return null; }
                regla["cortes"] = new JsonArray(cortes.Select(x => (JsonNode)new JsonArray(x[0], x[1])).ToArray());
                break;
            case "mensual":
                if (!Rango(Numero(r, "desde"), Numero(r, "hasta"))) { error = $"Revisa los días: del 1 al {tope}, y el primero no puede ser mayor"; return null; }
                (regla["desde"], regla["hasta"]) = (Numero(r, "desde"), Numero(r, "hasta"));
                if (habil) regla["habil"] = true;
                break;
            case "anual":
                if (Numero(r, "mes") is not (>= 0 and <= 11)) { error = "Elige el mes"; return null; }
                regla["mes"] = Numero(r, "mes");
                if (Numero(r, "hasta") is not null)
                {
                    if (!Rango(Numero(r, "desde"), Numero(r, "hasta"))) { error = $"Revisa los días: del 1 al {tope}, y el primero no puede ser mayor"; return null; }
                    (regla["desde"], regla["hasta"]) = (Numero(r, "desde"), Numero(r, "hasta"));
                    if (habil) regla["habil"] = true;
                }
                break;
        }
        return regla.ToJsonString();
    }

    /// <summary>Guarda la regla vigente en la historia para lo que vence antes de desde (como actividades.js, conReglaAnterior).</summary>
    private static string ConReglaAnterior(Actividad act, AjusteActividad ajuste, DateOnly desde)
    {
        if (act.VigenteDesde is { } inicio && desde <= inicio) return act.ReglasAnteriores;
        var dia = desde.ToString("yyyy-MM-dd");
        var anteriores = EndpointsEspacios.ReglasAnteriores(act.ReglasAnteriores);
        var quedan = anteriores.Where(t => string.CompareOrdinal(t.Hasta, dia) <= 0).ToList();
        var vigente = anteriores.FirstOrDefault(t => string.CompareOrdinal(t.Hasta, dia) > 0)?.Regla ?? JsonSerializer.SerializeToElement(ReglaVigente(act, ajuste));
        if (quedan.Count == 0 || string.CompareOrdinal(quedan[^1].Hasta, dia) < 0) quedan.Add(new ReglaAnterior(dia, vigente));
        return JsonSerializer.Serialize(quedan, ArchivoCatalogo.Formato);
    }

    /// <summary>La regla con el mes que la líder haya elegido para las anuales (periodicidad.js, reglaDe).</summary>
    private static JsonNode ReglaVigente(Actividad act, AjusteActividad ajuste)
    {
        var regla = JsonNode.Parse(act.Regla)!;
        if (ajuste.MesAnual is { } mes && regla["tipo"]?.GetValue<string>() == "anual") regla["mes"] = mes;
        return NormalizarRegla(JsonSerializer.SerializeToElement(regla), out _) is { } normal ? JsonNode.Parse(normal)! : regla;
    }

    private static void Copiar(ActividadEnviada a, Actividad act, string regla)
    {
        act.Coordinacion = a.Coordinacion!;
        act.Ramo = Texto(a.Ramo);
        act.Proceso = Texto(a.Proceso);
        act.Nombre = Texto(a.Actividad);
        act.Regla = regla;
        act.Periodicidad = Periodicidades[JsonNode.Parse(regla)!["tipo"]!.GetValue<string>()];
        act.Insumo = Texto(a.Insumo);
        act.Entregable = Texto(a.Entregable);
        act.Aseguradora = Texto(a.Aseguradora);
        act.Observaciones = Texto(a.Observaciones);
        act.Riesgos = Texto(a.Riesgos);
        act.Obligacion = Texto(a.Obligacion);
        act.Factores = Texto(a.Factores);
        var deseados = Responsables(a);
        act.Responsables.RemoveAll(r => !deseados.Contains(r.Nombre));
        for (var i = 0; i < deseados.Count; i++)
        {
            if (act.Responsables.Find(r => r.Nombre == deseados[i]) is { } r) r.Orden = i;
            else act.Responsables.Add(new Responsable { EspacioId = act.EspacioId, ActividadCodigo = act.Codigo, Nombre = deseados[i], Orden = i });
        }
        if (a.Banderas is null) return;
        var banderas = a.Banderas.Select(Texto).Where(b => b != "").Distinct().ToList();
        act.Banderas.RemoveAll(b => !banderas.Contains(b.Bandera));
        foreach (var b in banderas.Where(b => !act.Banderas.Any(x => x.Bandera == b)))
            act.Banderas.Add(new BanderaActividad { EspacioId = act.EspacioId, ActividadCodigo = act.Codigo, Bandera = b });
    }

    /// <summary>Backup, filial y criticidad van en el ajuste, como cuando la líder los cambia en la ficha; el mes de las anuales queda en la regla.</summary>
    private static void CopiarAjuste(ActividadEnviada a, AjusteActividad ajuste)
    {
        ajuste.Backup = Vacio(a.Backup);
        ajuste.Filial = Vacio(a.Filial);
        ajuste.Criticidad = Vacio(a.Criticidad);
        ajuste.MesAnual = null;
    }

    /// <summary>Lo editable de la actividad, con backup, filial y criticidad vigentes, para saber qué cambió (actividades.js, fotoActividad).</summary>
    private static Dictionary<string, object?> Foto(Actividad act, AjusteActividad ajuste) => new()
    {
        ["coordinacion"] = act.Coordinacion, ["ramo"] = act.Ramo, ["proceso"] = act.Proceso, ["actividad"] = act.Nombre,
        ["regla"] = ReglaVigente(act, ajuste),
        ["responsables"] = act.Responsables.OrderBy(r => r.Orden).Select(r => r.Nombre).ToList(),
        ["banderas"] = act.Banderas.Select(b => b.Bandera).Order().ToList(),
        ["insumo"] = act.Insumo, ["entregable"] = act.Entregable,
        ["backup"] = ajuste.Backup ?? act.Backup, ["filial"] = ajuste.Filial ?? act.Filial, ["criticidad"] = ajuste.Criticidad ?? "",
        ["aseguradora"] = act.Aseguradora, ["observaciones"] = act.Observaciones, ["riesgos"] = act.Riesgos,
        ["obligacion"] = act.Obligacion, ["factores"] = act.Factores,
    };

    private static List<object> Diferencias(Dictionary<string, object?> antes, Dictionary<string, object?> despues) =>
        antes.Keys.Where(k => JsonSerializer.Serialize(antes[k]) != JsonSerializer.Serialize(despues[k]))
            .Select(k => (object)new { campo = k, antes = antes[k], despues = despues[k] }).ToList();

    private static CambioActividad Cambio(Actividad act, Usuario u, string tipo, List<object> detalle) => new()
    {
        EspacioId = act.EspacioId, ActividadCodigo = act.Codigo, Fecha = DateTimeOffset.Now, Por = u.Nombre, Tipo = tipo,
        Detalle = JsonSerializer.Serialize(detalle, ArchivoCatalogo.Formato),
    };

    private static List<string> Responsables(ActividadEnviada a) =>
        (a.Responsables ?? []).Select(Texto).Where(n => n != "").Distinct().ToList();

    private static Task<Actividad?> ActividadDe(ContextoControl db, string espacio, string codigo) =>
        db.Actividades.Include(a => a.Responsables).Include(a => a.Banderas).SingleOrDefaultAsync(a => a.EspacioId == espacio && a.Codigo == codigo);

    private static string Texto(string? texto) => (texto ?? "").Trim();
    private static string? Vacio(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
