// Pruebas de la presentación del reporte (mvp/js/logica/presentacion.js): textos con reglas y lectura de lo que redacta el asistente.
// Correr: node --test pruebas/
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const raiz = new URL("../mvp/js/", import.meta.url);
const contexto = vm.createContext({CATALOGO: {lideres: {}, actividades: []}});
for (const archivo of ["logica/fechas.js", "logica/periodicidad.js", "logica/ausencias.js", "logica/ejecuciones.js", "logica/indicadores.js",
  "interfaz/formatos.js", "logica/lecturas.js", "logica/presentacion.js"])
  vm.runInContext(readFileSync(new URL(archivo, raiz), "utf8"), contexto, {filename: archivo});
const {textosPorReglas, leerRedaccion} = vm.runInContext("({textosPorReglas, leerRedaccion})", contexto);

const META = 0.95;
const grupo = (nombre, aTiempo, tarde = 0, sinCumplir = 0) => {
  const g = {clave: nombre, nombre, "A tiempo": aTiempo, "Tarde": tarde, "Sin cumplir": sinCumplir};
  return {...g, pct: aTiempo / (aTiempo + tarde + sinCumplir)};
};
const ejecuciones = (n, resultado, nivel = null) => Array.from({length: n}, () => ({resultado, nivel}));

test("reglas: frente a la meta y al periodo anterior, el ramo más bajo y lo sin cumplir que llegó a dirección", () => {
  const lista = [...ejecuciones(17, "A tiempo"), ...ejecuciones(2, "Tarde"), ...ejecuciones(1, "Sin cumplir", "Dirección")];
  const conteo = {"A tiempo": 17, "Tarde": 2, "Sin cumplir": 1};
  const graficas = [{titulo: "Cumplimiento por ramo", grupos: [grupo("Vida", 0, 0, 1), grupo("Salud", 5, 1, 0), grupo("Autos", 12, 1, 0)]},
    {titulo: "Cumplimiento por responsable", grupos: [grupo("Ana Ruiz", 6, 1, 1)]}];
  const t = textosPorReglas(lista, conteo, 0.85, 0.9, META, graficas);
  assert.equal(t.mensajes[0], "85% a tiempo de 20 ejecuciones: 10 puntos por debajo de la meta de 95%; baja 5 puntos frente al periodo anterior.");
  assert.match(t.mensajes[1], /^El ramo más bajo es Salud: 83,3% a tiempo \(5 de 6\)\.$/, "Vida tiene una sola ejecución: no se nombra");
  assert.equal(t.mensajes[2], "1 ejecución sigue sin cumplir; 1 ya llegó a la Dirección.");
  assert.equal(t.recomendaciones[0], "Cerrar la ejecución sin cumplir (ver Pendientes).");
  assert.ok(t.recomendaciones.some(r => r.includes("Ana Ruiz")));
  assert.ok(t.recomendaciones.some(r => r.startsWith("Revisar las 2 cumplidas tarde")));
});

test("reglas: periodo que cumple la meta, sin nada pendiente", () => {
  const t = textosPorReglas(ejecuciones(10, "A tiempo"), {"A tiempo": 10, "Tarde": 0, "Sin cumplir": 0}, 1, null, META,
    [{titulo: "Cumplimiento por ramo", grupos: [grupo("Autos", 10)]}]);
  assert.equal(t.mensajes[0], "100% a tiempo de 10 ejecuciones: cumple la meta de 95%.");
  assert.equal(t.mensajes[1], "Ningún ramo con datos suficientes queda por debajo de la meta.");
  assert.equal(t.mensajes[2], "Todo lo exigible se cumplió a tiempo.");
  assert.deepEqual(Array.from(t.recomendaciones), ["Mantener el seguimiento: el periodo cumple la meta."]);
});

test("reglas: sin ejecuciones en el periodo lo dice y no recomienda nada", () => {
  const t = textosPorReglas([], {"A tiempo": 0, "Tarde": 0, "Sin cumplir": 0}, null, null, META, []);
  assert.equal(t.mensajes.length, 1);
  assert.match(t.mensajes[0], /No hay ejecuciones/);
  assert.equal(t.recomendaciones.length, 0);
});

test("asistente: lee el JSON aunque venga en un bloque de código o con texto alrededor", () => {
  const r = leerRedaccion('Aquí va:\n```json\n{"mensajes": ["Uno.", " Dos. ", ""], "recomendaciones": ["Revisar A001."]}\n```');
  assert.deepEqual(JSON.parse(JSON.stringify(r)), {mensajes: ["Uno.", "Dos."], recomendaciones: ["Revisar A001."]});
});

test("asistente: sin JSON válido o con listas vacías no se usa (quedan los textos con reglas)", () => {
  assert.equal(leerRedaccion(""), null);
  assert.equal(leerRedaccion("No puedo ayudarte con eso."), null);
  assert.equal(leerRedaccion('{"mensajes": ["Uno."], "recomendaciones": []}'), null);
  assert.equal(leerRedaccion('{"mensajes": ["Uno."], "recomendaciones": ['), null);
});
