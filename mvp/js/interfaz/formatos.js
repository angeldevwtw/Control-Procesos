/* Formatos de fechas, números, porcentajes y días hábiles para mostrar en pantalla. */
"use strict";

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/* fechas armadas a mano y no con toLocaleDateString: el servidor ejecuta este mismo código para los correos
   y su motor de JavaScript no escribe las fechas igual que el navegador */
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const dosDigitos = n => String(n).padStart(2, "0");
const fmtFecha = d => { const x = new Date(d); return `${x.getDate()} de ${MESES_CORTOS[x.getMonth()]}`; };
const fmtFechaLarga = d => oracion(`${DIAS_CORTOS[new Date(d).getDay()]}, ${fmtFecha(d)}`);
const fmtFechaHora = d => { const x = new Date(d); return `${fmtFecha(x)}, ${dosDigitos(x.getHours())}:${dosDigitos(x.getMinutes())}`; };
const fmtMes = clave => { const [a, m] = clave.split("-"); return `${MESES_CORTOS[m - 1]} ${a.slice(2)}`; };
const fmtMesLargo = clave => { const [a, m] = clave.split("-"); return `${MESES_LARGOS[m - 1]} de ${a}`; };
/* "del 1 al 9 de dic", "del 20 de nov al 9 de dic", "el 9 de dic"; con el año si no es el actual */
function fmtRango(desde, hasta) {
  const d = new Date(`${desde}T00:00`), h = new Date(`${hasta}T00:00`), anio = x => x.getFullYear() !== (globalThis.APP?.ahora || new Date()).getFullYear() ? ` de ${x.getFullYear()}` : "";
  if (desde === hasta) return `el ${fmtFecha(d)}${anio(d)}`;
  const mismoMes = desde.slice(0, 7) === hasta.slice(0, 7);
  return `del ${mismoMes ? d.getDate() : fmtFecha(d) + (desde.slice(0, 4) !== hasta.slice(0, 4) ? anio(d) : "")} al ${fmtFecha(h)}${anio(h)}`;
}
const fmtNum = n => Math.round(n).toLocaleString("es-CO");
const fmtPct = (v, dec = 1) => v == null || isNaN(v) ? "–" : `${(v * 100).toLocaleString("es-CO", {maximumFractionDigits: dec})}%`;
const fmtDias = n => `${n.toLocaleString("es-CO", {maximumFractionDigits: 1})} ${n === 1 ? "día hábil" : "días hábiles"}`;

const oracion = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const plural = (n, uno, varios) => `${fmtNum(n)} ${n === 1 ? uno : varios}`;
