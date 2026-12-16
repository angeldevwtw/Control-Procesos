/* Estado guardado: en la demo, en el navegador; con servidor, en la base. Ahí cada acción se envía a la API
   y después se vuelve a leer el estado, para que la pantalla quede igual a lo guardado (también lo que cambiaron otros). */
"use strict";

/* lo de cada espacio se guarda aparte; tema y asistente son del navegador */
const CLAVE_BASE = "control-procesos-empleados-v4";
const CLAVE_ESTADO = CLAVE_BASE + (CATALOGO.espacio ? `-${CATALOGO.espacio}` : "");
const CON_SERVIDOR = Boolean(window.SERVIDOR);

const completarEstado = guardado => ({cumplimientos: {}, ajustes: {}, ausencias: [], ...guardado});

function cargarEstado() {
  if (CON_SERVIDOR) return completarEstado(SERVIDOR.estados[CATALOGO.espacio]);
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_ESTADO));
    if (guardado && guardado.cumplimientos) return {ausencias: [], ...guardado};
  } catch (e) { /* sin almacenamiento: se usa la demo en memoria */ }
  return crearDemo();
}
function guardarEstado(estado) {
  if (CON_SERVIDOR) return;
  try { localStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado)); } catch (e) { /* modo privado */ }
}
function reiniciarEstado() {
  try { localStorage.removeItem(CLAVE_ESTADO); } catch (e) { /* nada que borrar */ }
  return crearDemo();
}

async function pedir(metodo, url, cuerpo) {
  const r = await fetch(url, {method: metodo, headers: cuerpo ? {"Content-Type": "application/json"} : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined});
  if (r.status === 401) {
    location.href = "ingreso";
    throw new Error("la sesión se cerró");
  }
  if (!r.ok) {
    const problema = await r.json().catch(() => ({}));
    throw new Error(problema.detail || (r.status === 403 ? "no tienes permiso para hacerlo" : `error ${r.status} del servidor`));
  }
  return r.status === 204 ? null : r.json();
}

const rutaEspacio = ruta => `api/espacios/${encodeURIComponent(CATALOGO.espacio)}/${ruta}`;

/* devuelve lo que responda el servidor (o null si no se guardó); en la demo no hace nada */
function enviarCambio(metodo, ruta, cuerpo) {
  if (!CON_SERVIDOR) return Promise.resolve(null);
  return pedir(metodo, rutaEspacio(ruta), cuerpo)
    .catch(error => { aviso(`No se guardó: ${error.message}`); return null; })
    .finally(recargarEstado);
}

async function recargarEstado() {
  try { APP.estado = completarEstado(await pedir("GET", rutaEspacio("estado"))); } catch (e) { return; }
  if (!ocupado()) refrescar();
}
