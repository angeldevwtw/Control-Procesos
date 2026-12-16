using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace ControlProcesos.Datos;

public class ContextoControl(DbContextOptions<ContextoControl> opciones) : DbContext(opciones), IDataProtectionKeyContext
{
    // la base es transversal a las automatizaciones: cada módulo de la aplicación central va en su propio esquema
    public const string Esquema = "procesos";
    // Automatizaciones_Banco en el servidor, Automatizaciones en LocalDB
    public const string PrefijoBase = "Automatizaciones";

    public DbSet<Espacio> Espacios => Set<Espacio>();
    public DbSet<Coordinacion> Coordinaciones => Set<Coordinacion>();
    public DbSet<Filial> Filiales => Set<Filial>();
    public DbSet<Actividad> Actividades => Set<Actividad>();
    public DbSet<Responsable> Responsables => Set<Responsable>();
    public DbSet<Bandera> Banderas => Set<Bandera>();
    public DbSet<BanderaActividad> BanderasActividad => Set<BanderaActividad>();
    public DbSet<ObjetivoProceso> ObjetivosProceso => Set<ObjetivoProceso>();
    public DbSet<AjusteActividad> Ajustes => Set<AjusteActividad>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Cumplimiento> Cumplimientos => Set<Cumplimiento>();
    public DbSet<Devolucion> Devoluciones => Set<Devolucion>();
    public DbSet<CambioActividad> CambiosActividad => Set<CambioActividad>();
    public DbSet<CambioAdministracion> CambiosAdministracion => Set<CambioAdministracion>();
    public DbSet<Ausencia> Ausencias => Set<Ausencia>();
    public DbSet<AvisoAusencia> AvisosAusencia => Set<AvisoAusencia>();
    public DbSet<AvisoCorreo> AvisosCorreo => Set<AvisoCorreo>();
    public DbSet<EnvioAlerta> EnviosAlerta => Set<EnvioAlerta>();
    public DbSet<Cuenta> Cuentas => Set<Cuenta>();
    // llaves con que se firman las cookies de sesión: en la base para que sobrevivan al reciclaje del grupo de aplicaciones
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void ConfigureConventions(ModelConfigurationBuilder convenciones)
    {
        convenciones.Properties<string>().HaveMaxLength(200);
    }

    protected override void OnModelCreating(ModelBuilder modelo)
    {
        modelo.HasDefaultSchema(Esquema);
        ConfigurarCatalogo(modelo);
        ConfigurarSeguimiento(modelo);
        AcortarLlaves(modelo);
    }

    /// <summary>SQL Server no deja llaves de más de 900 bytes: el espacio y el código de la actividad van cortos y con el mismo largo en todas las tablas.</summary>
    private static void AcortarLlaves(ModelBuilder modelo)
    {
        foreach (var entidad in modelo.Model.GetEntityTypes())
            foreach (var propiedad in entidad.GetProperties())
            {
                var esEspacio = propiedad.Name == "EspacioId" || (entidad.ClrType == typeof(Espacio) && propiedad.Name == nameof(Espacio.Id));
                var esActividad = propiedad.Name == "ActividadCodigo" || (entidad.ClrType == typeof(Actividad) && propiedad.Name == nameof(Actividad.Codigo));
                if (esEspacio) propiedad.SetMaxLength(100);
                if (esActividad) propiedad.SetMaxLength(20);
            }
    }

