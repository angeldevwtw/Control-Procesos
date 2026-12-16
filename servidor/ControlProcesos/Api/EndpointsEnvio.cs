using System.Security.Claims;
using ControlProcesos.Datos;
using ControlProcesos.Envio;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace ControlProcesos.Api;

/// <summary>
/// Configuración → Envío automático (solo dirección): cómo está el envío, por dónde sale, qué le falta, lo último que salió
/// y una prueba de envío para comprobar la configuración sin esperar al envío del día.
/// </summary>
public static class EndpointsEnvio
{
    public record PruebaPedida(string? Para);

    public static void MapEnvio(this IEndpointRouteBuilder rutas)
    {
        rutas.MapGet("/api/espacios/{espacio}/envios", Leer).RequireAuthorization();
        rutas.MapPost("/api/espacios/{espacio}/envios/prueba", Probar).RequireAuthorization();
        rutas.MapGet("/api/espacios/{espacio}/envios/aviso", Aviso).RequireAuthorization();
    }

    /// <summary>El aviso del Inicio cuando el envío automático tiene un problema; solo para quien administra (dirección).</summary>
    private static async Task<IResult> Aviso(string espacio, ContextoControl db, ClaimsPrincipal p, EnvioDiario envio)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        return Results.Ok(new { aviso = u.Puede(Permisos.Usuarios) ? await envio.Aviso(espacio) : null });
    }

    private static async Task<IResult> Leer(string espacio, ContextoControl db, ClaimsPrincipal p, IOptions<OpcionesEnvio> config)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!u.Puede(Permisos.Usuarios)) return Results.Forbid();
        var o = config.Value;
        var historial = await db.EnviosAlerta.AsNoTracking().Where(e => e.EspacioId == espacio)
            .OrderByDescending(e => e.FechaHora).ThenByDescending(e => e.Id).Take(60)
            .Select(e => new { fechaHora = e.FechaHora, e.Modo, e.Destinatario, e.Rol, e.Para, e.Alertas, e.Asunto, e.Resultado, e.Detalle })
            .ToListAsync();
        return Results.Ok(new
        {
            modo = o.Modo, hora = o.Hora.ToString("HH:mm"), prueba = o.CorreoPrueba != "", analistas = o.Analistas,
            via = o.PorGraph ? OpcionesEnvio.ViaGraph : OpcionesEnvio.ViaSmtp, canal = o.Canal(), faltan = o.Faltantes(),
            miCorreo = u.Correo ?? "", historial,
        });
    }

    private static async Task<IResult> Probar(string espacio, PruebaPedida pedida, ContextoControl db, ClaimsPrincipal p,
        IOptions<OpcionesEnvio> config, EnvioDiario envio)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u) return Results.NotFound();
        if (!u.Puede(Permisos.Usuarios)) return Results.Forbid();
        if (config.Value.Modo == OpcionesEnvio.Apagado)
            return Problema("El envío está apagado (Envio:Modo). Para probar, ponlo en simulacro o envio");
        var para = (pedida.Para ?? "").Trim();
        if (para == "") para = u.Correo ?? "";
        if (para == "") return Problema("Escribe a qué correo enviar la prueba");
        if (EndpointsEquipo.ProblemaCorreo(para) is { } malo) return Problema(malo);
        var fila = await envio.Probar(espacio, para, u.Nombre);
        return Results.Ok(new { resultado = fila.Resultado, detalle = fila.Detalle, para = fila.Para, canal = config.Value.Canal() });
    }

    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
