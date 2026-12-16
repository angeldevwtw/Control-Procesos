using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlProcesos.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class Cuentas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CuentaId",
                schema: "procesos",
                table: "Usuarios",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Cuentas",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Login = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ClaveHash = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    DebeCambiarClave = table.Column<bool>(type: "bit", nullable: false),
                    Activa = table.Column<bool>(type: "bit", nullable: false),
                    IntentosFallidos = table.Column<int>(type: "int", nullable: false),
                    BloqueadaHasta = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    Sello = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Cuentas", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DataProtectionKeys",
                schema: "procesos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FriendlyName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Xml = table.Column<string>(type: "nvarchar(max)", maxLength: -1, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DataProtectionKeys", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_CuentaId",
                schema: "procesos",
                table: "Usuarios",
                column: "CuentaId");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_EspacioId_CuentaId",
                schema: "procesos",
                table: "Usuarios",
                columns: new[] { "EspacioId", "CuentaId" },
                unique: true,
                filter: "[CuentaId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Cuentas_Login",
                schema: "procesos",
                table: "Cuentas",
                column: "Login",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Usuarios_Cuentas_CuentaId",
                schema: "procesos",
                table: "Usuarios",
                column: "CuentaId",
                principalSchema: "procesos",
                principalTable: "Cuentas",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Usuarios_Cuentas_CuentaId",
                schema: "procesos",
                table: "Usuarios");

            migrationBuilder.DropTable(
                name: "Cuentas",
                schema: "procesos");

            migrationBuilder.DropTable(
                name: "DataProtectionKeys",
                schema: "procesos");

            migrationBuilder.DropIndex(
                name: "IX_Usuarios_CuentaId",
                schema: "procesos",
                table: "Usuarios");

            migrationBuilder.DropIndex(
                name: "IX_Usuarios_EspacioId_CuentaId",
                schema: "procesos",
                table: "Usuarios");

            migrationBuilder.DropColumn(
                name: "CuentaId",
                schema: "procesos",
                table: "Usuarios");
        }
    }
}
