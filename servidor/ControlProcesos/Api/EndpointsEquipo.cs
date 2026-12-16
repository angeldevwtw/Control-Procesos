using System.Security.Claims;
using System.Text.Json;
using ControlProcesos.Catalogo;
using ControlProcesos.Cuentas;
using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Api;

public record PersonaEnviada(string? Nombre, string? Rol, string? Coordinacion, string? Correo, string? Login);
public record CuentaEnviada(string? Login);
public record ActivaEnviada(bool Activa);

/// <summary>
/// Equipo del espacio (vistas/equipo.js): la dirección crea y cambia personas de todo el espacio y la líder las analistas de su
/// coordinación, con su cuenta y clave temporal. La líder de una coordinación se asigna en Coordinaciones, no aquí.
/// Nadie se cambia a sí mismo el rol ni toca cuentas de administradores sin serlo. Cada cambio queda en CambiosAdministracion.
/// </summary>
public static class EndpointsEquipo
{
    public static void MapEquipo(this IEndpointRouteBuilder rutas)
    {
        var api = rutas.MapGroup("/api/espacios/{espacio}/equipo").RequireAuthorization();
        api.MapGet("/", Listar);
        api.MapPost("/", Crear);
        api.MapPut("/{id:int}", Editar);
        api.MapPost("/{id:int}/cuenta", CrearCuenta);
        api.MapPost("/{id:int}/clave", Restablecer);
        api.MapPut("/{id:int}/activa", CambiarActiva);
    }

