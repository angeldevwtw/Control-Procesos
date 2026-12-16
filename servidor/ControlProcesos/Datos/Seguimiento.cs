using System.ComponentModel.DataAnnotations.Schema;

namespace ControlProcesos.Datos;

/// <summary>Lo que el líder cambia de una actividad; vacío vuelve a lo del check list.</summary>
public class AjusteActividad
{
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public string? Backup { get; set; }
    public string? Criticidad { get; set; }
    public string? Filial { get; set; }
    public int? MesAnual { get; set; }
    public int? EscalamientoLider { get; set; }
    public int? EscalamientoDireccion { get; set; }
}

/// <summary>
/// Una persona dentro de un espacio, con el nombre como sale en el check list. Si tiene cuenta, entra con ese rol;
/// si no, igual guarda su correo y su avatar.
/// </summary>
public class Usuario
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public int? CuentaId { get; set; }
    public required string Nombre { get; set; }
    public required string Rol { get; set; }
    public string? Coordinacion { get; set; }
    public string? Correo { get; set; }
    public string? Avatar { get; set; }

    /// <summary>Coordinación de la líder ausente a la que reemplaza hoy (no se guarda: sale de las ausencias). Mientras tanto trabaja como líder.</summary>
    [NotMapped] public string? Reemplaza { get; set; }
    [NotMapped] public string RolVigente => Reemplaza is null ? Rol : "lider";
    [NotMapped] public string? CoordinacionVigente => Reemplaza ?? Coordinacion;
}

/// <summary>
/// Una ejecución marcada: la ejecución es la actividad más el día en que vence. Doble check: la marca de quien hace la
/// actividad queda PorRevisar hasta que la líder la aprueba, y cuenta como cumplida en RevisadoEn (las de antes, en Fecha).
/// </summary>
public class Cumplimiento
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public DateOnly Vence { get; set; }
    public DateTimeOffset Fecha { get; set; }
    public required string Por { get; set; }
    public string Nota { get; set; } = "";
    public string? RutaEvidencia { get; set; }
    public bool PorRevisar { get; set; }
    public DateTimeOffset? RevisadoEn { get; set; }
    public string? RevisadoPor { get; set; }
    public string NotaRevision { get; set; } = "";
}

/// <summary>Marca que la líder devolvió: la ejecución vuelve a quien la hace y aquí queda la marca con el motivo.</summary>
public class Devolucion
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public DateOnly Vence { get; set; }
    public DateTimeOffset MarcadoEn { get; set; }
    public required string MarcadoPor { get; set; }
    public string NotaMarca { get; set; } = "";
    public DateTimeOffset Fecha { get; set; }
    public required string Por { get; set; }
    public required string Motivo { get; set; }
}

/// <summary>Quién creó, editó, dio de baja o reactivó una actividad desde la aplicación; Detalle es JSON [{campo, antes, despues}].</summary>
public class CambioActividad
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public DateTimeOffset Fecha { get; set; }
    public required string Por { get; set; }
    public required string Tipo { get; set; }
    public string Detalle { get; set; } = "[]";
}

/// <summary>Lo que se administra desde la pantalla (coordinaciones, filiales, personas y cuentas): quién, cuándo y qué hizo.</summary>
public class CambioAdministracion
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public DateTimeOffset Fecha { get; set; }
    public required string Por { get; set; }
    public required string Detalle { get; set; }
}

public class Ausencia
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public required string Persona { get; set; }
    public required string Tipo { get; set; }
    public DateOnly Desde { get; set; }
    public DateOnly Hasta { get; set; }
    public required string Por { get; set; }
    /// <summary>Si la ausente es una líder: quién hace de líder mientras tanto (siempre hay una).</summary>
    public string? Reemplazo { get; set; }

    public List<AvisoAusencia> Avisos { get; set; } = [];
}

/// <summary>Correo a quien recibe las tareas de una persona ausente.</summary>
public class AvisoAusencia
{
    public int Id { get; set; }
    public int AusenciaId { get; set; }
    public required string A { get; set; }
    public DateTimeOffset Fecha { get; set; }
    public required string Por { get; set; }
}

/// <summary>Aviso por correo que se preparó sobre una ejecución; queda en su trazabilidad.</summary>
public class AvisoCorreo
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public DateOnly Vence { get; set; }
    public DateTimeOffset Fecha { get; set; }
    public required string Por { get; set; }
    public required string Tipo { get; set; }
    public string Para { get; set; } = "";
}

/// <summary>Historial del envío automático: las mismas columnas que automatizacion/registros/envios.csv.</summary>
public class EnvioAlerta
{
    public int Id { get; set; }
    public required string EspacioId { get; set; }
    public DateTimeOffset FechaHora { get; set; }
    public required string Modo { get; set; }
    public required string Destinatario { get; set; }
    public required string Rol { get; set; }
    public required string Para { get; set; }
    public int Alertas { get; set; }
    public required string Asunto { get; set; }
    public required string Resultado { get; set; }
    public string Detalle { get; set; } = "";
}
