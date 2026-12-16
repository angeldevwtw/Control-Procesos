using System.Text.Json;
using Jint;

namespace ControlProcesos.Envio;

public record CorreoArmado(string Destinatario, string Rol, string Correo, int Alertas, string Asunto, string Html, string Texto, string? Ausencia);

public record CorreosDelDia(string Fecha, bool DiaHabil, List<CorreoArmado> Correos, byte[] Logo);

/// <summary>
/// Arma los correos del día ejecutando el mismo JavaScript de la pantalla (interfaz/correos_del_dia.js y lo que usa),
/// así el correo y la pantalla dan las mismas cifras sin tener las reglas escritas dos veces.
/// </summary>
public class MotorCorreos(string rutaPantalla, TimeZoneInfo zona)
{
    // en el orden en que los carga la pantalla; datos/catalogo.js no va porque el catálogo sale de la base
    private static readonly string[] Archivos =
    [
        "datos/espacio.js", "datos/logo_correo.js",
        "logica/fechas.js", "logica/periodicidad.js", "logica/ausencias.js", "logica/ejecuciones.js", "logica/indicadores.js", "logica/roles.js",
        "logica/demo.js", "logica/permisos.js", "logica/consultas.js", "logica/alertas.js", "logica/correos.js", "logica/reportes.js", "logica/controles.js",
        "interfaz/formatos.js", "interfaz/contenido_correo.js", "interfaz/plantilla_correo.js", "interfaz/correo_directivo.js", "interfaz/correos_del_dia.js",
    ];

    private static readonly JsonSerializerOptions Formato = new(JsonSerializerDefaults.Web);

    public CorreosDelDia Armar(string espacio, object catalogo, object estado, object opciones, DateTime ahora)
    {
        var motor = new Engine(o => o.LocalTimeZone(zona).TimeoutInterval(TimeSpan.FromMinutes(2)).LimitRecursion(1000));
        motor.Execute("globalThis.window = globalThis;");
        motor.SetValue("ESPACIO_PEDIDO", espacio);
        motor.Execute($"window.ESPACIOS = [{JsonSerializer.Serialize(catalogo, Formato)}];");
        foreach (var archivo in Archivos)
            motor.Execute(File.ReadAllText(Path.Combine(rutaPantalla, "js", archivo)), archivo);

        motor.SetValue("ESTADO_JSON", JsonSerializer.Serialize(estado, Formato));
        motor.SetValue("OPCIONES_JSON", JsonSerializer.Serialize(opciones, Formato));
        var json = motor.Evaluate($"""
            JSON.stringify(correosDelDia(JSON.parse(ESTADO_JSON),
              new Date({ahora.Year}, {ahora.Month - 1}, {ahora.Day}, {ahora.Hour}, {ahora.Minute}), JSON.parse(OPCIONES_JSON)))
            """).AsString();
        var resultado = JsonSerializer.Deserialize<ResultadoJs>(json, Formato)!;
        var logo = Convert.FromBase64String(motor.Evaluate("LOGO_CORREO.png").AsString());
        return new CorreosDelDia(resultado.Fecha, resultado.Dia_habil, resultado.Correos, logo);
    }

    private record ResultadoJs(string Fecha, bool Dia_habil, List<CorreoArmado> Correos);
}
