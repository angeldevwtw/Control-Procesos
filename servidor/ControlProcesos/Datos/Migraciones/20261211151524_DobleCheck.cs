using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlProcesos.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class DobleCheck : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "NotaRevision",
                schema: "procesos",
                table: "Cumplimientos",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<bool>(
                name: "PorRevisar",
                schema: "procesos",
                table: "Cumplimientos",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "RevisadoEn",
                schema: "procesos",
                table: "Cumplimientos",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RevisadoPor",
                schema: "procesos",
                table: "Cumplimientos",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Reemplazo",
                schema: "procesos",
                table: "Ausencias",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Devoluciones",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EspacioId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ActividadCodigo = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Vence = table.Column<DateOnly>(type: "date", nullable: false),
                    MarcadoEn = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    MarcadoPor = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    NotaMarca = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    Fecha = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Por = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Motivo = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Devoluciones", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Devoluciones_Actividades_EspacioId_ActividadCodigo",
                        columns: x => new { x.EspacioId, x.ActividadCodigo },
                        principalSchema: "procesos",
                        principalTable: "Actividades",
                        principalColumns: new[] { "EspacioId", "Codigo" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Devoluciones_EspacioId_ActividadCodigo_Vence",
                schema: "procesos",
                table: "Devoluciones",
                columns: new[] { "EspacioId", "ActividadCodigo", "Vence" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Devoluciones",
                schema: "procesos");

            migrationBuilder.DropColumn(
                name: "NotaRevision",
                schema: "procesos",
                table: "Cumplimientos");

            migrationBuilder.DropColumn(
                name: "PorRevisar",
                schema: "procesos",
                table: "Cumplimientos");

            migrationBuilder.DropColumn(
                name: "RevisadoEn",
                schema: "procesos",
                table: "Cumplimientos");

            migrationBuilder.DropColumn(
                name: "RevisadoPor",
                schema: "procesos",
                table: "Cumplimientos");

            migrationBuilder.DropColumn(
                name: "Reemplazo",
                schema: "procesos",
                table: "Ausencias");
        }
    }
}
