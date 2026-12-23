# Control de Procesos Empleados

Aplicación web para el seguimiento de las actividades del área (check list, marcas con doble check, alertas que escalan,
reportes por correo y asistente). Publicada en el IIS de IAT: https://affinityconnect-presales.com/ControlProcesos/

| Carpeta | Qué tiene |
|---|---|
| `servidor/` | La aplicación .NET 10 (API, base, envío de correos, asistente), sus pruebas y los scripts de despliegue. Ver `servidor/README.md` |
| `mvp/` | La pantalla (HTML, CSS y JavaScript sin compilar). Al publicar queda en `wwwroot` |
| `pruebas/` | Pruebas de las reglas de la pantalla (`node --test pruebas/`) |
| `scripts/` | `generar_catalogo.py` (check list → `mvp/js/datos/catalogo.js`), `actividades_adicionales.py` (las otras actividades en rojo de `Actividades Empleados.xlsx`, desde A101) y `generar_logo_correo.py` |
| `azure-pipelines.yml` | Compilación y pruebas en Azure DevOps (deja el zip como artefacto) |

## Trabajo diario

1. `servidor/INICIAR LOCAL.bat`: levanta la aplicación en este equipo con LocalDB (http://localhost:5092).
2. `servidor/PROBAR.bat`: todas las pruebas.
3. `servidor/PUBLICAR.bat`: pruebas + `servidor/ControlProcesos.zip`.
4. En el servidor (escritorio remoto con Unidades): `\\tsclient\C\Users\Ramosaf\Documents\ControlProcesos\servidor\despliegue\ACTUALIZAR.bat`.
   Si cambian las tablas, antes se corre `servidor/base/esquema.sql` en SSMS.
