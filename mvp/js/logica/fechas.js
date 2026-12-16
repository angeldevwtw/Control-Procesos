/* Fechas y días hábiles de Colombia: festivos, conteo de hábiles entre fechas y saltos hábiles. */
"use strict";

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* festivos de Colombia de cada año: fijos, los que la Ley Emiliani pasa al lunes siguiente y los que dependen de la Pascua */
function domingoPascua(anio) {
  const a = anio % 19, b = Math.floor(anio / 100), c = anio % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(anio, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
function festivosDelAnio(anio) {
  const lista = [];
  const fijo = (mes, dia, nombre) => lista.push([new Date(anio, mes, dia), nombre]);
  const alLunes = (mes, dia, nombre) => { const d = new Date(anio, mes, dia); d.setDate(d.getDate() + (8 - d.getDay()) % 7); lista.push([d, nombre]); };
  const pascua = (dias, nombre) => { const d = domingoPascua(anio); d.setDate(d.getDate() + dias); lista.push([d, nombre]); };
  fijo(0, 1, "Año Nuevo"); alLunes(0, 6, "Reyes Magos"); alLunes(2, 19, "San José");
  pascua(-3, "Jueves Santo"); pascua(-2, "Viernes Santo"); fijo(4, 1, "Día del Trabajo");
  pascua(43, "Ascensión del Señor"); pascua(64, "Corpus Christi"); pascua(71, "Sagrado Corazón");
  alLunes(5, 29, "San Pedro y San Pablo"); fijo(6, 20, "Independencia"); fijo(7, 7, "Batalla de Boyacá");
  alLunes(7, 15, "Asunción de la Virgen"); alLunes(9, 12, "Día de la Raza"); alLunes(10, 1, "Todos los Santos");
  alLunes(10, 11, "Independencia de Cartagena"); fijo(11, 8, "Inmaculada Concepción"); fijo(11, 25, "Navidad");
  return lista;
}

const ANIOS = [2025, 2026, 2027, 2028, 2029];
/* fecha ISO → nombre del festivo */
const FESTIVOS = new Map(ANIOS.flatMap(festivosDelAnio).map(([d, nombre]) => [iso(d), nombre]));

const esHabil = d => d.getDay() % 6 !== 0 && !FESTIVOS.has(iso(d));
const inicioMes = (base, desfase = 0) => new Date(base.getFullYear(), base.getMonth() + desfase, 1);

/* número de días hábiles acumulados hasta cada fecha: restar dos ordinales da los hábiles entre ellas */
const ORDINAL = (() => {
  const mapa = new Map();
  for (let d = new Date(ANIOS[0], 0, 1), n = 0; d.getFullYear() <= ANIOS[ANIOS.length - 1]; d.setDate(d.getDate() + 1)) { if (esHabil(d)) n++; mapa.set(iso(d), n); }
  return mapa;
})();
const habilesEntre = (desde, hasta) => (ORDINAL.get(iso(new Date(hasta))) ?? 0) - (ORDINAL.get(iso(new Date(desde))) ?? 0);

function habilAnterior(fecha) {
  const d = new Date(fecha);
  while (!esHabil(d)) d.setDate(d.getDate() - 1);
  return d;
}
function sumarDiasHabiles(fecha, dias) {
  const d = new Date(fecha);
  while (dias > 0) { d.setDate(d.getDate() + 1); if (esHabil(d)) dias--; }
  return d;
}