    private static async Task<IResult> Listar(string espacio, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Quien(db, p, espacio) is not ({ } u, var admin)) return Results.Forbid();
        var personas = await db.Usuarios.AsNoTracking().Where(x => x.EspacioId == espacio).OrderBy(x => x.Nombre).ToListAsync();
        if (u.CoordinacionVigente is { } propia) personas = personas.Where(x => x.Coordinacion == propia || x.Nombre == u.Nombre).ToList();
        var ids = personas.Select(x => x.CuentaId).OfType<int>().ToList();
        var cuentas = await db.Cuentas.AsNoTracking().Where(c => ids.Contains(c.Id)).ToDictionaryAsync(c => c.Id);
        var actividades = (await db.Responsables.AsNoTracking().Where(r => r.EspacioId == espacio).Select(r => r.Nombre).ToListAsync())
            .GroupBy(n => n).ToDictionary(g => g.Key, g => g.Count());
        var lideres = await db.Coordinaciones.AsNoTracking().Where(c => c.EspacioId == espacio && c.Lider != "").ToDictionaryAsync(c => c.Lider, c => c.Nombre);
        return Results.Ok(personas.Select(x =>
        {
            var cuenta = x.CuentaId is { } id ? cuentas.GetValueOrDefault(id) : null;
            return new
            {
                id = x.Id, nombre = x.Nombre, rol = x.Rol, coordinacion = x.Coordinacion, correo = x.Correo ?? "",
                lider = lideres.GetValueOrDefault(x.Nombre),
                actividades = actividades.GetValueOrDefault(x.Nombre),
                cuenta = cuenta is null ? null : new
                {
                    login = cuenta.Login, activa = cuenta.Activa, debeCambiarClave = cuenta.DebeCambiarClave, administrador = cuenta.Administrador,
                    bloqueada = cuenta.BloqueadaHasta > DateTimeOffset.Now,
                },
                editable = PuedeAdministrar(u, admin, x, cuenta),
                propia = x.Nombre == u.Nombre,
            };
        }));
    }

    private static async Task<IResult> Crear(string espacio, PersonaEnviada n, ContextoControl db, AdministracionCuentas cuentas, ClaimsPrincipal p)
    {
        if (await Quien(db, p, espacio) is not ({ } u, _)) return Results.Forbid();
        var nombre = Texto(n.Nombre);
        if (nombre.Length is 0 or > 200) return Problema("Falta el nombre (como aparece en el check list)");
        if (await db.Usuarios.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nombre)) return Problema($"{nombre} ya está en el equipo");
        var (rol, coordinacion, error) = await RolYCoordinacion(db, u, espacio, n.Rol, n.Coordinacion);
        if (error is not null) return Problema(error);
        if (ProblemaCorreo(n.Correo) is { } malo) return Problema(malo);

        string? clave = null, aviso = null;
        var login = Texto(n.Login);
        if (login != "")
        {
            var (cuenta, resultado) = await cuentas.Crear(login, nombre, null, false, new Acceso(espacio, rol, coordinacion));
            if (cuenta is null) return Problema(resultado.Error!);
            (clave, aviso) = (resultado.Clave, resultado.Aviso);
        }
        else db.Usuarios.Add(new Usuario { EspacioId = espacio, Nombre = nombre, Rol = rol, Coordinacion = coordinacion });
        await db.SaveChangesAsync();
        var persona = await db.Usuarios.SingleAsync(x => x.EspacioId == espacio && x.Nombre == nombre);
        persona.Correo = Vacio(n.Correo);
        EndpointsEstructura.Registrar(db, espacio, u, $"Agregó a {nombre} ({Rol(rol)}{(coordinacion is null ? "" : $", {coordinacion}")})" + (login == "" ? " sin cuenta" : $" con la cuenta {login}"));
        await db.SaveChangesAsync();
        return Results.Ok(new { clave, aviso });
    }

    private static async Task<IResult> Editar(string espacio, int id, PersonaEnviada n, ContextoControl db, ClaimsPrincipal p)
    {
        if (await Quien(db, p, espacio) is not ({ } u, var admin)) return Results.Forbid();
        if (await db.Usuarios.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Id == id) is not { } persona) return Results.NotFound();
        var cuenta = persona.CuentaId is { } c ? await db.Cuentas.FindAsync(c) : null;
        var propia = persona.Nombre == u.Nombre;
        if (!propia && !PuedeAdministrar(u, admin, persona, cuenta)) return Results.Forbid();
        if (ProblemaCorreo(n.Correo) is { } malo) return Problema(malo);
        var cambios = new List<string>();
        if (Vacio(n.Correo) != persona.Correo) { persona.Correo = Vacio(n.Correo); cambios.Add("correo"); }

        var lidera = await db.Coordinaciones.Where(x => x.EspacioId == espacio && x.Lider == persona.Nombre).Select(x => x.Nombre).FirstOrDefaultAsync();
        var quiereRol = n.Rol ?? persona.Rol;
        var quiereCoordinacion = quiereRol == "direccion" ? null : Vacio(n.Coordinacion) ?? persona.Coordinacion;
        if (quiereRol != persona.Rol || quiereCoordinacion != persona.Coordinacion)
        {
            if (propia) return Problema("No puedes cambiarte tu propio rol ni tu coordinación");
            if (lidera is not null) return Problema($"{persona.Nombre} es líder de {lidera}: cámbiala en Coordinaciones");
            var (rol, coordinacion, error) = await RolYCoordinacion(db, u, espacio, quiereRol, quiereCoordinacion);
            if (error is not null) return Problema(error);
            cambios.Add($"{Rol(persona.Rol)}{(persona.Coordinacion is null ? "" : $" de {persona.Coordinacion}")} → {Rol(rol)}{(coordinacion is null ? "" : $" de {coordinacion}")}");
            (persona.Rol, persona.Coordinacion) = (rol, coordinacion);
        }
        var anterior = persona.Nombre;
        var nuevo = n.Nombre is null ? anterior : Texto(n.Nombre);
        if (nuevo != anterior)
        {
            if (propia) return Problema("Tu nombre lo cambia la dirección");
            if (nuevo.Length is 0 or > 200) return Problema("Falta el nombre");
            if (await db.Usuarios.AnyAsync(x => x.EspacioId == espacio && x.Nombre == nuevo) || await db.Responsables.AnyAsync(r => r.EspacioId == espacio && r.Nombre == nuevo))
                return Problema($"Ya hay alguien llamado {nuevo} en el espacio");
        }
        if (cambios.Count == 0 && nuevo == anterior) return Results.NoContent();
        EndpointsEstructura.Registrar(db, espacio, u, nuevo == anterior ? $"Cambió a {anterior}: {string.Join("; ", cambios)}"
            : $"Cambió el nombre de {anterior} a {nuevo}" + (cambios.Count > 0 ? $"; además: {string.Join("; ", cambios)}" : ""));
        await using var transaccion = await db.Database.BeginTransactionAsync();
        if (nuevo != anterior) await Renombrar(db, espacio, u, persona, cuenta, anterior, nuevo);
        await db.SaveChangesAsync();
        await transaccion.CommitAsync();
        return Results.NoContent();
    }

    /// <summary>
    /// El nombre es como se cruza la persona con todo (check list, marcas, ausencias, liderazgo), así que el nuevo se lleva a
    /// todas partes y su historia la sigue. Las actividades donde aparece quedan con el cambio en su ficha, y por eso
    /// importar-catalogo ya no les devuelve el nombre anterior. Los textos ya escritos (detalles del historial, correos enviados) no se tocan.
    /// </summary>
    private static async Task Renombrar(ContextoControl db, string espacio, Usuario u, Usuario persona, Cuenta? cuenta, string anterior, string nuevo)
    {
        var actividades = await db.Actividades.Include(a => a.Responsables)
            .Where(a => a.EspacioId == espacio && (a.Backup == anterior || a.Responsables.Any(r => r.Nombre == anterior))).ToListAsync();
        var ajustes = await db.Ajustes.Where(a => a.EspacioId == espacio && a.Backup == anterior).ToDictionaryAsync(a => a.ActividadCodigo);
        foreach (var codigo in ajustes.Keys.Except(actividades.Select(a => a.Codigo)))
            if (await db.Actividades.Include(a => a.Responsables).SingleOrDefaultAsync(a => a.EspacioId == espacio && a.Codigo == codigo) is { } extra) actividades.Add(extra);
        foreach (var act in actividades)
        {
            var detalle = new List<object>();
            var responsables = act.Responsables.OrderBy(r => r.Orden).Select(r => r.Nombre).ToList();
            if (responsables.Contains(anterior))
                detalle.Add(new { campo = "responsables", antes = responsables, despues = responsables.Select(r => r == anterior ? nuevo : r).ToList() });
            var backup = ajustes.GetValueOrDefault(act.Codigo)?.Backup ?? act.Backup;
            if (backup == anterior) detalle.Add(new { campo = "backup", antes = anterior, despues = nuevo });
            if (detalle.Count > 0)
                db.CambiosActividad.Add(new CambioActividad
                {
                    EspacioId = espacio, ActividadCodigo = act.Codigo, Fecha = DateTimeOffset.Now, Por = u.Nombre, Tipo = "editada",
                    Detalle = JsonSerializer.Serialize(detalle, ArchivoCatalogo.Formato),
                });
        }
        persona.Nombre = nuevo;
        if (cuenta is not null) cuenta.Nombre = nuevo;
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();

        await db.Responsables.Where(x => x.EspacioId == espacio && x.Nombre == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Nombre, nuevo));
        await db.Coordinaciones.Where(x => x.EspacioId == espacio && x.Lider == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Lider, nuevo));
        await db.Actividades.Where(x => x.EspacioId == espacio && x.Backup == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Backup, nuevo));
        await db.Ajustes.Where(x => x.EspacioId == espacio && x.Backup == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Backup, nuevo));
        await db.Cumplimientos.Where(x => x.EspacioId == espacio && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
        await db.Cumplimientos.Where(x => x.EspacioId == espacio && x.RevisadoPor == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.RevisadoPor, nuevo));
        await db.Devoluciones.Where(x => x.EspacioId == espacio && x.MarcadoPor == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.MarcadoPor, nuevo));
        await db.Devoluciones.Where(x => x.EspacioId == espacio && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
        await db.Ausencias.Where(x => x.EspacioId == espacio && x.Persona == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Persona, nuevo));
        await db.Ausencias.Where(x => x.EspacioId == espacio && x.Reemplazo == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Reemplazo, nuevo));
        await db.Ausencias.Where(x => x.EspacioId == espacio && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
        var ausencias = db.Ausencias.Where(x => x.EspacioId == espacio).Select(x => x.Id);
        await db.AvisosAusencia.Where(x => ausencias.Contains(x.AusenciaId) && x.A == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.A, nuevo));
        await db.AvisosAusencia.Where(x => ausencias.Contains(x.AusenciaId) && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
        await db.AvisosCorreo.Where(x => x.EspacioId == espacio && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
        await db.CambiosActividad.Where(x => x.EspacioId == espacio && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
        await db.CambiosAdministracion.Where(x => x.EspacioId == espacio && x.Por == anterior).ExecuteUpdateAsync(s => s.SetProperty(x => x.Por, nuevo));
    }

    private static async Task<IResult> CrearCuenta(string espacio, int id, CuentaEnviada c, ContextoControl db, AdministracionCuentas cuentas, ClaimsPrincipal p)
    {
        if (await Quien(db, p, espacio) is not ({ } u, var admin)) return Results.Forbid();
        if (await db.Usuarios.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Id == id) is not { } persona) return Results.NotFound();
        if (!PuedeAdministrar(u, admin, persona, null)) return Results.Forbid();
        if (persona.CuentaId is not null) return Problema($"{persona.Nombre} ya tiene cuenta");
        var (cuenta, resultado) = await cuentas.Crear(Texto(c.Login), persona.Nombre, null, false, new Acceso(espacio, persona.Rol, persona.Coordinacion));
        if (cuenta is null) return Problema(resultado.Error!);
        EndpointsEstructura.Registrar(db, espacio, u, $"Creó la cuenta {cuenta.Login} de {persona.Nombre}");
        await db.SaveChangesAsync();
        return Results.Ok(new { clave = resultado.Clave, aviso = resultado.Aviso });
    }

    private static async Task<IResult> Restablecer(string espacio, int id, ContextoControl db, ClaimsPrincipal p)
    {
        if (await CuentaAdministrable(db, p, espacio, id) is not ({ } u, { } persona, { } cuenta)) return Results.Forbid();
        var resultado = AdministracionCuentas.Restablecer(cuenta, null);
        EndpointsEstructura.Registrar(db, espacio, u, $"Restableció la clave de {persona.Nombre}");
        await db.SaveChangesAsync();
        return Results.Ok(new { clave = resultado.Clave });
    }

    private static async Task<IResult> CambiarActiva(string espacio, int id, ActivaEnviada a, ContextoControl db, ClaimsPrincipal p)
    {
        if (await CuentaAdministrable(db, p, espacio, id) is not ({ } u, { } persona, { } cuenta)) return Results.Forbid();
        if (cuenta.Activa == a.Activa) return Results.NoContent();
        AdministracionCuentas.CambiarEstado(cuenta, a.Activa);
        EndpointsEstructura.Registrar(db, espacio, u, $"{(a.Activa ? "Activó" : "Desactivó")} la cuenta de {persona.Nombre}");
        await db.SaveChangesAsync();
        return Results.NoContent();
    }

    /// <summary>Rol y coordinación pedidos, si quien administra puede darlos: la líder solo analistas de su coordinación.</summary>
    private static async Task<(string Rol, string? Coordinacion, string? Error)> RolYCoordinacion(ContextoControl db, Usuario u, string espacio, string? rol, string? coordinacion)
    {
        rol = Texto(rol);
        if (rol == "lider") return (rol, null, "La líder se asigna en Coordinaciones");
        if (rol is not ("analista" or "direccion")) return (rol, null, "Elige el rol");
        if (rol == "direccion") return u.Puede(Permisos.Usuarios) ? (rol, null, null) : (rol, null, "Solo la dirección agrega personas de la dirección");
        coordinacion = u.CoordinacionVigente ?? Vacio(coordinacion);
        if (coordinacion is null || !await db.Coordinaciones.AnyAsync(c => c.EspacioId == espacio && c.Nombre == coordinacion))
            return (rol, null, "Elige la coordinación");
        return (rol, coordinacion, null);
    }

    /// <summary>La dirección administra a todos menos a sí misma; la líder, a las analistas de su coordinación. Solo un administrador toca a otro.</summary>
    private static bool PuedeAdministrar(Usuario u, bool admin, Usuario persona, Cuenta? cuenta)
    {
        if (persona.Nombre == u.Nombre || (cuenta?.Administrador == true && !admin)) return false;
        if (u.Puede(Permisos.Usuarios)) return true;
        return persona.Rol == "analista" && persona.Coordinacion == u.CoordinacionVigente;
    }

    private static async Task<(Usuario U, Usuario Persona, Cuenta Cuenta)?> CuentaAdministrable(ContextoControl db, ClaimsPrincipal p, string espacio, int id)
    {
        if (await Quien(db, p, espacio) is not ({ } u, var admin)) return null;
        if (await db.Usuarios.SingleOrDefaultAsync(x => x.EspacioId == espacio && x.Id == id) is not { CuentaId: { } cuentaId } persona) return null;
        var cuenta = await db.Cuentas.FindAsync(cuentaId);
        return cuenta is not null && PuedeAdministrar(u, admin, persona, cuenta) ? (u, persona, cuenta) : null;
    }

    /// <summary>Quien administra el equipo (dirección o líder) y si su cuenta es de administrador.</summary>
    private static async Task<(Usuario, bool)?> Quien(ContextoControl db, ClaimsPrincipal p, string espacio)
    {
        if (await db.UsuarioEn(p, espacio) is not { } u || !u.Puede(Permisos.Configurar)) return null;
        var id = p.CuentaId();
        return (u, await db.Cuentas.AnyAsync(c => c.Id == id && c.Administrador));
    }

    internal static string? ProblemaCorreo(string? correo)
    {
        var c = Texto(correo);
        return c == "" || (c.Length <= 200 && c.Count(x => x == '@') == 1 && c.IndexOf('@') > 0 && c.LastIndexOf('.') > c.IndexOf('@') + 1 && !c.Any(char.IsWhiteSpace))
            ? null : "El correo no es válido";
    }

    private static string Rol(string rol) => rol switch { "direccion" => "dirección", "lider" => "líder", _ => "analista" };
    private static string Texto(string? texto) => (texto ?? "").Trim();
    private static string? Vacio(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
    private static IResult Problema(string detalle) => Results.Problem(detail: detalle, statusCode: StatusCodes.Status400BadRequest);
}
