using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlProcesos.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class ActividadesEnLaAplicacion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateOnly>(
                name: "Baja",
                schema: "procesos",
                table: "Actividades",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReglasAnteriores",
                schema: "procesos",
                table: "Actividades",
                type: "nvarchar(4000)",
                maxLength: 4000,
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<DateOnly>(
                name: "VigenteDesde",
                schema: "procesos",
                table: "Actividades",
                type: "date",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "CambiosActividad",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Tipo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Detalle = table.Column<string>(type: "nvarchar(max)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CambiosActividad", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CambiosActividad_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CambiosActividad_EspacioId_ActividadCodigo",
                schema: "procesos",
                table: "CambiosActividad",
                columns: new[] { "EspacioId", "ActividadCodigo" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CambiosActividad",
                schema: "procesos");

            migrationBuilder.DropColumn(
                name: "Baja",
                schema: "procesos",
                table: "Actividades");

            migrationBuilder.DropColumn(
                name: "ReglasAnteriores",
                schema: "procesos",
                table: "Actividades");

            migrationBuilder.DropColumn(
                name: "VigenteDesde",
                schema: "procesos",
                table: "Actividades");
        }
    }
}
