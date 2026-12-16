/* Periodicidad de cada actividad: la regla vigente, sus ventanas de cada mes y su descripción. */
"use strict";

const PERIODICIDADES = {diario: "Diaria", semanal: "Semanal", quincenal: "Quincenal", mensual: "Mensual", anual: "Anual", evento: "Por evento"};
const CORTES_QUINCENA = [[1, 15], [16, 31]];
const oracionDe = texto => texto.charAt(0).toUpperCase() + texto.slice(1);

function reglaDe(estado, act) {
  const mes = estado.ajustes[act.id]?.mesAnual;
  return act.regla.tipo === "anual" && mes != null ? {...act.regla, mes} : act.regla;
}

/* las reglas que ha tenido la actividad, cada una con las fechas de vencimiento en que rige [desde, hasta):
   al cambiar las fechas en la aplicación, lo que vencía antes sigue con la regla anterior */
function tramosDe(estado, act) {
  const anteriores = act.reglasAnteriores || [];
  return [...anteriores.map((t, i) => ({regla: t.regla, desde: i ? anteriores[i - 1].hasta : null, hasta: t.hasta})),
    {regla: reglaDe(estado, act), desde: anteriores.length ? anteriores[anteriores.length - 1].hasta : null, hasta: null}];
}

/* las ventanas de una actividad en el mes, cada una con la regla que regía ese día y solo mientras la actividad está vigente
   (desde que se creó en la aplicación y hasta su baja) */
function ventanasActividad(estado, act, anio, mes, hoy) {
  const ventanas = [];
  for (const tramo of tramosDe(estado, act)) for (const ventana of ventanasDelMes(tramo.regla, anio, mes, hoy)) {
    const v = iso(ventana.vence);
    if ((tramo.desde && v < tramo.desde) || (tramo.hasta && v >= tramo.hasta)) continue;
    if ((act.vigenteDesde && v < act.vigenteDesde) || (act.baja && v >= act.baja)) continue;
    ventanas.push(ventana);
  }
  return ventanas;
}

/* los cortes de la regla: [desde, hasta] de cada entrega del mes */
function cortesDe(regla) {
  if (regla.tipo === "quincenal") return regla.cortes || CORTES_QUINCENA;
  return [[regla.desde ?? 1, regla.hasta ?? 31]];
}

/* el día n del mes: calendario (si no es hábil, el hábil anterior) o el n-ésimo día hábil */
function diaDelMes(anio, mes, n, habil) {
  if (!habil) return new Date(anio, mes, Math.min(n, new Date(anio, mes + 1, 0).getDate()));
  for (let d = new Date(anio, mes, 1), k = 0; d.getMonth() === mes; d.setDate(d.getDate() + 1)) if (esHabil(d) && ++k === n) return d;
  return habilAnterior(new Date(anio, mes + 1, 0));
}

function ventanasDelMes(regla, anio, mes, hoy) {
  const ultimo = new Date(anio, mes + 1, 0).getDate();
  const dia = n => new Date(anio, mes, Math.min(n, ultimo));
  const ventanas = [];
  if (regla.tipo === "diario") {
    for (let n = 1; n <= ultimo; n++) {
      const d = dia(n);
      if (esHabil(d) && iso(d) <= iso(hoy)) ventanas.push({inicio: d, vence: d});
    }
  } else if (regla.tipo === "semanal") {
    for (let n = 1; n <= ultimo; n++) {
      const d = dia(n);
      if (!regla.dias.includes(d.getDay())) continue;
      const vence = habilAnterior(d), inicio = new Date(vence);
      inicio.setDate(inicio.getDate() - (regla.dias.length > 1 ? 1 : 4));
      ventanas.push({inicio, vence});
    }
  } else if (regla.tipo === "quincenal" || regla.tipo === "mensual" || (regla.tipo === "anual" && regla.mes === mes)) {
    for (const [desde, hasta] of cortesDe(regla)) {
      const vence = habilAnterior(diaDelMes(anio, mes, hasta, regla.habil)), inicio = diaDelMes(anio, mes, desde, regla.habil);
      ventanas.push({inicio: inicio > vence ? new Date(vence) : inicio, vence});
    }
  }
  return ventanas;
}

const diaTexto = (n, habil) => habil ? `${n}.º día hábil` : n >= 31 ? "fin de mes" : `${n}`;

/* cuándo abre y cuándo vence cada ejecución: la ventana de cumplimiento */
function describirVentana(regla) {
  const corte = ([desde, hasta]) => regla.habil ? `abre el ${diaTexto(desde, true)} y vence el ${diaTexto(hasta, true)}`
    : `abre el ${desde} y vence ${hasta >= 31 ? "el último día hábil del mes" : `el ${hasta} (si no es hábil, el hábil anterior)`}`;
  switch (regla.tipo) {
    case "diario": return "Se hace y vence el mismo día hábil";
    case "semanal": return regla.dias.length > 1 ? "Abre el día hábil anterior y vence el día que toca" : "Abre 4 días antes y vence el día que toca";
    case "quincenal": return regla.cortes ? oracionDe(cortesDe(regla).map(corte).join("; la 2ª ")) + (regla.cortes.length === 1 ? " (falta la 2ª entrega)" : "")
      : "Del 1 al 15 y del 16 a fin de mes; vence el último día hábil de cada quincena";
    case "mensual": return oracionDe(corte(cortesDe(regla)[0]));
    case "anual": return regla.mes == null ? "Por definir el mes" : regla.hasta ? `En el mes: ${corte(cortesDe(regla)[0])}` : "Todo el mes; vence el último día hábil";
    default: return "Sin ventana fija: se marca cuando ocurre";
  }
}

function describirRegla(regla) {
  const dias = {1: "lunes", 2: "martes", 3: "miércoles", 4: "jueves", 5: "viernes"};
  const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const rango = ([desde, hasta]) => regla.habil ? `${desde > 1 ? `del ${diaTexto(desde, true)} ` : ""}a más tardar el ${diaTexto(hasta, true)}`
    : desde === 1 && hasta >= 31 ? "a fin de mes" : desde === 1 ? `a más tardar el ${hasta}` : `del ${desde} al ${diaTexto(hasta)}`;
  switch (regla.tipo) {
    case "diario": return "Todos los días hábiles";
    case "semanal": return "Cada " + regla.dias.map(d => dias[d]).join(" y ");
    case "quincenal": return regla.cortes ? oracionDe(cortesDe(regla).map(rango).join(" y ")) + (regla.cortes.length === 1 ? " · 2ª quincena por definir" : "") : "Vence el 15 y a fin de mes";
    case "mensual": return rango(cortesDe(regla)[0]) === "a fin de mes" ? "Vence a fin de mes" : oracionDe(rango(cortesDe(regla)[0])) + " de cada mes";
    case "anual": return regla.mes != null ? `Cada año en ${meses[regla.mes]}${regla.hasta ? `, ${rango(cortesDe(regla)[0])}` : ""}` : "Anual · mes por definir";
    default: return "Cuando ocurre el evento";
  }
}
