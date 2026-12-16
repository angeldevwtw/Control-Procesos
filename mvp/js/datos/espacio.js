/* Espacios separados: cada País › Grupo empresarial › Empresa › Proyecto trae su propio check list (datos/catalogo*.js),
   y sus marcas, ausencias, usuarios y alertas se guardan aparte: nada se cruza entre espacios.
   Se usa el que pida la dirección (?espacio=), el último elegido o el primero. */
"use strict";

const CLAVE_ESPACIO = "control-procesos-espacio";

window.CATALOGO = (() => {
  const espacios = window.ESPACIOS || [];
  let guardado = null;
  try { guardado = localStorage.getItem(CLAVE_ESPACIO); } catch (e) { /* sin almacenamiento */ }
  const pedido = window.ESPACIO_PEDIDO || (typeof location !== "undefined" ? new URLSearchParams(location.search).get("espacio") : null);
  const elegido = espacios.find(e => e.espacio === pedido) || espacios.find(e => e.espacio === guardado) || espacios[0];
  try { if (elegido) localStorage.setItem(CLAVE_ESPACIO, elegido.espacio); } catch (e) { /* sin almacenamiento */ }
  return elegido;
})();

/* sin datos la pantalla no puede arrancar: en lugar de quedar en blanco, dice qué pasó */
if (!window.CATALOGO && typeof document !== "undefined") {
  const sinAcceso = Array.isArray(window.ESPACIOS);
  const caja = document.createElement("div");
  caja.className = "aviso-carga";
  caja.innerHTML = sinAcceso
    ? "<h1>Tu cuenta no tiene acceso a ningún espacio</h1><p>Pídele al administrador que te agregue al equipo de un espacio.</p><p><a href='ingreso'>Volver al ingreso</a></p>"
    : "<h1>No se pudieron cargar los datos</h1><p>Recarga la página en un momento. Si sigue igual, avísale al administrador: el servidor no pudo leer la base de datos.</p><p><a href=''>Recargar</a> · <a href='ingreso'>Volver al ingreso</a></p>";
  document.getElementById("app")?.replaceChildren(caja);
}
