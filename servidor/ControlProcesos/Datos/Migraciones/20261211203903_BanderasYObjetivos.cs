using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlProcesos.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class BanderasYObjetivos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Banderas",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Color = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Orden = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Banderas", x => new { x.EspacioId, x.Nombre });
                    table.ForeignKey(
                        name: "FK_Banderas_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BanderasActividad",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Bandera = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BanderasActividad", x => new { x.EspacioId, x.ActividadCodigo, x.Bandera });
                    table.ForeignKey(
                        name: "FK_BanderasActividad_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ObjetivosProceso",
                schema: "procesos",
                columns: table => new
                {
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Ramo = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Proceso = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Objetivo = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ObjetivosProceso", x => new { x.EspacioId, x.Ramo, x.Proceso });
                    table.ForeignKey(
                        name: "FK_ObjetivosProceso_Espacios_EspacioId",
                        column: x => x.EspacioId,
                        principalSchema: "procesos",
                        principalTable: "Espacios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Banderas",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "BanderasActividad",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "ObjetivosProceso",
                schema: "procesos");
        }
    }
}