    private static void ConfigurarCatalogo(ModelBuilder modelo)
    {
        modelo.Entity<Espacio>(e =>
        {
            e.Property(x => x.Meta).HasPrecision(4, 3);
            e.HasMany(x => x.Coordinaciones).WithOne().HasForeignKey(x => x.EspacioId);
            e.HasMany(x => x.Filiales).WithOne().HasForeignKey(x => x.EspacioId);
            e.HasMany(x => x.Actividades).WithOne().HasForeignKey(x => x.EspacioId).OnDelete(DeleteBehavior.Restrict);
        });
        modelo.Entity<Coordinacion>().HasKey(x => new { x.EspacioId, x.Nombre });
        modelo.Entity<Filial>().HasKey(x => new { x.EspacioId, x.Nombre });
        modelo.Entity<Actividad>(e =>
        {
            e.HasKey(x => new { x.EspacioId, x.Codigo });
            e.Property(x => x.Nombre).HasMaxLength(500);
            e.Property(x => x.Periodicidad).HasMaxLength(500);
            foreach (var largo in new[] { nameof(Actividad.Regla), nameof(Actividad.ComentarioFecha), nameof(Actividad.Insumo),
                         nameof(Actividad.Entregable), nameof(Actividad.Observaciones), nameof(Actividad.Riesgos),
                         nameof(Actividad.Obligacion), nameof(Actividad.Factores) })
                e.Property(largo).HasMaxLength(4000);
            e.Property(x => x.ReglasAnteriores).HasMaxLength(4000).HasDefaultValue("[]");
            e.HasMany(x => x.Responsables).WithOne().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo });
            e.HasMany(x => x.Banderas).WithOne().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo });
        });
        modelo.Entity<Responsable>().HasKey(x => new { x.EspacioId, x.ActividadCodigo, x.Nombre });
        modelo.Entity<BanderaActividad>().HasKey(x => new { x.EspacioId, x.ActividadCodigo, x.Bandera });
        modelo.Entity<Bandera>(e =>
        {
            e.HasKey(x => new { x.EspacioId, x.Nombre });
            e.Property(x => x.Nombre).HasMaxLength(60);
            e.Property(x => x.Descripcion).HasMaxLength(500);
            e.Property(x => x.Color).HasMaxLength(20);
            e.HasOne<Espacio>().WithMany().HasForeignKey(x => x.EspacioId);
        });
        modelo.Entity<ObjetivoProceso>(e =>
        {
            e.HasKey(x => new { x.EspacioId, x.Ramo, x.Proceso });
            e.Property(x => x.Objetivo).HasMaxLength(2000);
            e.HasOne<Espacio>().WithMany().HasForeignKey(x => x.EspacioId);
        });
    }

    private static void ConfigurarSeguimiento(ModelBuilder modelo)
    {
        modelo.Entity<AjusteActividad>(e =>
        {
            e.HasKey(x => new { x.EspacioId, x.ActividadCodigo });
            e.HasOne<Actividad>().WithMany().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo }).OnDelete(DeleteBehavior.Restrict);
        });
        modelo.Entity<Usuario>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.Nombre }).IsUnique();
            e.HasIndex(x => new { x.EspacioId, x.CuentaId }).IsUnique();
            e.HasOne<Cuenta>().WithMany().HasForeignKey(x => x.CuentaId).OnDelete(DeleteBehavior.Restrict);
        });
        modelo.Entity<Cuenta>(e =>
        {
            e.HasIndex(x => x.Login).IsUnique();
            e.Property(x => x.Login).HasMaxLength(100);
            e.Property(x => x.Sello).HasMaxLength(32);
        });
        modelo.Entity<DataProtectionKey>(e =>
        {
            e.Property(x => x.FriendlyName).HasMaxLength(200);
            e.Property(x => x.Xml).HasMaxLength(-1);
        });
        modelo.Entity<Cumplimiento>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.ActividadCodigo, x.Vence }).IsUnique();
            e.HasOne<Actividad>().WithMany().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo }).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.Nota).HasMaxLength(2000);
            e.Property(x => x.RutaEvidencia).HasMaxLength(1000);
            e.Property(x => x.NotaRevision).HasMaxLength(2000);
        });
        modelo.Entity<Devolucion>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.ActividadCodigo, x.Vence });
            e.HasOne<Actividad>().WithMany().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo }).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.NotaMarca).HasMaxLength(2000);
            e.Property(x => x.Motivo).HasMaxLength(2000);
        });
        modelo.Entity<CambioActividad>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.ActividadCodigo });
            e.HasOne<Actividad>().WithMany().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo }).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.Tipo).HasMaxLength(20);
            e.Property(x => x.Detalle).HasColumnType("nvarchar(max)");
        });
        modelo.Entity<CambioAdministracion>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.Fecha });
            e.Property(x => x.Detalle).HasMaxLength(1000);
        });
        modelo.Entity<Ausencia>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.Persona, x.Desde });
            e.HasMany(x => x.Avisos).WithOne().HasForeignKey(x => x.AusenciaId);
        });
        modelo.Entity<AvisoCorreo>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.ActividadCodigo, x.Vence });
            e.HasOne<Actividad>().WithMany().HasForeignKey(x => new { x.EspacioId, x.ActividadCodigo }).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.Para).HasMaxLength(1000);
        });
        modelo.Entity<EnvioAlerta>(e =>
        {
            e.HasIndex(x => new { x.EspacioId, x.FechaHora });
            e.Property(x => x.Para).HasMaxLength(1000);
            e.Property(x => x.Asunto).HasMaxLength(500);
            e.Property(x => x.Detalle).HasMaxLength(2000);
        });
        // lo que se registra nunca se borra en cascada al cambiar el catálogo: hay que quitarlo a propósito
        foreach (var tipo in new[] { typeof(Usuario), typeof(Ausencia), typeof(EnvioAlerta) })
            modelo.Entity(tipo).HasOne(typeof(Espacio)).WithMany().HasForeignKey(nameof(Usuario.EspacioId)).OnDelete(DeleteBehavior.Restrict);
    }
}
