/* Ejecuciones: cada fecha en que una actividad debe hacerse, su resultado, atraso y nivel de escalamiento. */
"use strict";

const MESES_HISTORIA = 6;

const NIVELES = ["Analista", "Líder", "Dirección"];

/* "Sin cumplir": venció y no se ha marcado o la líder no ha aprobado la marca */
const RESULTADOS = ["A tiempo", "Tarde", "Sin cumplir"];

/* los estados de una ejecución: "Por revisar" es que quien la hace ya la marcó y falta que la líder la apruebe;
   solo con la aprobación queda "Cumplida", y el resultado (a tiempo o tarde) se mide con la fecha de la aprobación */
const ESTADOS_EJECUCION = ["Vencida", "Vence hoy", "Próxima a vencer", "Por revisar", "Cumplida"];

/* la marca cuenta como cumplida el día en que se aprobó; las de antes del doble check, el día en que se marcaron */
const fechaAprobacion = marca => marca.revision?.fecha ?? marca.fecha;

const umbrales = (estado, act) => ({...estado.escalamiento, ...(estado.ajustes[act.id]?.escalamiento || {})});

function nivelPorAtraso(atraso, u) {
  if (atraso > u.direccion) return "Dirección";
  if (atraso > u.lider) return "Líder";
  return "Analista";
}

function evaluar(estado, ej, hoy) {
  const c = ej.cumplimiento, h = iso(hoy), v = iso(ej.vence);
  const u = umbrales(estado, ej.act);
  if (c) {
    const atraso = Math.max(0, habilesEntre(ej.vence, new Date(c.fecha)));
    return {estado: "Cumplida", resultado: atraso ? "Tarde" : "A tiempo", atraso,
      nivel: atraso ? nivelPorAtraso(atraso, u) : null, exigible: v <= h};
  }
  const porRevisar = ej.porRevisar ? "Por revisar" : null;
  if (h > v) {
    const atraso = habilesEntre(ej.vence, hoy);
    return {estado: porRevisar || "Vencida", resultado: "Sin cumplir", atraso, nivel: nivelPorAtraso(atraso, u), exigible: true};
  }
  const base = {resultado: null, atraso: 0, nivel: null, exigible: false};
  return {...base, estado: porRevisar || (v === h ? "Vence hoy" : "Próxima a vencer")};
}

/* fecha en que una ejecución vencida llegó (o llegará) a cada nivel */
function fechasEscalamiento(estado, ej) {
  const u = umbrales(estado, ej.act);
  return {Analista: sumarDiasHabiles(ej.vence, 1), "Líder": sumarDiasHabiles(ej.vence, u.lider + 1), "Dirección": sumarDiasHabiles(ej.vence, u.direccion + 1)};
}

function ejecuciones(estado, desde, hasta, hoy) {
  const lista = [];
  for (let m = new Date(desde); m <= hasta; m = inicioMes(m, 1)) {
    for (const act of CATALOGO.actividades) {
      for (const {inicio, vence} of ventanasActividad(estado, act, m.getFullYear(), m.getMonth(), hoy)) {
        /* con servidor, lo que venció antes de empezar a usar la herramienta no se exige */
        if (estado.inicio && iso(vence) < estado.inicio) continue;
        const id = `${act.id}|${iso(vence)}`;
        const marca = estado.cumplimientos[id], aprobada = marca && !marca.porRevisar;
        const ej = {id, act, inicio, vence, mes: iso(m).slice(0, 7), ...encargadosDe(estado, act, vence),
          cumplimiento: aprobada ? {...marca, fecha: fechaAprobacion(marca), marcada: marca.fecha} : undefined,
          porRevisar: marca?.porRevisar ? marca : null, devoluciones: estado.devoluciones?.[id] || []};
        lista.push(Object.assign(ej, evaluar(estado, ej, hoy)));
      }
    }
  }
  return lista;
}

/* días hábiles entre el vencimiento y la marca: negativo si se cumplió antes, null si no se ha marcado */
const margenCumplimiento = ej => ej.cumplimiento ? habilesEntre(ej.vence, new Date(ej.cumplimiento.fecha)) : null;

/* cada nivel con la fecha en que le llega la alerta y si esta ejecución alcanzó a llegarle */
function recorridoEscalamiento(estado, ej) {
  const fechas = fechasEscalamiento(estado, ej), tope = ej.nivel ? NIVELES.indexOf(ej.nivel) : -1;
  return NIVELES.map((nivel, i) => ({nivel, fecha: fechas[nivel], alcanzado: i <= tope}));
}
