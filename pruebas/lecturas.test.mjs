// Pruebas de las lecturas bajo las gráficas (mvp/js/logica/lecturas.js): frases armadas con reglas a partir de las cifras.
// Se cargan los archivos tal cual, en un contexto aparte, como en reglas.test.mjs.
// Correr: node --test pruebas/
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const raiz = new URL("../mvp/js/", import.meta.url);
const contexto = vm.createContext({CATALOGO: {lideres: {}, actividades: []}});
for (const archivo of ["logica/fechas.js", "logica/periodicidad.js", "logica/ausencias.js", "logica/ejecuciones.js", "logica/indicadores.js",
  "interfaz/formatos.js", "logica/lecturas.js"])
  vm.runInContext(readFileSync(new URL(archivo, raiz), "utf8"), contexto, {filename: archivo});
const {lecturaMeses, lecturaBarras, lecturaComposicion, lecturaCalor, datosGrafico} =
  vm.runInContext("({lecturaMeses, lecturaBarras, lecturaComposicion, lecturaCalor, datosGrafico})", contexto);

const META = 0.9;
const grupo = (nombre, aTiempo, tarde = 0, sinCumplir = 0, clave = nombre) => ({clave, nombre, "A tiempo": aTiempo, "Tarde": tarde, "Sin cumplir": sinCumplir});
const texto = frases => Array.from(frases).join(" ");

test("meses: el último mes frente a la meta y al anterior, el mejor y el peor", () => {
  const meses = [grupo("octubre de 2026", 18, 2, 0, "2026-10"), grupo("noviembre de 2026", 16, 2, 2, "2026-11"), grupo("diciembre de 2026", 19, 1, 0, "2026-12")];
  const t = texto(lecturaMeses(meses, META, "2026-12"));
  assert.match(t, /^Diciembre de 2026 \(en curso\): 95% a tiempo de 20 ejecuciones, cumple la meta; sube 15 puntos frente a noviembre de 2026\./);
  assert.match(t, /el mejor mes fue diciembre de 2026 \(95%\) y el más bajo noviembre de 2026 \(80%\)/);
  assert.match(t, /1 de 3 meses quedaron por debajo de la meta/);
});

test("meses: sin datos no hay lectura y los meses vacíos no cuentan", () => {
  assert.equal(lecturaMeses([], META, "2026-12").length, 0);
  const t = texto(lecturaMeses([grupo("noviembre de 2026", 8, 0, 2, "2026-11"), grupo("diciembre de 2026", 0, 0, 0, "2026-12")], META, "2026-12"));
  assert.match(t, /^Noviembre de 2026: 80% a tiempo de 10 ejecuciones, 10 puntos por debajo de la meta\./, "diciembre no tiene datos: se lee noviembre, sin '(en curso)'");
  assert.match(t, /tiene 2 ejecuciones sin cumplir/);
});

test("barras: cuántos quedan bajo la meta, el más bajo con datos suficientes y dónde se concentra lo sin cumplir", () => {
  const filas = [grupo("Vida", 0, 0, 1), grupo("Salud", 6, 1, 5), grupo("Autos", 19, 1, 0), grupo("Hogar", 10, 0, 0)];
  const t = texto(lecturaBarras(filas, META, {uno: "ramo", varios: "ramos"}));
  assert.match(t, /^2 de 4 ramos quedan por debajo de la meta de 90%\./);
  assert.match(t, /Lo más bajo: Salud, 50% a tiempo de 12 ejecuciones, con 5 sin cumplir\./, "Vida tiene una sola ejecución: no se nombra como la más baja");
  assert.match(t, /Salud concentra 83% de lo sin cumplir \(5 de 6\)/);
});

test("barras: todos cumplen, uno solo y concordancia", () => {
  assert.match(texto(lecturaBarras([grupo("Mensual", 10), grupo("Semanal", 9, 1)], META, {uno: "periodicidad", varios: "periodicidades", femenino: true})),
    /^Las 2 periodicidades cumplen la meta de 90%\./);
  assert.match(texto(lecturaBarras([grupo("Operativa", 8, 2)], META, {uno: "coordinación", varios: "coordinaciones", femenino: true})),
    /^Solo hay una coordinación: Operativa, con 80% a tiempo de 10 ejecuciones; 10 puntos por debajo de la meta\.$/);
});

test("composición y mapa de calor", () => {
  const t = texto(lecturaComposicion({"A tiempo": 15, "Tarde": 3, "Sin cumplir": 2}, META));
  assert.match(t, /^De 20 ejecuciones, 75% se cumplió a tiempo, 15% tarde y 10% sigue sin cumplir; 15 puntos por debajo de la meta\./);
  assert.match(t, /2 ejecuciones vencidas no se han marcado o espera la aprobación/);

  const filas = [{clave: "Vida", nombre: "Vida"}, {clave: "Autos", nombre: "Autos"}];
  const columnas = [{clave: "2026-11", nombre: "noviembre de 2026"}, {clave: "2026-12", nombre: "diciembre de 2026"}];
  const celdas = {"Vida|2026-11": grupo("", 5, 5), "Vida|2026-12": grupo("", 7, 3), "Autos|2026-11": grupo("", 10), "Autos|2026-12": grupo("", 9, 1)};
  const c = texto(lecturaCalor(filas, columnas, (f, col) => celdas[`${f.clave}|${col.clave}`] || {}, META));
  assert.match(c, /Vida quedó por debajo de la meta en 2 de 2 meses con datos\./);
  assert.match(c, /1 de 2 ramos cumplieron la meta en todos los meses con datos\./);
  assert.match(c, /La celda más baja es Vida en noviembre de 2026: 50% a tiempo de 10 ejecuciones\./);
});

test("datos para el asistente: solo grupos con datos, con % redondeado y la meta", () => {
  const d = datosGrafico("barras por ramo", "Mes actual", META, [grupo("Vida", 2, 1, 0), grupo("Hogar", 0)]);
  assert.equal(d.meta_pct, 90);
  assert.equal(d.grupos.length, 1);
  assert.deepEqual({...d.grupos[0]}, {nombre: "Vida", evaluadas: 3, a_tiempo: 2, tarde: 1, sin_cumplir: 0, pct_a_tiempo: 66.7});
});
