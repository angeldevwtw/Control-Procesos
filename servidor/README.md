# Servidor · Control de Procesos Empleados

Versión con servidor de la demo (`../mvp`): **ASP.NET Core en .NET 10** con **SQL Server**, montada en el IIS del servidor web de IAT. Fases 2 a 5 del `PLAN.md`.

## Qué hay hoy

- La aplicación sirve la pantalla de `mvp/` tal cual. Hay una sola copia: en desarrollo se lee de `mvp/` y al publicar se copia a `wwwroot`.
- Tablas en el esquema `procesos` de una base general para todas las automatizaciones (en el servidor, `Automatizaciones_Banco`; en local, `Automatizaciones`); otros módulos, como horas extras, irían en su propio esquema. Cada registro lleva su espacio (País › Grupo › Empresa › Proyecto).
- Importa el catálogo desde `mvp/js/datos/catalogo.js`, el mismo que arma `scripts/generar_catalogo.py`. Se puede correr las veces que haga falta: crea lo nuevo, actualiza lo que cambió y no borra actividades que ya no vengan (solo las avisa). Una actividad nueva en un espacio que ya se usa rige desde el día en que se importa, para que no salga vencida con fechas de antes.
- **Ingreso con usuario y clave propios** (`/ingreso`). Las claves se guardan cifradas (PBKDF2), la sesión va en una cookie que solo viaja por HTTPS, la cuenta se bloquea 15 minutos tras 5 claves equivocadas y se aceptan máximo 10 intentos por minuto desde un mismo equipo. La clave temporal se cambia al primer ingreso. Cambiar la clave cierra las sesiones abiertas en otros equipos.
- **La pantalla guarda en la base**. Es la misma de la demo: con servidor, `js/datos/catalogo.js` y `js/datos/servidor.js` los arma el servidor para quien entró (Api/EndpointsPantalla.cs), y cada acción de `logica/acciones.js` se envía a la API y vuelve a leer el estado. Cada minuto trae lo que marcaron los demás. Abierta como archivo (`mvp/index.html`), sigue siendo la demo con datos de ejemplo en el navegador.
- Cada quien ve solo los espacios donde tiene usuario, y cada cambio revisa de nuevo el permiso en el servidor, con los roles de `logica/roles.js`:
  - analista: marca sus actividades o las que tiene de backup, y registra sus ausencias;
  - líder: además marca, ajusta actividades y registra ausencias de su coordinación;
  - dirección: cambia la regla general, la meta y los correos.
  Quién hizo cada cambio sale de la sesión, no de lo que mande el navegador.
- **Inicio del seguimiento**: cada espacio exige desde una fecha (`Espacios.InicioSeguimiento`). Lo que venció antes no aparece como vencido. Para los espacios que ya existían es el día en que se corrió `esquema.sql` con este cambio.
- **Pantalla Cuentas** (solo administradores): crear cuentas con su clave temporal (la que se escriba o una generada, que se muestra una sola vez), rol, coordinación y espacio; cambiar el acceso, dar acceso a otro espacio o quitarlo, restablecer la clave (también desbloquea), desactivar y nombrar administradores. Nadie puede desactivarse ni quitarse el permiso de administrador a sí mismo.
- **Cada quien recibe solo lo que su rol ve** (Seguridad/Alcance.cs): la dirección todo; el líder las actividades de su coordinación; el analista las que tiene a cargo o de backup. Con ellas van las ausencias, correos y avatares de las personas que las tocan, para que la pantalla sepa a quién pasa una tarea cuando alguien falta.
- **Envío automático desde el servidor** (Envio/): cada día hábil, desde las 7:00 (hora de Colombia), la aplicación arma y envía el reporte diario a líderes y dirección, los reportes para directivos (el mensual el primer día hábil del mes y el semanal el primer día hábil de la semana) y el aviso a quien recibe las tareas de una persona ausente. Las reglas no están reescritas en C#: el servidor ejecuta con Jint el mismo JavaScript de la pantalla (`mvp/js/interfaz/correos_del_dia.js` y lo que usa), así correo y pantalla dan las mismas cifras; se comprobó que los correos salen idénticos a los del script de Outlook. Cada correo queda en `EnviosAlerta` y una fila "ejecución del día" evita repetirlo si la aplicación se reinicia; si a las 7:00 estaba apagada, sale apenas arranque. Un candado en SQL Server (`sp_getapplock`) evita que dos copias envíen lo mismo durante un reciclaje. Se ve en Configuración → Envío automático (dirección).

