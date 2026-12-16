// Pruebas de las reglas de la pantalla (mvp/js/logica): días hábiles y festivos de Colombia, vencimientos de cada periodicidad,
// cambios de fechas por tramos, escalamiento y quién responde en una ausencia. Son las mismas reglas con las que el servidor
// arma los correos (Envio/MotorCorreos.cs), así que se cargan igual: los archivos tal cual, en un contexto aparte.
// Correr: node --test pruebas/
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const raiz = new URL("../mvp/js/", import.meta.url);
const contexto = vm.createContext({CATALOGO: {lideres: {}, actividades: []}});
for (const archivo of ["logica/fechas.js", "logica/periodicidad.js", "logica/ausencias.js", "logica/ejecuciones.js"])
  vm.runInContext(readFileSync(new URL(archivo, raiz), "utf8"), contexto, {filename: archivo});
const js = codigo => vm.runInContext(codigo, contexto);
const {esHabil, sumarDiasHabiles, habilesEntre, ventanasActividad, encargadosDe, ejecuciones, iso} =
  js("({esHabil, sumarDiasHabiles, habilesEntre, ventanasActividad, encargadosDe, ejecuciones, iso})");

const dia = texto => new Date(`${texto}T00:00`);
const estadoBase = (extra = {}) => ({ajustes: {}, cumplimientos: {}, escalamiento: {lider: 1, direccion: 3}, ausencias: [], devoluciones: {}, ...extra});
const actividad = (regla, extra = {}) => ({id: "T001", coordinacion: "Operativa", responsables: ["Ana"], backup: "", regla, ...extra});
/** vencimientos (aaaa-mm-dd) de la actividad en el mes (mes 1-12) */
const vencimientos = (act, anio, mes, estado = estadoBase(), hoy = dia("2030-01-01")) =>
  Array.from(ventanasActividad(estado, act, anio, mes - 1, hoy), v => iso(v.vence)); // copia: el arreglo viene del otro contexto

test("festivos de Colombia y fines de semana no son hábiles", () => {
  assert.equal(esHabil(dia("2026-12-08")), false, "Inmaculada Concepción");
  assert.equal(esHabil(dia("2026-12-25")), false, "Navidad");
  assert.equal(esHabil(dia("2027-01-11")), false, "Reyes, trasladado al lunes (Ley Emiliani)");
  assert.equal(esHabil(dia("2026-12-12")), false, "sábado");
  assert.equal(esHabil(dia("2026-12-09")), true);
});

test("sumar y contar días hábiles salta festivos", () => {
  assert.equal(iso(sumarDiasHabiles(dia("2026-12-07"), 1)), "2026-12-09");
  assert.equal(habilesEntre(dia("2026-12-07"), dia("2026-12-10")), 2);
  assert.equal(habilesEntre(dia("2026-12-24"), dia("2026-12-28")), 1);
});

test("mensual: vence el día pedido o el hábil anterior", () => {
  assert.deepEqual(vencimientos(actividad({tipo: "mensual", desde: 5, hasta: 15}), 2026, 12), ["2026-12-15"]);
  assert.deepEqual(vencimientos(actividad({tipo: "mensual", desde: 1, hasta: 31}), 2027, 1), ["2027-01-29"], "el 31 es domingo");
  assert.deepEqual(vencimientos(actividad({tipo: "mensual", desde: 1, hasta: 31}), 2027, 2), ["2027-02-26"], "febrero no tiene 31");
});

test("mensual en días hábiles: el n-ésimo hábil del mes", () => {
  assert.deepEqual(vencimientos(actividad({tipo: "mensual", desde: 1, hasta: 3, habil: true}), 2026, 12), ["2026-12-03"]);
  assert.deepEqual(vencimientos(actividad({tipo: "mensual", desde: 1, hasta: 2, habil: true}), 2027, 1), ["2027-01-05"], "el 1 de enero es festivo");
});

test("semanal: cada día pedido y, si es festivo, el hábil anterior", () => {
  assert.equal(vencimientos(actividad({tipo: "semanal", dias: [1, 3]}), 2026, 12).length, 9);
  assert.ok(vencimientos(actividad({tipo: "semanal", dias: [1]}), 2027, 1).includes("2027-01-08"), "el lunes 11 es festivo: vence el viernes 8");
});

test("quincenal y anual", () => {
  assert.deepEqual(vencimientos(actividad({tipo: "quincenal"}), 2026, 12), ["2026-12-15", "2026-12-31"]);
  assert.deepEqual(vencimientos(actividad({tipo: "quincenal", cortes: [[1, 15], [16, 30]]}), 2026, 11), ["2026-11-13", "2026-11-30"], "el 15 de noviembre es domingo");
  assert.deepEqual(vencimientos(actividad({tipo: "anual", mes: 2}), 2027, 3), ["2027-03-31"]);
  assert.deepEqual(vencimientos(actividad({tipo: "anual", mes: 2}), 2027, 4), []);
});

