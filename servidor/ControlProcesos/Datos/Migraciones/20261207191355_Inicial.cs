using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlProcesos.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class Inicial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "procesos");

            migrationBuilder.CreateTable(
                name: "Espacios",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Pais = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Grupo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Empresa = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Proyecto = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Meta = table.Column<decimal>(type: "decimal(4,3)", precision: 4, scale: 3, nullable: false),
                    EscalamientoLider = table.Column<int>(type: "int", nullable: false),
                    EscalamientoDireccion = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Espacios", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Actividades",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Codigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Ramo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Proceso = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Periodicidad = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Regla = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    FechaPorConfirmar = table.Column<bool>(type: "bit", nullable: false),
                    ComentarioFecha = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Insumo = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Entregable = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Backup = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Coordinacion = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Filial = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Aseguradora = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Observaciones = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Riesgos = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Obligacion = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Factores = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Actividades", x => new { x.EspacioId, x.Codigo });
                    table.ForeignKey(
                        name: "FK_Actividades_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Ausencias",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Persona = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Tipo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Desde = table.Column<DateOnly>(type: "date", nullable: false),
                    Hasta = table.Column<DateOnly>(type: "date", nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Ausencias", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Ausencias_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Coordinaciones",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Lider = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Coordinaciones", x => new { x.EspacioId, x.Nombre });
                    table.ForeignKey(
                        name: "FK_Coordinaciones_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "EnviosAlerta",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    FechaHora = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Modo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Destinatario = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Rol = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Para = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    Alertas = table.Column<int>(type: "int", nullable: false),
                    Asunto = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Resultado = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Detalle = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EnviosAlerta", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EnviosAlerta_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Filiales",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Orden = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Filiales", x => new { x.EspacioId, x.Nombre });
                    table.ForeignKey(
                        name: "FK_Filiales_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Usuarios",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Rol = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Coordinacion = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Correo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Avatar = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Usuarios", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Usuarios_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Ajustes",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Backup = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Criticidad = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Filial = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    MesAnual = table.Column<int>(type: "int", nullable: true),
                    EscalamientoLider = table.Column<int>(type: "int", nullable: true),
                    EscalamientoDireccion = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Ajustes", x => new { x.EspacioId, x.ActividadCodigo });
                    table.ForeignKey(
                        name: "FK_Ajustes_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "AvisosCorreo",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Vence = table.Column<DateOnly>(type: "date", nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Tipo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Para = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AvisosCorreo", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AvisosCorreo_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Cumplimientos",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Vence = table.Column<DateOnly>(type: "date", nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Nota = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    RutaEvidencia = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Cumplimientos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Cumplimientos_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Responsables",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Orden = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Responsables", x => new { x.EspacioId, x.ActividadCodigo, x.Nombre });
                    table.ForeignKey(
                        name: "FK_Responsables_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AvisosAusencia",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AusenciaId = table.Column<int>(type: "int", nullable: false),
                    A = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AvisosAusencia", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AvisosAusencia_Ausencias_AusenciaId",
                        column: x => x.AusenciaId,
                        principalSchema: "procesos",
                        principalTable: "Ausencias",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Ausencias_EspacioId_Persona_Desde",
                schema: "procesos",
                table: "Ausencias",
                columns: new[] { "EspacioId", "Persona", "Desde" });

            migrationBuilder.CreateIndex(
                name: "IX_AvisosAusencia_AusenciaId",
                schema: "procesos",
                table: "AvisosAusencia",
                column: "AusenciaId");

            migrationBuilder.CreateIndex(
                name: "IX_AvisosCorreo_EspacioId_ActividadCodigo_Vence",
                schema: "procesos",
                table: "AvisosCorreo",
                columns: new[] { "EspacioId", "ActividadCodigo", "Vence" });

            migrationBuilder.CreateIndex(
                name: "IX_Cumplimientos_EspacioId_ActividadCodigo_Vence",
                schema: "procesos",
                table: "Cumplimientos",
                columns: new[] { "EspacioId", "ActividadCodigo", "Vence" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EnviosAlerta_EspacioId_FechaHora",
                schema: "procesos",
                table: "EnviosAlerta",
                columns: new[] { "EspacioId", "FechaHora" });

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_EspacioId_Nombre",
                schema: "procesos",
                table: "Usuarios",
                columns: new[] { "EspacioId", "Nombre" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Ajustes",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "AvisosAusencia",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "AvisosCorreo",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Coordinaciones",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Cumplimientos",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "EnviosAlerta",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Filiales",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Responsables",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Usuarios",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Ausencias",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Actividades",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "Espacios",
                schema: "procesos");
        }
    }
}