API (todo exige sesión):

- `POST /api/sesion` (entrar; con `nueva` si la clave es temporal), `DELETE /api/sesion`, `POST /api/sesion/clave`
- `GET /api/espacios`, `/api/espacios/{espacio}/catalogo` y `/estado`
- Administradores: `GET /api/admin`, `POST /api/admin/cuentas`, `PUT /api/admin/cuentas/{id}` (activa, administrador), `PUT .../{id}/accesos`, `DELETE .../{id}/accesos/{espacio}`, `POST .../{id}/clave`
- Bajo `/api/espacios/{espacio}`: `POST cumplimientos`, `PUT actividades/{codigo}/ajuste`, `PUT reglas`, `POST ausencias`, `DELETE ausencias/{id}`, `POST ausencias/{id}/avisos`, `POST avisos`, `PUT correos`, `PUT avatar`, `GET envios` (dirección)

## Tablas

| Tabla | Qué guarda |
|---|---|
| Espacios | País, grupo, empresa, proyecto, meta y escalamiento general |
| Coordinaciones, Filiales | Líder de cada coordinación y filiales del espacio |
| Actividades, Responsables | El catálogo. La regla de fechas va como JSON; las reglas que tuvo antes, en `ReglasAnteriores`; `VigenteDesde` y `Baja` para las creadas o dadas de baja en la aplicación |
| CambiosActividad | Quién creó, editó, dio de baja o reactivó cada actividad en la aplicación y qué cambió |
| Banderas, BanderasActividad | Las banderas del espacio (nombre, descripción, color y orden) y cuáles tiene cada actividad |
| ObjetivosProceso | El objetivo de cada proceso (Ramo › Proceso), con quién lo escribió |
| CambiosAdministracion | Quién agregó o cambió personas, cuentas, coordinaciones y filiales (Configuración → Historial) |
| Ajustes | Backup, criticidad, filial, mes de las anuales y escalamiento que define el líder |
| Cuentas | Usuario de ingreso, nombre, clave cifrada, si debe cambiarla, si es administrador, bloqueo por intentos |
| Usuarios | La persona en cada espacio: nombre como en el check list, rol, coordinación, correo, avatar y su cuenta (si tiene) |
| DataProtectionKeys | Llaves con que se firman las cookies de sesión, para que no se cierren las sesiones al reciclar el grupo de aplicaciones |
| Cumplimientos | Ejecución marcada: actividad + día en que vence, quién, cuándo y qué se hizo; si está por revisar y quién la aprobó |
| Devoluciones | Marcas que la líder devolvió, con el motivo |
| Ausencias, AvisosAusencia | Ausencias y a quién se le avisó que recibe las tareas |
| AvisosCorreo | Avisos por correo que quedan en la trazabilidad de cada ejecución |
| EnviosAlerta | Historial del envío automático, con las columnas de `el antiguo envios.csv del script de Outlook` |

## Cuidado con las otras bases

En el SQL Server (`CB-DBIAZCOLB01I`) hay bases de otros equipos que no se pueden tocar. Por eso:

- `esquema.sql` empieza con una verificación: si en SSMS está elegida una base cuyo nombre no empieza por `Automatizaciones` (master u otra), no ejecuta nada.
- La aplicación no arranca, ni importa, si la cadena de conexión apunta a otra base.
- Todo lo de este módulo vive en el esquema `procesos`. La aplicación no crea ni cambia tablas sola: las tablas solo cambian corriendo `esquema.sql`.

## En este equipo

El SDK de .NET 10 está en `%LOCALAPPDATA%\Microsoft\dotnet10` (instalado sin permisos de administrador). `global.json` exige .NET 10, así que el `dotnet` del sistema (que es .NET 9) no sirve aquí.

