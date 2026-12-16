/* Qué ve y qué puede marcar cada usuario según su rol. */
"use strict";

function veActividad(u, act) {
  if (puede(u, "ver_todo")) return true;
  if (puede(u, "ver_coordinacion")) return act.coordinacion === u.coordinacion;
  return act.responsables.includes(u.nombre);
}
const aCargoDe = (ej, nombre) => ej.act.responsables.includes(nombre) || ej.encargados.includes(nombre);
const puedeMarcar = (u, ej) => !ej.cumplimiento && !ej.porRevisar && iso(ej.inicio) <= iso(APP.ahora)
  && (aCargoDe(ej, u.nombre) || (puede(u, "marcar_equipo") && veActividad(u, ej.act)));

/* doble check: la líder de la coordinación (o su reemplazo) aprueba lo que marcan los demás; la dirección también puede.
   Nadie aprueba lo que marcó: lo de la líder lo aprueba la dirección */
const revisaHoy = (u, act) => puede(u, "ver_todo") || liderDe(APP.estado, act.coordinacion, iso(APP.ahora)) === u.nombre;
const puedeRevisar = (u, ej) => Boolean(ej.porRevisar) && ej.porRevisar.por !== u.nombre && revisaHoy(u, ej.act);
/* lo que espera la revisión de cada quien: la líder, lo de su coordinación; la dirección, lo que marcó la líder o ya escaló a dirección */
function leTocaRevisar(u, ej) {
  if (!puedeRevisar(u, ej)) return false;
  const lider = liderDe(APP.estado, ej.act.coordinacion, iso(APP.ahora));
  return lider === u.nombre || !lider || ej.porRevisar.por === lider || ej.nivel === "Dirección";
}
/* la marca de quien revisa no espera revisión, salvo que sea de sus propias actividades */
const marcaAprobada = (u, ej) => revisaHoy(u, ej.act) && !ej.act.responsables.includes(u.nombre);
/* el líder y la dirección registran ausencias de su equipo; el analista, las suyas */
const puedeRegistrarAusencia = (u, persona) => persona === u.nombre || (puede(u, "configurar") && (!u.coordinacion || coordinacionDe(persona) === u.coordinacion));
const esAnalista = u => puede(u, "ver_propias");