test("diaria: solo días hábiles y hasta hoy", () => {
  const v = vencimientos(actividad({tipo: "diario"}), 2026, 12, estadoBase(), dia("2026-12-10"));
  assert.deepEqual(v, ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07", "2026-12-09", "2026-12-10"]);
});

test("un cambio de fechas rige desde su día y lo anterior sigue con la regla de antes", () => {
  const act = actividad({tipo: "semanal", dias: [1]}, {reglasAnteriores: [{hasta: "2026-12-16", regla: {tipo: "mensual", desde: 1, hasta: 10}}]});
  assert.deepEqual(vencimientos(act, 2026, 12), ["2026-12-10", "2026-12-21", "2026-12-28"]);
});

test("vigente desde su creación y hasta su baja", () => {
  const act = actividad({tipo: "semanal", dias: [1, 3]}, {vigenteDesde: "2026-12-12", baja: "2026-12-24"});
  assert.deepEqual(vencimientos(act, 2026, 12), ["2026-12-14", "2026-12-16", "2026-12-21", "2026-12-23"]);
});

/** la ejecución de la actividad que vence esa fecha, evaluada a "hoy" */
function ejecucion(estado, act, vence, hoy) {
  contexto.CATALOGO = {lideres: {Operativa: "Lía"}, actividades: [act]};
  return ejecuciones(estado, dia(vence.slice(0, 8) + "01"), dia(vence), dia(hoy)).find(e => iso(e.vence) === vence);
}

test("escalamiento: a la líder después de 1 hábil de atraso y a la dirección después de 3", () => {
  const act = actividad({tipo: "mensual", desde: 1, hasta: 1});
  const e = hoy => ejecucion(estadoBase(), act, "2026-12-01", hoy);
  assert.equal(e("2026-12-01").estado, "Vence hoy");
  assert.equal(e("2026-12-02").nivel, "Analista");
  assert.equal(e("2026-12-03").nivel, "Líder");
  assert.equal(e("2026-12-04").nivel, "Líder");
  assert.equal(e("2026-12-07").nivel, "Dirección", "el 8 es festivo, pero el 7 ya suma 4 hábiles");
  assert.equal(e("2026-12-07").resultado, "Sin cumplir");
});

test("el escalamiento propio de la actividad gana sobre el general", () => {
  const act = actividad({tipo: "mensual", desde: 1, hasta: 1});
  const estado = estadoBase({ajustes: {T001: {escalamiento: {lider: 5, direccion: 10}}}});
  assert.equal(ejecucion(estado, act, "2026-12-01", "2026-12-07").nivel, "Analista");
});

test("cumplida a tiempo, tarde y por revisar (cuenta la fecha en que se aprueba)", () => {
  const act = actividad({tipo: "mensual", desde: 1, hasta: 1});
  const con = marca => ejecucion(estadoBase({cumplimientos: {"T001|2026-12-01": marca}}), act, "2026-12-01", "2026-12-10");
  assert.equal(con({fecha: "2026-12-01T15:00:00"}).resultado, "A tiempo");
  assert.equal(con({fecha: "2026-12-03T10:00:00"}).resultado, "Tarde");
  assert.equal(con({fecha: "2026-12-01T10:00:00", revision: {fecha: "2026-12-04T10:00:00"}}).resultado, "Tarde", "se marcó a tiempo pero se aprobó tarde");
  const porRevisar = con({fecha: "2026-12-01T10:00:00", porRevisar: true});
  assert.equal(porRevisar.estado, "Por revisar");
  assert.equal(porRevisar.resultado, "Sin cumplir");
});

test("en una ausencia responde el backup; sin backup o ausente, la líder o su reemplazo", () => {
  contexto.CATALOGO = {lideres: {Operativa: "Lía"}, actividades: []};
  const ausente = (persona, reemplazo) => ({persona, tipo: "Vacaciones", desde: "2026-12-01", hasta: "2026-12-31", ...(reemplazo ? {reemplazo} : {})});
  const quien = (estado, act) => encargadosDe(estado, act, dia("2026-12-15")).encargados[0];
  const act = actividad({tipo: "mensual", desde: 1, hasta: 15}, {backup: "Bea"});
  assert.equal(quien(estadoBase(), act), "Ana");
  assert.equal(quien(estadoBase({ausencias: [ausente("Ana")]}), act), "Bea");
  assert.equal(quien(estadoBase({ausencias: [ausente("Ana"), ausente("Bea")]}), act), "Lía");
  assert.equal(quien(estadoBase({ausencias: [ausente("Ana"), ausente("Bea"), ausente("Lía", "Ceci")]}), act), "Ceci");
  const conDos = actividad({tipo: "mensual", desde: 1, hasta: 15}, {responsables: ["Ana", "Dora"]});
  assert.equal(quien(estadoBase({ausencias: [ausente("Ana")]}), conDos), "Dora", "si queda otro responsable, sigue con ella");
});

test("con servidor, lo que venció antes de empezar a usar la herramienta no se exige", () => {
  const act = actividad({tipo: "mensual", desde: 1, hasta: 1});
  assert.equal(ejecucion(estadoBase({inicio: "2026-12-02"}), act, "2026-12-01", "2026-12-10"), undefined);
});