- **`INICIAR LOCAL.bat`**: crea o actualiza la base local (LocalDB), importa el catálogo y abre http://localhost:5092. Para entrar hace falta una cuenta en la base local (ver Cuentas, abajo).
- **`PROBAR.bat`**: corre las pruebas automáticas. `PUBLICAR.bat` las corre primero y, si alguna falla, no arma el paquete.
  - **Servidor** (`ControlProcesos.Pruebas`, xUnit, 50 pruebas): levanta la aplicación completa contra una base propia en LocalDB (`Automatizaciones_Pruebas_…`, que se crea con las migraciones y se borra al terminar), carga el check list y entra con cuatro cuentas (dirección, líder y dos analistas). Prueban la seguridad (sin sesión, clave equivocada, la aplicación no arranca contra una base ajena, qué ve y qué no puede hacer cada rol), las marcas con el doble check (descripción obligatoria, por revisar, aprobar, devolver con motivo), crear, editar por tramos y dar de baja actividades, que `importar-catalogo` no toque lo editado en la aplicación, y la administración (coordinaciones sin líder, renombrar en cascada, equipo y claves temporales, cambio de nombre de personas, filiales, banderas, objetivos, historial y espacios) y el envío (Graph con un Microsoft falso: token una sola vez, buzón remitente, logo en línea, correo de prueba y el motivo de un rechazo; lo que falta configurar; la prueba de envío desde la pantalla en simulacro y sus permisos) y el asistente (con un proveedor falso: reenvía con el modelo y la llave del servidor y solo los campos de la conversación, la respuesta en vivo, el encabezado de Azure, el límite por persona, rechazos y caídas del proveedor sin mostrar la llave, y que la llave no llegue al navegador).
  - **Reglas de la pantalla** (`../pruebas/reglas.test.mjs`, Node, 14 pruebas): cargan los mismos archivos de `mvp/js/logica` que usa el servidor para los correos y prueban festivos y días hábiles de Colombia, los vencimientos de cada periodicidad, los cambios de fechas por tramos, la vigencia y la baja, el escalamiento (general y por actividad), a tiempo, tarde y por revisar, y quién responde en una ausencia. `../pruebas/lecturas.test.mjs` (6 pruebas) prueba las lecturas bajo las gráficas y los datos que recibe el asistente desde una gráfica. `../pruebas/presentacion.test.mjs` (5 pruebas) prueba los mensajes y recomendaciones con reglas de la presentación y la lectura de lo que redacta el asistente. Si el equipo no tiene Node, se saltan con un aviso.
- Después de regenerar el catálogo con `scripts/generar_catalogo.py` o `scripts/actividades_adicionales.py`, se vuelve a correr el `.bat` o `dotnet run -- importar-catalogo`.
- Si se cambian las tablas: `dotnet ef migrations add <Nombre> -o Datos/Migraciones` y se regenera el script del servidor (abajo).

## En el servidor

Publicada el 7 de diciembre de 2026 en el servidor web de IAT (`CB-WSEAZCOLB03I`):

- URL para los usuarios (sin VPN, también desde el celular): `https://affinityconnect-presales.com/ControlProcesos/`.
- URL interna (red de WTW o VPN): `https://CB-WSEAZCOLB03I.int.dir.willis.com/ControlProcesos/`. El sitio exige HTTPS y solo responde a ese nombre: con `localhost` da 403.4 o 404.
- Aplicación `/ControlProcesos` en Default Web Site, con su propio grupo de aplicaciones `ControlProcesos` (sin código administrado) y la carpeta `E:\wwwroot\ControlProcesos`.
- La cadena de conexión es la variable de entorno `ConnectionStrings__Control` del grupo de aplicaciones (Configuration Editor → `system.applicationHost/applicationPools` → ControlProcesos → environmentVariables). Nunca va en el repositorio.
- Las otras aplicaciones del sitio son de otros equipos: no se reinicia Default Web Site, ni otros grupos, ni se toca la configuración SSL.

Para actualizar:

