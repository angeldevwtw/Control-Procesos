using ControlProcesos.Datos;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Cuentas;

/// <summary>
/// Comandos de consola sobre cuentas. Sirven para crear el primer administrador; después todo se hace en la pantalla Cuentas.
/// La clave temporal se muestra una sola vez para entregársela a la persona, que la cambia al entrar.
/// </summary>
public class ComandosCuentas(ContextoControl db, AdministracionCuentas cuentas)
{
    public const string Uso = """
        crear-cuenta <login> "<Nombre como en el check list>" <direccion|lider|analista> [--espacio <id>] [--coordinacion <nombre>] [--admin si]
        dar-acceso <login> <direccion|lider|analista> [--espacio <id>] [--coordinacion <nombre>]
        hacer-admin <login>
        restablecer-clave <login>
        desactivar-cuenta <login>
        """;

    public static bool EsComando(string? arg) => arg is "crear-cuenta" or "dar-acceso" or "hacer-admin" or "restablecer-clave" or "desactivar-cuenta";

    public async Task<int> Ejecutar(string[] args)
    {
        var (posicionales, opciones) = Separar(args[1..]);
        return args[0] switch
        {
            "crear-cuenta" when posicionales.Count == 3 => await Crear(posicionales[0], posicionales[1], posicionales[2], opciones),
            "dar-acceso" when posicionales.Count == 2 => await SobreCuenta(posicionales[0], async c => await cuentas.DarAcceso(c, await AccesoDe(posicionales[1], opciones))),
            "hacer-admin" when posicionales.Count == 1 => await SobreCuenta(posicionales[0], c => { c.Administrador = true; return Task.FromResult(new Resultado()); }),
            "restablecer-clave" when posicionales.Count == 1 => await SobreCuenta(posicionales[0], c => Task.FromResult(AdministracionCuentas.Restablecer(c, null))),
            "desactivar-cuenta" when posicionales.Count == 1 => await SobreCuenta(posicionales[0], c => { AdministracionCuentas.CambiarEstado(c, false); return Task.FromResult(new Resultado()); }),
            _ => Error($"Uso:\n{Uso}"),
        };
    }

    private async Task<int> Crear(string login, string nombre, string rol, Dictionary<string, string> opciones)
    {
        var (_, resultado) = await cuentas.Crear(login, nombre, null, opciones.GetValueOrDefault("admin") == "si", await AccesoDe(rol, opciones));
        return Informar(resultado, $"Cuenta {login} creada");
    }

    private async Task<int> SobreCuenta(string login, Func<Cuenta, Task<Resultado>> operacion)
    {
        var cuenta = await db.Cuentas.SingleOrDefaultAsync(c => c.Login == login);
        if (cuenta is null) return Error($"No existe la cuenta {login}");
        var resultado = await operacion(cuenta);
        if (resultado.Error is null) await db.SaveChangesAsync();
        return Informar(resultado, $"Listo: {login}");
    }

    /// <summary>Sin --espacio, el único que haya.</summary>
    private async Task<Acceso> AccesoDe(string rol, Dictionary<string, string> opciones)
    {
        var espacio = opciones.GetValueOrDefault("espacio");
        if (espacio is null)
        {
            var espacios = await db.Espacios.OrderBy(e => e.Id).Select(e => e.Id).Take(2).ToListAsync();
            espacio = espacios.Count == 1 ? espacios[0] : "";
        }
        return new Acceso(espacio, rol, opciones.GetValueOrDefault("coordinacion"));
    }

    private static int Informar(Resultado resultado, string exito)
    {
        if (resultado.Error is not null) return Error(resultado.Error);
        Console.WriteLine(exito);
        if (resultado.Aviso is not null) Console.WriteLine($"Ojo: {resultado.Aviso}");
        if (resultado.Clave is not null) Console.WriteLine($"Clave temporal (se pide cambiarla al entrar): {resultado.Clave}");
        return 0;
    }

    /// <summary>"--espacio X" va a las opciones; lo demás, en orden, a los posicionales.</summary>
    private static (List<string> Posicionales, Dictionary<string, string> Opciones) Separar(string[] args)
    {
        var posicionales = new List<string>();
        var opciones = new Dictionary<string, string>();
        for (var i = 0; i < args.Length; i++)
            if (args[i].StartsWith("--") && i + 1 < args.Length) opciones[args[i][2..]] = args[++i];
            else posicionales.Add(args[i]);
        return (posicionales, opciones);
    }

    private static int Error(string mensaje)
    {
        Console.Error.WriteLine(mensaje);
        return 1;
    }
}
