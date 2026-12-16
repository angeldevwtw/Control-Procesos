namespace ControlProcesos.Datos;

/// <summary>
/// Con lo que una persona entra a la aplicación. Es una sola para todos los espacios:
/// en cada espacio al que tiene acceso hay un <see cref="Usuario"/> con su rol.
/// </summary>
public class Cuenta
{
    public int Id { get; set; }
    public required string Login { get; set; }
    public required string Nombre { get; set; }
    public required string ClaveHash { get; set; }
    /// <summary>La clave temporal que se entrega al crear la cuenta o al restablecerla se cambia al entrar.</summary>
    public bool DebeCambiarClave { get; set; } = true;
    public bool Activa { get; set; } = true;
    /// <summary>Administra las cuentas de todos los espacios desde la pantalla (Cuentas).</summary>
    public bool Administrador { get; set; }
    public int IntentosFallidos { get; set; }
    public DateTimeOffset? BloqueadaHasta { get; set; }
    /// <summary>Cambia con la clave o al desactivar la cuenta: las sesiones abiertas con el sello anterior dejan de valer.</summary>
    public string Sello { get; set; } = Guid.NewGuid().ToString("N");
}