1. Si cambian las tablas (el 11 dic: el doble check agregó columnas a Cumplimientos y Ausencias y la tabla Devoluciones; crear y editar actividades agregó VigenteDesde, Baja y ReglasAnteriores a Actividades y la tabla CambiosActividad; la administración, la tabla CambiosAdministracion; banderas y objetivos, las tablas Banderas, BanderasActividad y ObjetivosProceso), regenerar `base/esquema.sql` con `base/generar_esquema.ps1` (no con `dotnet ef` directo, porque le pone la verificación de la base) y correrlo en `Automatizaciones_Banco` desde SSMS. Se puede correr más de una vez porque solo aplica lo que falte.
2. En el PC, doble clic a `PUBLICAR.bat`: compila y deja `ControlProcesos.zip` con los archivos en la raíz.
3. Escritorio remoto con Unidades activadas (`mstsc` → Recursos locales → Más… → Unidades). La cuenta es compartida: se desconecta con la X, sin cerrar sesión.
4. En el servidor, Windows + R → `\\tsclient\C\Users\Ramosaf\Documents\ControlProcesos\servidor\despliegue\ACTUALIZAR.bat`. Toma el zip del PC, respalda la versión actual en `Documentos\ControlProcesos_respaldos` (guarda las 3 últimas), apaga solo esta aplicación con `app_offline.htm`, reemplaza los archivos, la enciende y prueba que responda; si no responde, vuelve sola a la versión anterior. No toca IIS ni otras aplicaciones.
5. Cargar el catálogo cuando cambie: `ControlProcesos.exe importar-catalogo <ruta de catalogo.js>`. No toca las actividades creadas o editadas en la aplicación (las lista al final) y de coordinaciones y filiales solo agrega las que falten: no cambia la líder ni borra las creadas en la pantalla.

## Envío automático

Se configura en la sección `Envio` de `appsettings.json`; lo que lleva claves va en variables de entorno del grupo de aplicaciones (`Envio__Smtp__Clave`, `Envio__Graph__Secreto`), como la cadena de conexión.

| Clave | Para qué |
|---|---|
| `Modo` | `apagado`, `simulacro` (arma los correos y los deja como `.eml`, que se abren con Outlook) o `envio` (SMTP). Hoy: `simulacro` |
| `Hora` | Desde qué hora sale el envío del día (`07:00`) |
| `Carpeta` | Dónde quedan los `.eml` del simulacro. Vacía: la carpeta temporal de la aplicación, en `ControlProcesos\correos` |
| `CorreoPrueba` | Si tiene un correo, todo va ahí con el destinatario real en el asunto |
| `Via` | Por dónde sale el modo `envio`: `smtp` o `graph` |
| `Remitente` | Solo la dirección que envía, sin nombre (con Graph, el buzón desde el que sale) |
| `NombreRemitente` | El nombre que se ve en "De:" (`Control de Procesos`) |
| `Smtp:Servidor`, `Smtp:Puerto`, `Smtp:Ssl`, `Smtp:Usuario`, `Smtp:Clave` | Con `Via` `smtp`: un relay interno (sin usuario) o un buzón |
| `Smtp:CredencialesWindows` | `true` si el relay autentica con la cuenta de Windows del grupo de aplicaciones (el `UseDefaultCredentials` de IAT) |
| `Graph:Inquilino`, `Graph:Cliente`, `Graph:Secreto` | Con `Via` `graph`: el registro de aplicación (abajo) |
| `Analistas` | Si cada analista recibe su lista del día (`false`): vencidas, devueltas por la líder, vencen hoy y próximos 2 días hábiles, en ese orden y primero las de criticidad alta; incluye lo que cubre por la ausencia de otra persona y no le llega si está ausente o no tiene nada pendiente |
| `AvisoAprobacion` | Si la líder de turno (o quien la reemplaza) recibe un correo en el momento en que le marcan algo que vence hoy o ya venció (`true`): la marca cuenta como cumplida el día de la aprobación, así que su demora la deja tarde o la hace escalar. Lo que vence después no lo manda (sale en el reporte diario), ni lo que marca la propia líder |

**Por dónde sale.** En el servidor de IAT no hay relay de correo local y el puerto 25 de salida está cerrado; el 587 hacia `smtp.office365.com` sí está abierto, pero Microsoft retiró en 2026 el SMTP con usuario y clave en Office 365, así que lo que queda es un relay interno que IAT ofrezca o **Microsoft Graph** (recomendado):

