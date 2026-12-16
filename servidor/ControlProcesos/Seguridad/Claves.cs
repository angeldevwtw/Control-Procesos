using System.Security.Cryptography;

namespace ControlProcesos.Seguridad;

/// <summary>Las claves se guardan con PBKDF2 (SHA-256) y sal propia; nunca en texto plano.</summary>
public static class Claves
{
    private const int Iteraciones = 600_000;
    private const int LargoSal = 16;
    private const int LargoHash = 32;
    public const int LargoMinimo = 10;

    public static string Cifrar(string clave)
    {
        var sal = RandomNumberGenerator.GetBytes(LargoSal);
        var hash = Rfc2898DeriveBytes.Pbkdf2(clave, sal, Iteraciones, HashAlgorithmName.SHA256, LargoHash);
        return $"v1.{Iteraciones}.{Convert.ToBase64String(sal)}.{Convert.ToBase64String(hash)}";
    }

    public static bool Coincide(string clave, string guardada)
    {
        var partes = guardada.Split('.');
        if (partes.Length != 4 || partes[0] != "v1") return false;
        var esperado = Convert.FromBase64String(partes[3]);
        var hash = Rfc2898DeriveBytes.Pbkdf2(clave, Convert.FromBase64String(partes[2]), int.Parse(partes[1]), HashAlgorithmName.SHA256, esperado.Length);
        return CryptographicOperations.FixedTimeEquals(hash, esperado);
    }

    /// <summary>Clave temporal para entregarle a la persona; la cambia al entrar por primera vez.</summary>
    public static string Temporal() =>
        RandomNumberGenerator.GetString("abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", 12);

    public static string? ProblemaConNueva(string nueva, string login) =>
        nueva.Length < LargoMinimo ? $"La clave debe tener al menos {LargoMinimo} caracteres"
        : nueva.Contains(login, StringComparison.OrdinalIgnoreCase) ? "La clave no puede contener el usuario"
        : null;
}
