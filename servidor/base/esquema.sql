IF DB_NAME() NOT LIKE N'Automatizaciones%'
BEGIN
    RAISERROR(N'Base equivocada: elige Automatizaciones_Banco arriba en SSMS. No se ejecuto nada.', 16, 1);
    SET NOEXEC ON;
END;
GO
-- el indice filtrado de Usuarios las exige; SSMS ya las trae activas, sqlcmd no
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO
IF OBJECT_ID(N'[procesos].[__EFMigrationsHistory]') IS NULL
BEGIN
    IF SCHEMA_ID(N'procesos') IS NULL EXEC(N'CREATE SCHEMA [procesos];');
    CREATE TABLE [procesos].[__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    IF SCHEMA_ID(N'procesos') IS NULL EXEC(N'CREATE SCHEMA [procesos];');
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Espacios] (
        [Id] nvarchar(100) NOT NULL,
        [Pais] nvarchar(200) NOT NULL,
        [Grupo] nvarchar(200) NOT NULL,
        [Empresa] nvarchar(200) NOT NULL,
        [Proyecto] nvarchar(200) NOT NULL,
        [Meta] decimal(4,3) NOT NULL,
        [EscalamientoLider] int NOT NULL,
        [EscalamientoDireccion] int NOT NULL,
        CONSTRAINT [PK_Espacios] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Actividades] (
        [EspacioId] nvarchar(100) NOT NULL,
        [Codigo] nvarchar(20) NOT NULL,
        [Ramo] nvarchar(200) NOT NULL,
        [Proceso] nvarchar(200) NOT NULL,
        [Nombre] nvarchar(500) NOT NULL,
        [Periodicidad] nvarchar(500) NOT NULL,
        [Regla] nvarchar(4000) NOT NULL,
        [FechaPorConfirmar] bit NOT NULL,
        [ComentarioFecha] nvarchar(4000) NOT NULL,
        [Insumo] nvarchar(4000) NOT NULL,
        [Entregable] nvarchar(4000) NOT NULL,
        [Backup] nvarchar(200) NOT NULL,
        [Coordinacion] nvarchar(200) NOT NULL,
        [Filial] nvarchar(200) NOT NULL,
        [Aseguradora] nvarchar(200) NOT NULL,
        [Observaciones] nvarchar(4000) NOT NULL,
        [Riesgos] nvarchar(4000) NOT NULL,
        [Obligacion] nvarchar(4000) NOT NULL,
        [Factores] nvarchar(4000) NOT NULL,
        CONSTRAINT [PK_Actividades] PRIMARY KEY ([EspacioId], [Codigo]),
        CONSTRAINT [FK_Actividades_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Ausencias] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [Persona] nvarchar(200) NOT NULL,
        [Tipo] nvarchar(200) NOT NULL,
        [Desde] date NOT NULL,
        [Hasta] date NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        CONSTRAINT [PK_Ausencias] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Ausencias_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Coordinaciones] (
        [EspacioId] nvarchar(100) NOT NULL,
        [Nombre] nvarchar(200) NOT NULL,
        [Lider] nvarchar(200) NOT NULL,
        CONSTRAINT [PK_Coordinaciones] PRIMARY KEY ([EspacioId], [Nombre]),
        CONSTRAINT [FK_Coordinaciones_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[EnviosAlerta] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [FechaHora] datetimeoffset NOT NULL,
        [Modo] nvarchar(200) NOT NULL,
        [Destinatario] nvarchar(200) NOT NULL,
        [Rol] nvarchar(200) NOT NULL,
        [Para] nvarchar(1000) NOT NULL,
        [Alertas] int NOT NULL,
        [Asunto] nvarchar(500) NOT NULL,
        [Resultado] nvarchar(200) NOT NULL,
        [Detalle] nvarchar(2000) NOT NULL,
        CONSTRAINT [PK_EnviosAlerta] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_EnviosAlerta_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Filiales] (
        [EspacioId] nvarchar(100) NOT NULL,
        [Nombre] nvarchar(200) NOT NULL,
        [Orden] int NOT NULL,
        CONSTRAINT [PK_Filiales] PRIMARY KEY ([EspacioId], [Nombre]),
        CONSTRAINT [FK_Filiales_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Usuarios] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [Nombre] nvarchar(200) NOT NULL,
        [Rol] nvarchar(200) NOT NULL,
        [Coordinacion] nvarchar(200) NULL,
        [Correo] nvarchar(200) NULL,
        [Avatar] nvarchar(200) NULL,
        CONSTRAINT [PK_Usuarios] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Usuarios_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Ajustes] (
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Backup] nvarchar(200) NULL,
        [Criticidad] nvarchar(200) NULL,
        [Filial] nvarchar(200) NULL,
        [MesAnual] int NULL,
        [EscalamientoLider] int NULL,
        [EscalamientoDireccion] int NULL,
        CONSTRAINT [PK_Ajustes] PRIMARY KEY ([EspacioId], [ActividadCodigo]),
        CONSTRAINT [FK_Ajustes_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[AvisosCorreo] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Vence] date NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        [Tipo] nvarchar(200) NOT NULL,
        [Para] nvarchar(1000) NOT NULL,
        CONSTRAINT [PK_AvisosCorreo] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AvisosCorreo_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Cumplimientos] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Vence] date NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        [Nota] nvarchar(2000) NOT NULL,
        [RutaEvidencia] nvarchar(1000) NULL,
        CONSTRAINT [PK_Cumplimientos] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Cumplimientos_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[Responsables] (
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Nombre] nvarchar(200) NOT NULL,
        [Orden] int NOT NULL,
        CONSTRAINT [PK_Responsables] PRIMARY KEY ([EspacioId], [ActividadCodigo], [Nombre]),
        CONSTRAINT [FK_Responsables_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE TABLE [procesos].[AvisosAusencia] (
        [Id] int NOT NULL IDENTITY,
        [AusenciaId] int NOT NULL,
        [A] nvarchar(200) NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        CONSTRAINT [PK_AvisosAusencia] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AvisosAusencia_Ausencias_AusenciaId] FOREIGN KEY ([AusenciaId]) REFERENCES [procesos].[Ausencias] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE INDEX [IX_Ausencias_EspacioId_Persona_Desde] ON [procesos].[Ausencias] ([EspacioId], [Persona], [Desde]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE INDEX [IX_AvisosAusencia_AusenciaId] ON [procesos].[AvisosAusencia] ([AusenciaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE INDEX [IX_AvisosCorreo_EspacioId_ActividadCodigo_Vence] ON [procesos].[AvisosCorreo] ([EspacioId], [ActividadCodigo], [Vence]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Cumplimientos_EspacioId_ActividadCodigo_Vence] ON [procesos].[Cumplimientos] ([EspacioId], [ActividadCodigo], [Vence]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE INDEX [IX_EnviosAlerta_EspacioId_FechaHora] ON [procesos].[EnviosAlerta] ([EspacioId], [FechaHora]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Usuarios_EspacioId_Nombre] ON [procesos].[Usuarios] ([EspacioId], [Nombre]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207191355_Inicial'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261207191355_Inicial', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    ALTER TABLE [procesos].[Usuarios] ADD [CuentaId] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    CREATE TABLE [procesos].[Cuentas] (
        [Id] int NOT NULL IDENTITY,
        [Login] nvarchar(100) NOT NULL,
        [Nombre] nvarchar(200) NOT NULL,
        [ClaveHash] nvarchar(200) NOT NULL,
        [DebeCambiarClave] bit NOT NULL,
        [Activa] bit NOT NULL,
        [IntentosFallidos] int NOT NULL,
        [BloqueadaHasta] datetimeoffset NULL,
        [Sello] nvarchar(32) NOT NULL,
        CONSTRAINT [PK_Cuentas] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    CREATE TABLE [procesos].[DataProtectionKeys] (
        [Id] int NOT NULL IDENTITY,
        [FriendlyName] nvarchar(200) NULL,
        [Xml] nvarchar(max) NULL,
        CONSTRAINT [PK_DataProtectionKeys] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    CREATE INDEX [IX_Usuarios_CuentaId] ON [procesos].[Usuarios] ([CuentaId]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Usuarios_EspacioId_CuentaId] ON [procesos].[Usuarios] ([EspacioId], [CuentaId]) WHERE [CuentaId] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Cuentas_Login] ON [procesos].[Cuentas] ([Login]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    ALTER TABLE [procesos].[Usuarios] ADD CONSTRAINT [FK_Usuarios_Cuentas_CuentaId] FOREIGN KEY ([CuentaId]) REFERENCES [procesos].[Cuentas] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207220448_Cuentas'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261207220448_Cuentas', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207221007_InicioSeguimiento'
)
BEGIN
    ALTER TABLE [procesos].[Espacios] ADD [InicioSeguimiento] date NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207221007_InicioSeguimiento'
)
BEGIN
    EXEC(N'UPDATE [procesos].[Espacios] SET [InicioSeguimiento] = CAST(GETDATE() AS date) WHERE [InicioSeguimiento] IS NULL;');
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207221007_InicioSeguimiento'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261207221007_InicioSeguimiento', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207222400_Administradores'
)
BEGIN
    ALTER TABLE [procesos].[Cuentas] ADD [Administrador] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207222400_Administradores'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261207222400_Administradores', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    ALTER TABLE [procesos].[Cumplimientos] ADD [NotaRevision] nvarchar(2000) NOT NULL DEFAULT N'';
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    ALTER TABLE [procesos].[Cumplimientos] ADD [PorRevisar] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    ALTER TABLE [procesos].[Cumplimientos] ADD [RevisadoEn] datetimeoffset NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    ALTER TABLE [procesos].[Cumplimientos] ADD [RevisadoPor] nvarchar(200) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    ALTER TABLE [procesos].[Ausencias] ADD [Reemplazo] nvarchar(200) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    CREATE TABLE [procesos].[Devoluciones] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Vence] date NOT NULL,
        [MarcadoEn] datetimeoffset NOT NULL,
        [MarcadoPor] nvarchar(200) NOT NULL,
        [NotaMarca] nvarchar(2000) NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        [Motivo] nvarchar(2000) NOT NULL,
        CONSTRAINT [PK_Devoluciones] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Devoluciones_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    CREATE INDEX [IX_Devoluciones_EspacioId_ActividadCodigo_Vence] ON [procesos].[Devoluciones] ([EspacioId], [ActividadCodigo], [Vence]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211151524_DobleCheck'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261211151524_DobleCheck', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211173148_ActividadesEnLaAplicacion'
)
BEGIN
    ALTER TABLE [procesos].[Actividades] ADD [Baja] date NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211173148_ActividadesEnLaAplicacion'
)
BEGIN
    ALTER TABLE [procesos].[Actividades] ADD [ReglasAnteriores] nvarchar(4000) NOT NULL DEFAULT N'[]';
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211173148_ActividadesEnLaAplicacion'
)
BEGIN
    ALTER TABLE [procesos].[Actividades] ADD [VigenteDesde] date NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211173148_ActividadesEnLaAplicacion'
)
BEGIN
    CREATE TABLE [procesos].[CambiosActividad] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        [Tipo] nvarchar(20) NOT NULL,
        [Detalle] nvarchar(max) NOT NULL,
        CONSTRAINT [PK_CambiosActividad] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_CambiosActividad_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211173148_ActividadesEnLaAplicacion'
)
BEGIN
    CREATE INDEX [IX_CambiosActividad_EspacioId_ActividadCodigo] ON [procesos].[CambiosActividad] ([EspacioId], [ActividadCodigo]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211173148_ActividadesEnLaAplicacion'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261211173148_ActividadesEnLaAplicacion', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211193228_Administracion'
)
BEGIN
    CREATE TABLE [procesos].[CambiosAdministracion] (
        [Id] int NOT NULL IDENTITY,
        [EspacioId] nvarchar(100) NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        [Detalle] nvarchar(1000) NOT NULL,
        CONSTRAINT [PK_CambiosAdministracion] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211193228_Administracion'
)
BEGIN
    CREATE INDEX [IX_CambiosAdministracion_EspacioId_Fecha] ON [procesos].[CambiosAdministracion] ([EspacioId], [Fecha]);
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211193228_Administracion'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261211193228_Administracion', N'10.0.15');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211203903_BanderasYObjetivos'
)
BEGIN
    CREATE TABLE [procesos].[Banderas] (
        [EspacioId] nvarchar(100) NOT NULL,
        [Nombre] nvarchar(60) NOT NULL,
        [Descripcion] nvarchar(500) NOT NULL,
        [Color] nvarchar(20) NOT NULL,
        [Orden] int NOT NULL,
        CONSTRAINT [PK_Banderas] PRIMARY KEY ([EspacioId], [Nombre]),
        CONSTRAINT [FK_Banderas_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211203903_BanderasYObjetivos'
)
BEGIN
    CREATE TABLE [procesos].[BanderasActividad] (
        [EspacioId] nvarchar(100) NOT NULL,
        [ActividadCodigo] nvarchar(20) NOT NULL,
        [Bandera] nvarchar(200) NOT NULL,
        CONSTRAINT [PK_BanderasActividad] PRIMARY KEY ([EspacioId], [ActividadCodigo], [Bandera]),
        CONSTRAINT [FK_BanderasActividad_Actividades_EspacioId_ActividadCodigo] FOREIGN KEY ([EspacioId], [ActividadCodigo]) REFERENCES [procesos].[Actividades] ([EspacioId], [Codigo]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211203903_BanderasYObjetivos'
)
BEGIN
    CREATE TABLE [procesos].[ObjetivosProceso] (
        [EspacioId] nvarchar(100) NOT NULL,
        [Ramo] nvarchar(200) NOT NULL,
        [Proceso] nvarchar(200) NOT NULL,
        [Objetivo] nvarchar(2000) NOT NULL,
        [Por] nvarchar(200) NOT NULL,
        [Fecha] datetimeoffset NOT NULL,
        CONSTRAINT [PK_ObjetivosProceso] PRIMARY KEY ([EspacioId], [Ramo], [Proceso]),
        CONSTRAINT [FK_ObjetivosProceso_Espacios_EspacioId] FOREIGN KEY ([EspacioId]) REFERENCES [procesos].[Espacios] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [procesos].[__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261211203903_BanderasYObjetivos'
)
BEGIN
    INSERT INTO [procesos].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261211203903_BanderasYObjetivos', N'10.0.15');
END;

COMMIT;
GO


SET NOEXEC OFF;