1. En Entra ID (Azure), un registro de aplicación con el permiso **de aplicación** `Mail.Send` y consentimiento de un administrador, y un secreto de cliente.
2. Un buzón para el remitente (compartido sirve, por ejemplo `control-procesos@…`).
3. Que Exchange limite la aplicación a ese buzón (`New-ApplicationAccessPolicy -AccessRight RestrictAccess -PolicyScopeGroupId <buzón o grupo>`); si no, `Mail.Send` permite enviar como cualquier buzón.
4. En el servidor, como variables de entorno del grupo de aplicaciones `ControlProcesos` (no en `appsettings.json`, que `ACTUALIZAR.bat` reemplaza en cada despliegue): `Envio__Modo` = `envio`, `Envio__Via` = `graph`, `Envio__Remitente`, `Envio__Graph__Inquilino` (id del inquilino), `Envio__Graph__Cliente` (id de la aplicación) y `Envio__Graph__Secreto`. Mientras se prueba, `Envio__CorreoPrueba` manda todo a un solo correo.

**Relay de WTW (15 dic 2026, datos de IAT)**: `smtp-n20.cet.willistowerswatson.com` (10.57.121.55), puerto 25, sin TLS y sin usuario ni clave; desde el servidor abre (`Test-NetConnection ... -Port 25`). El que dieron primero, `smtp-na1.towerswatson.com`, no resuelve desde este servidor. Remitente `@willistowerswatson.com`: lo de antes de la @ se puede cambiar y el nombre visible va en `NombreRemitente`. Variables del grupo `ControlProcesos`: `Envio__Modo` = `envio`, `Envio__Via` = `smtp`, `Envio__Remitente` (solo la dirección), `Envio__Smtp__Servidor`, `Envio__Smtp__Puerto` = `25` y, mientras se prueba, `Envio__CorreoPrueba`. Si un relay pide la cuenta de Windows (`UseDefaultCredentials`), `Envio__Smtp__CredencialesWindows` = `true`.

**Probar sin esperar a las 7:00**: Configuración → Envío automático → *Probar el envío* manda un correo corto, con el logo, por la misma vía y muestra el error exacto si falla (por ejemplo, el mensaje de Entra ID si el secreto está mal). La tarjeta de arriba dice por dónde sale y qué configuración falta. La prueba queda en el historial.

Reciben: los líderes de cada coordinación (del check list) y las cuentas activas de dirección o de líder, con el correo que se registra en Configuración → Equipo. Sin correo, en modo `envio` queda como "Sin correo" en el historial.

Para probar a mano (no cuenta como el envío del día):

```
dotnet run -- enviar-correos [espacio] [--fecha=2026-12-07] [--reporte=mensual|semanal] [--forzar]
```

**En el IIS**: si el grupo de aplicaciones se apaga por inactividad (20 minutos sin visitas, lo normal), el envío sale con la primera visita después de las 7:00. Para que salga a la hora aunque nadie entre: grupo `ControlProcesos` → Configuración avanzada → Modo de inicio `AlwaysRunning` y Tiempo de espera de inactividad `0`; y en la aplicación `/ControlProcesos` → Configuración avanzada → Precarga habilitada `True` (necesita la característica Application Initialization de IIS). Es solo de este grupo: no afecta a las otras aplicaciones.

## Asistente

Con servidor, el chat ya no llama al modelo desde el navegador: la pantalla arma la conversación con las consultas de `asistente.js` (que solo devuelven lo que esa persona puede ver) y la manda a `POST /api/asistente/conversar`; el servidor le pone el modelo y la llave de su configuración, la reenvía al proveedor y devuelve la respuesta en vivo tal como llega. Solo pasan los mensajes y las consultas disponibles: el modelo y el tope de respuesta los decide el servidor. La llave y la dirección del proveedor nunca llegan al navegador, y lo que se haya guardado en Configuración → Asistente de la demo no cuenta.

Sin modelo configurado el chat responde con reglas, como hoy. Se activa con estas variables de entorno del grupo de aplicaciones (no en `appsettings.json`, que `ACTUALIZAR.bat` reemplaza):

