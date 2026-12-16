using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ControlProcesos.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class InicioSeguimiento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateOnly>(
                name: "InicioSeguimiento",
                schema: "procesos",
                table: "Espacios",
                type: "date",
                nullable: true);

            // los espacios que ya existen empiezan a exigir desde el día en que se aplica este cambio.
            // Va en EXEC para que SQL Server no lo compile antes de que exista la columna (en el script del servidor van en el mismo lote)
            migrationBuilder.Sql("EXEC(N'UPDATE [procesos].[Espacios] SET [InicioSeguimiento] = CAST(GETDATE() AS date) WHERE [InicioSeguimiento] IS NULL;');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InicioSeguimiento",
                schema: "procesos",
                table: "Espacios");
        }
    }
}
