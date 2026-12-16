namespace ControlProcesos.Datos;

/// <summary>País › Grupo empresarial › Empresa › Proyecto: todo lo demás cuelga de un espacio y no se cruza con otros.</summary>
public class Espacio
{
    public required string Id { get; set; }
    public required string Pais { get; set; }
    public required string Grupo { get; set; }
    public required string Empresa { get; set; }
    public required string Proyecto { get; set; }
    public decimal Meta { get; set; } = 0.95m;
    public int EscalamientoLider { get; set; } = 1;
    public int EscalamientoDireccion { get; set; } = 3;
    /// <summary>Desde cuándo se exige: lo que venció antes de empezar a usar la herramienta no cuenta como vencido.</summary>
    public DateOnly? InicioSeguimiento { get; set; }

    public List<Coordinacion> Coordinaciones { get; set; } = [];
    public List<Filial> Filiales { get; set; } = [];
    public List<Actividad> Actividades { get; set; } = [];
}

public class Coordinacion
{
    public required string EspacioId { get; set; }
    public required string Nombre { get; set; }
    public required string Lider { get; set; }
}

public class Filial
{
    public required string EspacioId { get; set; }
    public required string Nombre { get; set; }
    public int Orden { get; set; }
}

/// <summary>Una actividad del check list. La regla de fechas se guarda como JSON porque su forma cambia con la periodicidad.</summary>
public class Actividad
{
    public required string EspacioId { get; set; }
    public required string Codigo { get; set; }
    public required string Ramo { get; set; }
    public required string Proceso { get; set; }
    public required string Nombre { get; set; }
    public required string Periodicidad { get; set; }
    public required string Regla { get; set; }
    public bool FechaPorConfirmar { get; set; }
    public string ComentarioFecha { get; set; } = "";
    public string Insumo { get; set; } = "";
    public string Entregable { get; set; } = "";
    public string Backup { get; set; } = "";
    public required string Coordinacion { get; set; }
    public string Filial { get; set; } = "";
    public string Aseguradora { get; set; } = "";
    public string Observaciones { get; set; } = "";
    public string Riesgos { get; set; } = "";
    public string Obligacion { get; set; } = "";
    public string Factores { get; set; } = "";
    /// <summary>Las creadas en la aplicación se exigen desde aquí; las del check list, desde el inicio del seguimiento.</summary>
    public DateOnly? VigenteDesde { get; set; }
    /// <summary>Dada de baja: lo que vence desde ese día ya no se exige. Su historia se conserva.</summary>
    public DateOnly? Baja { get; set; }
    /// <summary>Las reglas de fechas que tuvo antes, en JSON [{hasta, regla}]: cada una rige para lo que vence antes de su hasta.</summary>
    public string ReglasAnteriores { get; set; } = "[]";

    public List<Responsable> Responsables { get; set; } = [];
    public List<BanderaActividad> Banderas { get; set; } = [];
}

/// <summary>Marca que la dirección define en el espacio (regulatoria, SOX, nómina…) y se pone a las actividades para filtrarlas.</summary>
public class Bandera
{
    public required string EspacioId { get; set; }
    public required string Nombre { get; set; }
    public string Descripcion { get; set; } = "";
    /// <summary>Color de la etiqueta en pantalla: info, morado, alerta, mal o bien.</summary>
    public string Color { get; set; } = "info";
    public int Orden { get; set; }
}

public class BanderaActividad
{
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public required string Bandera { get; set; }
}

/// <summary>Para qué existe un proceso (Ramo › Proceso): lo escribe su líder o la dirección y sale en la ficha de cada actividad.</summary>
public class ObjetivoProceso
{
    public required string EspacioId { get; set; }
    public required string Ramo { get; set; }
    public required string Proceso { get; set; }
    public required string Objetivo { get; set; }
    public required string Por { get; set; }
    public DateTimeOffset Fecha { get; set; }
}

public class Responsable
{
    public required string EspacioId { get; set; }
    public required string ActividadCodigo { get; set; }
    public required string Nombre { get; set; }
    public int Orden { get; set; }
}