| Variable | Para qué |
|---|---|
| `Asistente__Url` | Raíz de una API compatible con la de OpenAI, sin `/chat/completions`. Azure OpenAI: `https://<recurso>.openai.azure.com/openai/v1`; OpenAI: `https://api.openai.com/v1`; OpenRouter: `https://openrouter.ai/api/v1` |
| `Asistente__Modelo` | El modelo (en Azure, el nombre de la implementación) |
| `Asistente__Llave` | La llave del proveedor |
| `Asistente__Encabezado` | `bearer` (lo normal) o `api-key` (Azure con llave) |
| `Asistente__Nombre` | Cómo aparece en el chat, por ejemplo "Azure OpenAI de WTW". Vacío: el nombre del modelo |
| `Asistente__MaxTokens`, `Asistente__PorHora` | Tope de cada respuesta (`1500`) y consultas al modelo por persona en una hora (`60`; cada consulta intermedia cuenta) |

Configuración → Asistente dice con qué responde y, a la dirección, le deja **Probar conexión**. Si el proveedor falla, no responde o se llega al límite, el chat contesta con reglas y lo avisa. Solo se debe configurar un modelo **aprobado** para datos de la empresa: los gratuitos pueden guardar lo que reciben.

Mientras se define el modelo aprobado (visto bueno del 15 dic 2026 para usar cualquiera), se usa OpenRouter: `Asistente__Url` = `https://openrouter.ai/api/v1`, `Asistente__Modelo` = `nvidia/nemotron-3.5-super-vl:free` (probado con consultas), `Asistente__Llave` = una llave propia del servidor creada en openrouter.ai/keys, `Asistente__Nombre` = `OpenRouter (prueba)`. Una cuenta sin créditos tiene 50 consultas gratis al día para todos, y cada pregunta del chat gasta varias (una por cada consulta intermedia); con 10 USD de créditos sube a 1000 al día. Para cambiar al aprobado basta cambiar las variables y reciclar el grupo `ControlProcesos`.

## Cuentas

Se administran en la pantalla **Cuentas**. La primera cuenta se crea en la página de ingreso: mientras no exista ninguna, al abrir la aplicación **desde el propio servidor** (escritorio remoto) pide crear la cuenta de administrador, con dirección en todos los espacios. Desde otro equipo no se ofrece, para que nadie se adelante.

La consola queda para recuperar el acceso si nadie puede entrar, desde la carpeta `ControlProcesos` y con la cadena de conexión de la base que se quiere tocar en `ConnectionStrings__Control` (en local la toma de `appsettings.Development.json`):

```
dotnet run -- crear-cuenta <login> "<Nombre>" <direccion|lider|analista> [--espacio <id>] [--coordinacion <nombre>] [--admin si]
dotnet run -- hacer-admin <login>
dotnet run -- dar-acceso <login> <rol> --espacio <id>          otro espacio para la misma cuenta
dotnet run -- restablecer-clave <login>                        clave temporal nueva y desbloquea
dotnet run -- desactivar-cuenta <login>                        cierra sus sesiones y no la deja entrar
```

La clave temporal sale en pantalla una sola vez: se le entrega a la persona y la cambia al entrar. El nombre de analistas y líderes debe ser igual al del check list, porque así se cruzan con sus actividades. Si hay un solo espacio, `--espacio` sobra, y la coordinación se deduce del check list.

## Estructura

```
servidor/
├── ControlProcesos.slnx, global.json, dotnet-tools.json (dotnet-ef)
├── INICIAR LOCAL.bat
├── base/esquema.sql            script para el SQL Server del servidor (se arma con generar_esquema.ps1)
└── ControlProcesos/
    ├── Program.cs              arranque, sesiones, pantalla estática y comandos de consola
    ├── Api/                    sesión, lectura, cambios y los datos con que arranca la pantalla
    ├── Catalogo/               lectura de catalogo.js e importación a la base
    ├── Cuentas/                crear y administrar cuentas (lo usan la pantalla y la consola)
    ├── Asistente/              configuración del modelo y límite de consultas por persona (el intermediario está en Api/EndpointsAsistente.cs)
    ├── Envio/                  envío automático: reloj diario, motor con el JavaScript de la pantalla y SMTP o simulacro
    ├── Seguridad/              claves cifradas y permisos por rol
    └── Datos/                  entidades, contexto y migraciones
```
