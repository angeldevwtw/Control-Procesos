using ControlProcesos.Api;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace ControlProcesos.Envio;

public record ResumenEnvio(string Espacio, string Fecha, string Resultado, List<EnvioAlerta> Correos);

/// <summary>
/// El envío del día de un espacio: arma los correos con <see cref="MotorCorreos"/>, los entrega con <see cref="Cartero"/>
/// y deja cada uno en EnviosAlerta. Una fila más con Rol = "ejecución del día" marca que el día ya se hizo,
/// para no repetirlo si la aplicación se reinicia.
/// </summary>
public class EnvioDiario(ContextoControl db, IOptions<OpcionesEnvio> config, IWebHostEnvironment entorno, IConfiguration configuracion,
    IHttpClientFactory http, ILogger<EnvioDiario> log)
{
    public const string RolEjecucion = "ejecución del día";
    private const string RolEjecucionAMano = "ejecución a mano";
    private const string Automatico = "Envío automático";
    private readonly OpcionesEnvio opciones = config.Value;

    public DateTime Ahora() => TimeZoneInfo.ConvertTime(DateTime.UtcNow, opciones.Zona());

    public async Task<bool> YaSalio(string espacio, DateTime ahora)
    {
        var desde = new DateTimeOffset(ahora.Date, opciones.Zona().GetUtcOffset(ahora.Date));
        return await db.EnviosAlerta.AnyAsync(e => e.EspacioId == espacio && e.Rol == RolEjecucion && e.FechaHora >= desde && e.FechaHora < desde.AddDays(1));
    }

    /// <param name="reporte">mensual o semanal: arma ese reporte para directivos aunque no sea su día.</param>
    /// <param name="forzar">sale aunque no sea día hábil o ya haya salido hoy.</param>
    public async Task<ResumenEnvio> Ejecutar(string espacioId, DateTime ahora, string? reporte = null, bool forzar = false)
    {
        var fecha = ahora.ToString("yyyy-MM-dd");
        if (!forzar && await YaSalio(espacioId, ahora))
            return new ResumenEnvio(espacioId, fecha, "Ya salió hoy", []);
        var espacio = await db.Espacios.AsNoTracking().SingleAsync(e => e.Id == espacioId);
        var dia = new MotorCorreos(RutaPantalla(), opciones.Zona())
            .Armar(espacioId, (await EndpointsEspacios.Catalogos(db, new() { [espacioId] = Alcance.Todo })).Single(),
                await EstadoEspacio.Armar(espacio, db, Alcance.Todo), new { personas = await Personas(espacioId), reporte,
                    destinatarios = new { lideres = true, direccion = true, analistas = opciones.Analistas } }, ahora);

        var cartero = NuevoCartero();
        var registros = new List<EnvioAlerta>();
        if (dia.DiaHabil || forzar)
            foreach (var correo in dia.Correos)
                registros.Add(await Entregar(cartero, espacioId, correo, dia.Logo));

        var resultado = !dia.DiaHabil && !forzar ? "No es día hábil"
            : $"{registros.Count(r => r.Resultado is "Enviado" or "Simulacro")} de {registros.Count} correos ({opciones.Modo})";
        // lo pedido a mano no cuenta como el envío del día: el automático igual sale
        var rol = forzar || reporte is not null ? RolEjecucionAMano : RolEjecucion;
        db.EnviosAlerta.Add(Fila(espacioId, "(todos)", rol, "", registros.Sum(r => r.Alertas), $"Envío del {fecha}", resultado,
            reporte is null ? "" : $"reporte {reporte} pedido"));
        await db.SaveChangesAsync();
        log.LogInformation("Envío del día {Espacio}: {Resultado}", espacioId, resultado);
        return new ResumenEnvio(espacioId, fecha, resultado, registros);
    }

    /// <summary>
    /// Al marcar algo que vence hoy o ya venció, avisa enseguida a la líder de turno: la marca cuenta como cumplida el día que se
    /// aprueba, así que su demora la deja tarde o la hace escalar. Se apaga con Envio:AvisoAprobacion = false.
    /// </summary>
    public async Task AvisarAprobacion(string espacioId, string actividad, DateOnly vence)
    {
        if (!opciones.AvisoAprobacion || opciones.Modo == OpcionesEnvio.Apagado) return;
        var ahora = Ahora();
        if (vence > DateOnly.FromDateTime(ahora)) return;
        var espacio = await db.Espacios.AsNoTracking().SingleAsync(e => e.Id == espacioId);
        var (correo, logo) = new MotorCorreos(RutaPantalla(), opciones.Zona()).ArmarAvisoAprobacion(espacioId,
            (await EndpointsEspacios.Catalogos(db, new() { [espacioId] = Alcance.Todo })).Single(), await EstadoEspacio.Armar(espacio, db, Alcance.Todo),
            actividad, vence, ahora);
        if (correo is null) return;
        await Entregar(NuevoCartero(), espacioId, correo, logo);
        await db.SaveChangesAsync();
    }

    public const string RolPrueba = "prueba de envío";

    /// <summary>
    /// Lo que la dirección debe saber del envío automático, para el aviso del Inicio; null si todo está bien:
    /// falta configuración, hoy no corrió una hora después de la hora del envío (la aplicación estuvo apagada o falló
    /// antes de registrar), o en el último envío hubo correos con error o personas sin correo.
    /// </summary>
    public async Task<string?> Aviso(string espacio)
    {
        if (opciones.Modo == OpcionesEnvio.Apagado) return null;
        if (opciones.Faltantes() is { Count: > 0 } faltan)
            return $"El envío automático no puede salir: en el servidor falta configurar {string.Join(", ", faltan)}.";
        var ahora = Ahora();
        if (ahora.TimeOfDay > opciones.Hora.ToTimeSpan() + TimeSpan.FromHours(1) && !await YaSalio(espacio, ahora))
            return $"Hoy no salió el envío automático de las {opciones.Hora:HH:mm}. Puede que la aplicación haya estado apagada en el servidor o que haya fallado al armar los correos.";

        var ultima = await db.EnviosAlerta.AsNoTracking().Where(e => e.EspacioId == espacio && e.Rol == RolEjecucion)
            .OrderByDescending(e => e.FechaHora).FirstOrDefaultAsync();
        if (ultima is null) return null;
        var dia = TimeZoneInfo.ConvertTime(ultima.FechaHora, opciones.Zona()).Date;
        var desde = new DateTimeOffset(dia, opciones.Zona().GetUtcOffset(dia));
        var filas = await db.EnviosAlerta.AsNoTracking()
            .Where(e => e.EspacioId == espacio && e.FechaHora >= desde && e.FechaHora < desde.AddDays(1)
                && e.Rol != RolEjecucion && e.Rol != RolEjecucionAMano && e.Rol != RolPrueba)
            .Select(e => new { e.Destinatario, e.Resultado }).ToListAsync();
        var errores = filas.Count(f => f.Resultado == "Error");
        if (errores > 0)
            return $"En el envío del {dia:dd/MM} no {(errores == 1 ? "salió 1 correo" : $"salieron {errores} correos")} por un error.";
        var sinCorreo = filas.Where(f => f.Resultado == "Sin correo").Select(f => f.Destinatario).Distinct().ToList();
        if (sinCorreo.Count > 0)
            return $"{string.Join(", ", sinCorreo)} no {(sinCorreo.Count == 1 ? "recibió" : "recibieron")} el reporte del {dia:dd/MM} porque no {(sinCorreo.Count == 1 ? "tiene" : "tienen")} correo registrado en Equipo.";
        return null;
    }

    /// <summary>
    /// Un correo corto, con el logo de los reportes, por la misma vía que el envío del día: sirve para comprobar
    /// la configuración sin esperar a las 7:00. Queda en el historial con quien la pidió.
    /// </summary>
    public async Task<EnvioAlerta> Probar(string espacio, string para, string por)
    {
        var ahora = Ahora();
        var texto = $"Prueba de envío pedida por {por} el {ahora:dd/MM/yyyy} a las {ahora:HH:mm}. Si te llegó, el envío automático puede salir por {opciones.Canal()}.";
        var html = $"""
            <div style="font-family:Segoe UI,Arial,sans-serif;color:#1f1b24;max-width:560px">
              <img src="cid:logo-wtw" alt="WTW" width="120" height="47" style="display:block;margin-bottom:12px">
              <h2 style="font-size:18px;margin:0 0 8px">Prueba de envío · Control de Procesos</h2>
              <p style="margin:0">{System.Net.WebUtility.HtmlEncode(texto)}</p>
              <p style="margin:16px 0 0;font-size:12px;color:#6b6475">Este es un correo automático: por favor no lo respondas.</p>
            </div>
            """;
        var correo = new CorreoArmado(por, RolPrueba, para, 0, "Prueba de envío · Control de Procesos", html, texto, null);
        string resultado, detalle = "";
        try
        {
            await NuevoCartero().Entregar(correo, Logo(), para);
            resultado = opciones.Modo == OpcionesEnvio.Real ? "Enviado" : "Simulacro";
            if (resultado == "Simulacro") detalle = $"Quedó como .eml en {opciones.CarpetaSimulacro()}";
        }
        catch (Exception e)
        {
            (resultado, detalle) = ("Error", MensajeDe(e));
            log.LogWarning(e, "Falló la prueba de envío a {Para}", para);
        }
        var fila = Fila(espacio, por, RolPrueba, para, 0, correo.Asunto, resultado, detalle);
        db.EnviosAlerta.Add(fila);
        await db.SaveChangesAsync();
        return fila;
    }

    /// <summary>El error y sus causas internas (SmtpException suele traer la razón real adentro).</summary>
    private static string MensajeDe(Exception e)
    {
        var partes = new List<string>();
        for (var x = e; x is not null; x = x.InnerException)
            if (!partes.Contains(x.Message)) partes.Add(x.Message);
        return string.Join(" → ", partes);
    }

    /// <summary>El logo de los correos (datos/logo_correo.js), sin arrancar el motor de JavaScript.</summary>
    private byte[] Logo()
    {
        var archivo = Path.Combine(RutaPantalla(), "js", "datos", "logo_correo.js");
        if (!File.Exists(archivo)) return [];
        var m = System.Text.RegularExpressions.Regex.Match(File.ReadAllText(archivo), @"png:\s*""([A-Za-z0-9+/=]+)""");
        return m.Success ? Convert.FromBase64String(m.Groups[1].Value) : [];
    }

    public Cartero NuevoCartero() => new(opciones, http.CreateClient(nameof(Cartero)));

    private async Task<EnvioAlerta> Entregar(Cartero cartero, string espacio, CorreoArmado correo, byte[] logo)
    {
        var para = cartero.ParaDe(correo);
        string resultado, detalle = "";
        var sinCorreo = para == "" ? $"Falta el correo de {correo.Destinatario}: se registra en Configuración" : "";
        // el simulacro igual deja el .eml para revisar el contenido
        if (para == "" && opciones.Modo == OpcionesEnvio.Real)
            (resultado, detalle) = ("Sin correo", sinCorreo);
        else
        {
            try
            {
                await cartero.Entregar(correo, logo);
                (resultado, detalle) = (opciones.Modo == OpcionesEnvio.Real ? "Enviado" : "Simulacro", sinCorreo);
            }
            catch (Exception e)   // un correo que falla no detiene los demás
            {
                (resultado, detalle) = ("Error", MensajeDe(e));
                log.LogWarning(e, "No salió el correo a {Destinatario}", correo.Destinatario);
            }
        }
        // con el aviso enviado de verdad, la pantalla muestra a quien recibe las tareas como avisado
        if (resultado == "Enviado" && opciones.CorreoPrueba == "" && int.TryParse(correo.Ausencia, out var ausencia))
            db.AvisosAusencia.Add(new AvisoAusencia { AusenciaId = ausencia, A = correo.Destinatario, Fecha = DateTimeOffset.Now, Por = Automatico });
        var fila = Fila(espacio, correo.Destinatario, correo.Rol, para, correo.Alertas, correo.Asunto, resultado, detalle);
        db.EnviosAlerta.Add(fila);
        return fila;
    }

    private EnvioAlerta Fila(string espacio, string destinatario, string rol, string para, int alertas, string asunto, string resultado, string detalle) => new()
    {
        EspacioId = espacio, FechaHora = DateTimeOffset.Now, Modo = opciones.Modo + (opciones.CorreoPrueba != "" ? " (prueba)" : ""),
        Destinatario = destinatario, Rol = rol, Para = Recortar(para, 1000), Alertas = alertas, Asunto = Recortar(asunto, 500),
        Resultado = resultado, Detalle = Recortar(detalle, 2000),
    };

    private static string Recortar(string texto, int largo) => texto.Length <= largo ? texto : texto[..largo];

    /// <summary>
    /// Quiénes reciben reportes: los líderes de cada coordinación (del check list), las cuentas activas de dirección o de líder
    /// y, si se activan, los analistas. Los usuarios de la demo no entran.
    /// </summary>
    private async Task<List<object>> Personas(string espacio)
    {
        var personas = new Dictionary<string, object>();
        foreach (var c in await db.Coordinaciones.AsNoTracking().Where(c => c.EspacioId == espacio && c.Lider != "").ToListAsync())
            personas.TryAdd(c.Lider, new { id = c.Lider, nombre = c.Lider, rol = "lider", coordinacion = c.Nombre });
        var activas = db.Cuentas.Where(c => c.Activa).Select(c => (int?)c.Id);
        foreach (var u in await db.Usuarios.AsNoTracking().Where(u => u.EspacioId == espacio && activas.Contains(u.CuentaId)).ToListAsync())
            personas.TryAdd(u.Nombre, new { id = u.Nombre, nombre = u.Nombre, rol = u.Rol, coordinacion = u.Coordinacion });
        if (opciones.Analistas)
            foreach (var a in await db.Actividades.AsNoTracking().Include(a => a.Responsables).Where(a => a.EspacioId == espacio).ToListAsync())
                foreach (var r in a.Responsables)
                    personas.TryAdd(r.Nombre, new { id = r.Nombre, nombre = r.Nombre, rol = "analista", coordinacion = a.Coordinacion });
        return [.. personas.Values];
    }

    private string RutaPantalla() =>
        Path.GetFullPath(configuracion["Pantalla:Ruta"] ?? "wwwroot", entorno.ContentRootPath);
}
