using ControlProcesos.Datos;
using ControlProcesos.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Cuentas;

public record Acceso(string Espacio, string Rol, string? Coordinacion);

/// <summary>Una operación sobre cuentas: el error para mostrar, o el aviso y la clave temporal si salió bien.</summary>
public record Resultado(string? Error = null, string? Aviso = null, string? Clave = null)
{
    public static Resultado Falla(string error) => new(Error: error);
}

/// <summary>
/// Crear cuentas, darles o quitarles acceso a un espacio y restablecer su clave. Lo usan la pantalla de administración
/// y los comandos de consola. Crear guarda (necesita el id de la cuenta); las demás dejan los cambios para que quien llama guarde.
/// </summary>
public class AdministracionCuentas(ContextoControl db)
{
    public async Task<(Cuenta? Cuenta, Resultado Resultado)> Crear(string login, string nombre, string? clave, bool administrador, Acceso acceso)
    {
        login = login.Trim();
        nombre = nombre.Trim();
        if (login.Length is < 3 or > 100 || login.Any(char.IsWhiteSpace)) return (null, Resultado.Falla("El usuario debe tener entre 3 y 100 caracteres, sin espacios"));
        if (nombre.Length is 0 or > 200) return (null, Resultado.Falla("Falta el nombre"));
        if (await db.Cuentas.AnyAsync(c => c.Login == login)) return (null, Resultado.Falla($"Ya existe la cuenta {login}"));
        if (ProblemaConClave(clave, login) is { } problema) return (null, Resultado.Falla(problema));

        clave = string.IsNullOrEmpty(clave) ? Claves.Temporal() : clave;
        await using var transaccion = await db.Database.BeginTransactionAsync();
        var cuenta = new Cuenta { Login = login, Nombre = nombre, ClaveHash = Claves.Cifrar(clave), Administrador = administrador };
        db.Cuentas.Add(cuenta);
        await db.SaveChangesAsync();
        var resultado = await DarAcceso(cuenta, acceso);
        if (resultado.Error is not null)
        {
            // sin acceso no queda cuenta: la transacción se deshace al salir
            db.ChangeTracker.Clear();
            return (null, resultado);
        }
        await db.SaveChangesAsync();
        await transaccion.CommitAsync();
        return (cuenta, resultado with { Clave = clave });
    }

    /// <summary>Lo une con la persona del espacio que tenga su nombre (para no perder su correo y avatar) o la crea.</summary>
    public async Task<Resultado> DarAcceso(Cuenta cuenta, Acceso acceso)
    {
        if (!Permisos.PorRol.ContainsKey(acceso.Rol)) return Resultado.Falla($"Rol desconocido: {acceso.Rol}");
        if (!await db.Espacios.AnyAsync(e => e.Id == acceso.Espacio)) return Resultado.Falla($"No existe el espacio {acceso.Espacio}");

        var coordinacion = acceso.Rol == "direccion" ? null
            : string.IsNullOrWhiteSpace(acceso.Coordinacion) ? await CoordinacionDe(acceso.Espacio, cuenta.Nombre) : acceso.Coordinacion;
        if (acceso.Rol != "direccion" && coordinacion is null) return Resultado.Falla($"No encontré la coordinación de {cuenta.Nombre}: elígela");
        string? aviso = null;
        if (acceso.Rol == "analista" && !await db.Responsables.AnyAsync(r => r.EspacioId == acceso.Espacio && r.Nombre == cuenta.Nombre))
            aviso = $"{cuenta.Nombre} no es responsable de ninguna actividad: el nombre debe ser igual al del check list para que vea las suyas";

        var usuario = await db.Usuarios.SingleOrDefaultAsync(u => u.EspacioId == acceso.Espacio && u.Nombre == cuenta.Nombre);
        if (usuario?.CuentaId is { } otra && otra != cuenta.Id) return Resultado.Falla($"{cuenta.Nombre} ya tiene otra cuenta en ese espacio");
        if (usuario is null) db.Usuarios.Add(usuario = new Usuario { EspacioId = acceso.Espacio, Nombre = cuenta.Nombre, Rol = acceso.Rol });
        (usuario.Rol, usuario.Coordinacion, usuario.CuentaId) = (acceso.Rol, coordinacion, cuenta.Id);
        return new Resultado(Aviso: aviso);
    }

    /// <summary>La persona queda en el espacio con su correo y avatar, pero ya no entra a él.</summary>
    public async Task<Resultado> QuitarAcceso(Cuenta cuenta, string espacio)
    {
        var usuario = await db.Usuarios.SingleOrDefaultAsync(u => u.EspacioId == espacio && u.CuentaId == cuenta.Id);
        if (usuario is null) return Resultado.Falla("Esa cuenta no tiene acceso a ese espacio");
        usuario.CuentaId = null;
        return new Resultado();
    }

    /// <summary>Clave temporal nueva (la que se escriba o una generada); también desbloquea y cierra sus sesiones.</summary>
    public static Resultado Restablecer(Cuenta cuenta, string? clave)
    {
        if (ProblemaConClave(clave, cuenta.Login) is { } problema) return Resultado.Falla(problema);
        clave = string.IsNullOrEmpty(clave) ? Claves.Temporal() : clave;
        cuenta.ClaveHash = Claves.Cifrar(clave);
        cuenta.DebeCambiarClave = true;
        cuenta.IntentosFallidos = 0;
        cuenta.BloqueadaHasta = null;
        cuenta.Sello = Guid.NewGuid().ToString("N");
        return new Resultado(Clave: clave);
    }

    public static void CambiarEstado(Cuenta cuenta, bool activa)
    {
        cuenta.Activa = activa;
        if (!activa) cuenta.Sello = Guid.NewGuid().ToString("N");
    }

    private static string? ProblemaConClave(string? clave, string login) =>
        string.IsNullOrEmpty(clave) ? null : Claves.ProblemaConNueva(clave, login);

    private async Task<string?> CoordinacionDe(string espacio, string nombre) =>
        await db.Coordinaciones.Where(c => c.EspacioId == espacio && c.Lider == nombre).Select(c => c.Nombre).FirstOrDefaultAsync()
        ?? await db.Actividades.Where(a => a.EspacioId == espacio && a.Responsables.Any(r => r.Nombre == nombre))
            .Select(a => a.Coordinacion).FirstOrDefaultAsync();
}
