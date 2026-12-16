using ControlProcesos.Datos;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace ControlProcesos.Envio;

/// <summary>
/// Corre dentro de la aplicación y cada pocos minutos revisa si ya toca el envío del día de cada espacio
/// (desde Envio:Hora y si no ha salido). Si IIS reinicia o al grupo lo apagan por inactividad, al volver sale lo pendiente del día.
/// Un candado en SQL Server evita que dos copias de la aplicación (durante un reciclaje) envíen lo mismo.
/// </summary>
public class RelojEnvio(IServiceScopeFactory alcances, IOptions<OpcionesEnvio> config, IConfiguration configuracion, ILogger<RelojEnvio> log) : BackgroundService
{
    private static readonly TimeSpan Cada = TimeSpan.FromMinutes(5);
    private const string Candado = "ControlProcesos.EnvioDiario";

    protected override async Task ExecuteAsync(CancellationToken parar)
    {
        if (config.Value.Modo == OpcionesEnvio.Apagado)
        {
            log.LogInformation("Envío automático apagado (Envio:Modo)");
            return;
        }
        log.LogInformation("Envío automático en modo {Modo} desde las {Hora}", config.Value.Modo, config.Value.Hora);
        using var reloj = new PeriodicTimer(Cada);
        do
        {
            try { await Revisar(parar); }
            catch (Exception e) when (!parar.IsCancellationRequested) { log.LogError(e, "Falló la revisión del envío automático"); }
        } while (await reloj.WaitForNextTickAsync(parar));
    }

    private async Task Revisar(CancellationToken parar)
    {
        using var alcance = alcances.CreateScope();
        var envio = alcance.ServiceProvider.GetRequiredService<EnvioDiario>();
        var ahora = envio.Ahora();
        if (TimeOnly.FromDateTime(ahora) < config.Value.Hora) return;

        // conexión propia para el candado: vale mientras esté abierta y se suelta sola si la aplicación se cae
        await using var conexion = new SqlConnection(configuracion.GetConnectionString("Control"));
        await conexion.OpenAsync(parar);
        await using var pedir = new SqlCommand("DECLARE @r int; EXEC @r = sp_getapplock @Resource = @c, @LockMode = 'Exclusive', @LockOwner = 'Session', @LockTimeout = 0; SELECT @r", conexion);
        pedir.Parameters.AddWithValue("@c", Candado);
        if ((int)(await pedir.ExecuteScalarAsync(parar))! < 0) return;   // otra copia está enviando

        var db = alcance.ServiceProvider.GetRequiredService<ContextoControl>();
        foreach (var espacio in await db.Espacios.AsNoTracking().Select(e => e.Id).ToListAsync(parar))
        {
            if (await envio.YaSalio(espacio, ahora)) continue;
            try { await envio.Ejecutar(espacio, ahora); }
            catch (Exception e) { log.LogError(e, "Falló el envío del día de {Espacio}", espacio); }
        }
    }
}
