using System.Security.Claims;
using ControlProcesos.Cuentas;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record NuevaCuenta(string Login, string Nombre, string? Clave, bool Administrador, Acceso Acceso);
public record EstadoCuenta(bool Activa, bool Administrador);
public record ClaveTemporal(string? Clave);
public record NuevoEspacio(string? Pais, string? Grupo, string? Empresa, string? Proyecto);

/// <summary>Pantalla Cuentas: solo para administradores, que ven y manejan las cuentas de todos los espacios.</summary>
public static class EndpointsAdministracion
{
    public static void MapAdministracion(this IEndpointRouteBuilder rutas)
    {
        var admin = rutas.MapGroup("/api/admin").RequireAuthorization()
            .AddEndpointFilter(async (c, siguiente) =>
            {
                var db = c.HttpContext.RequestServices.GetRequiredService<ContextoControl>();
                var id = c.HttpContext.User.CuentaId();
                return await db.Cuentas.AnyAsync(x => x.Id == id && x.Administrador) ? await siguiente(c) : Results.Forbid();
            });
        admin.MapGet("/", Listar);
        admin.MapPost("/cuentas", Crear);
        admin.MapPut("/cuentas/{id:int}", CambiarEstado);
        admin.MapPut("/cuentas/{id:int}/accesos", DarAcceso);
        admin.MapDelete("/cuentas/{id:int}/accesos/{espacio}", QuitarAcceso);
        admin.MapPost("/cuentas/{id:int}/clave", Restablecer);
        admin.MapPost("/espacios", CrearEspacio);
    }

    /// <summary>Un espacio nuevo (País › Grupo › Empresa › Proyecto), vacío: luego se le da acceso a su dirección, que crea lo demás.</summary>
    private static async Task<IResult> CrearEspacio(NuevoEspacio n, ContextoControl db)
    {
        var partes = new[] { n.Pais, n.Grupo, n.Empresa, n.Proyecto }.Select(x => (x ?? "").Trim()).ToArray();
        if (partes.Any(x => x == "" || x.Length > 100)) return Problema("Escribe el país, el grupo, la empresa y el proyecto");
        var id = Slug(string.Join("-", partes));
        if (id.Length is 0 or > 100) return Problema("El nombre del espacio es muy largo");
        if (await db.Espacios.AnyAsync(e => e.Id == id)) return Problema("Ya existe ese espacio");
        db.Espacios.Add(new Espacio
        {
            Id = id, Pais = partes[0], Grupo = partes[1], Empresa = partes[2], Proyecto = partes[3],
            InicioSeguimiento = Permisos.Hoy(),
        });
        await db.SaveChangesAsync();
        return Results.Ok(new { id, aviso = $"Espacio creado: dale acceso a su dirección para que cree coordinaciones, filiales y actividades" });
    }

    /// <summary>colombia-grupo-cibest-...: minúsculas, sin tildes y con guiones.</summary>
    private static string Slug(string texto)
    {
        var sinTildes = new string(texto.Normalize(System.Text.NormalizationForm.FormD)
            .Where(c => System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark).ToArray());
        return System.Text.RegularExpressions.Regex.Replace(sinTildes.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
    }

    private static async Task<IResult> Listar(ContextoControl db)
    {
        var accesos = await db.Usuarios.AsNoTracking().Where(u => u.CuentaId != null).ToListAsync();
        var cuentas = (await db.Cuentas.AsNoTracking().OrderBy(c => c.Nombre).ToListAsync()).Select(c => new
        {
            c.Id, c.Login, c.Nombre, c.Activa, c.Administrador, c.DebeCambiarClave,
            bloqueadaHasta = c.BloqueadaHasta > DateTimeOffset.Now ? c.BloqueadaHasta : null,
            accesos = accesos.Where(u => u.CuentaId == c.Id).OrderBy(u => u.EspacioId)
                .Select(u => new { espacio = u.EspacioId, rol = u.Rol, coordinacion = u.Coordinacion }),
        });
        var espacios = await db.Espacios.AsNoTracking().Include(e => e.Coordinaciones).OrderBy(e => e.Id).ToListAsync();
        var personas = await db.Responsables.AsNoTracking().Select(r => new { r.EspacioId, r.Nombre }).Distinct().ToListAsync();
        return Results.Ok(new
        {
            cuentas,
            espacios = espacios.Select(e => new
            {
                id = e.Id,
                ruta = string.Join(" › ", new[] { e.Pais, e.Grupo, e.Empresa, e.Proyecto }.Where(n => n != "")),
                coordinaciones = e.Coordinaciones.OrderBy(c => c.Nombre).Select(c => c.Nombre),
                // quienes aparecen en el check list: así el nombre de la cuenta queda igual y se cruza con sus actividades
                personas = personas.Where(p => p.EspacioId == e.Id).Select(p => p.Nombre)
                    .Concat(e.Coordinaciones.Select(c => c.Lider)).Distinct().Order(),
            }),
        });
    }

    private static async Task<IResult> Crear(NuevaCuenta nueva, AdministracionCuentas cuentas)
    {
        var (_, resultado) = await cuentas.Crear(nueva.Login, nueva.Nombre, nueva.Clave, nueva.Administrador, nueva.Acceso);
        return Responder(resultado);
    }

    private static async Task<IResult> CambiarEstado(int id, EstadoCuenta estado, ContextoControl db, ClaimsPrincipal p)
    {
        if (await db.Cuentas.FindAsync(id) is not { } cuenta) return Results.NotFound();
        // nadie se deja por fuera a sí mismo: siempre queda al menos un administrador activo
        if (id == p.CuentaId() && (!estado.Activa || !estado.Administrador))
            return Problema("No puedes desactivar tu propia cuenta ni quitarte el permiso de administrador");
        AdministracionCuentas.CambiarEstado(cuenta, estado.Activa);
        cuenta.Administrador = estado.Administrador;
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    private static async Task<IResult> DarAcceso(int id, Acceso acceso, ContextoControl db, AdministracionCuentas cuentas)
    {
        if (await db.Cuentas.FindAsync(id) is not { } cuenta) return Results.NotFound();
        var resultado = await cuentas.DarAcceso(cuenta, acceso);
        if (resultado.Error is null) await db.SaveChangesAsync();
        return Responder(resultado);
    }

    private static async Task<IResult> QuitarAcceso(int id, string espacio, ContextoControl db, AdministracionCuentas cuentas)
    {
        if (await db.Cuentas.FindAsync(id) is not { } cuenta) return Results.NotFound();
        var resultado = await cuentas.QuitarAcceso(cuenta, espacio);
        if (resultado.Error is null) await db.SaveChangesAsync();
        return Responder(resultado);
    }

    private static async Task<IResult> Restablecer(int id, ClaveTemporal temporal, ContextoControl db)
    {
        if (await db.Cuentas.FindAsync(id) is not { } cuenta) return Results.NotFound();
        var resultado = AdministracionCuentas.Restablecer(cuenta, temporal.Clave);
        if (resultado.Error is null) await db.SaveChangesAsync();
        return Responder(resultado);
    }

    private static IResult Responder(Resultado r) =>
        r.Error is not null ? Problema(r.Error) : Results.Ok(new { aviso = r.Aviso, clave = r.Clave });

    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
