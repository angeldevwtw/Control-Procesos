// Aviso inmediato a la líder cuando le marcan algo que vence hoy o ya venció (interfaz/correos_del_dia.js, avisoAprobacion).
// Se cargan los mismos archivos y en el mismo orden que el servidor (Envio/MotorCorreos.cs).
// Correr: node --test pruebas/
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const raiz = new URL("../mvp/js/", import.meta.url);
const archivos = [
  "datos/espacio.js", "datos/logo_correo.js",
  "logica/fechas.js", "logica/periodicidad.js", "logica/ausencias.js", "logica/ejecuciones.js", "logica/indicadores.js", "logica/roles.js",
  "logica/demo.js", "logica/permisos.js", "logica/consultas.js", "logica/alertas.js", "logica/correos.js", "logica/reportes.js", "logica/controles.js",
  "interfaz/formatos.js", "interfaz/contenido_correo.js", "interfaz/plantilla_correo.js", "interfaz/correo_directivo.js", "interfaz/correos_del_dia.js",
];

// una actividad mensual que vence el 15 de diciembre de 2026 (martes), de Daniela, en la coordinación de Juliana
const catalogo = {
  espacio: "pruebas", contexto: {pais: "Colombia", grupo: "G", empresa: "E", proyecto: "P"}, filiales: [], lideres: {Operativa: "Juliana Zapata"},
  actividades: [{id: "A001", ramo: "Autos", proceso: "Facturación", actividad: "Revisión de beneficios", periodicidad: "Mensual",
    regla: {tipo: "mensual", desde: 5, hasta: 15}, coordinacion: "Operativa", responsables: ["Daniela Manco"], backup: ""}],
};

const contexto = vm.createContext({});
vm.runInContext("globalThis.window = globalThis;", contexto);
contexto.ESPACIO_PEDIDO = "pruebas";
contexto.ESPACIOS = [catalogo];
for (const archivo of archivos) vm.runInContext(readFileSync(new URL(archivo, raiz), "utf8"), contexto, {filename: archivo});

const marca = (por = "Daniela Manco") => ({fecha: "2026-12-15T10:30:00", por, nota: "Conciliado contra la base", porRevisar: true});
const estado = (cumplimientos, extra = {}) => ({ajustes: {}, cumplimientos, escalamiento: {lider: 1, direccion: 3}, ausencias: [], devoluciones: {},
  correos: {"Juliana Zapata": "juliana@empresa.com", "Laura Medina": "laura@empresa.com"}, ...extra});
const aviso = (est, ahora, vence = "2026-12-15") =>
  JSON.parse(vm.runInContext(`JSON.stringify(avisoAprobacion(${JSON.stringify(est)}, new Date("${ahora}"), {actividad: "A001", vence: "${vence}"}))`, contexto));

test("si vence hoy, le avisa a la líder que aprobándola hoy queda a tiempo", () => {
  const a = aviso(estado({"A001|2026-12-15": marca()}), "2026-12-15T10:31:00");
  assert.equal(a.destinatario, "Juliana Zapata");
  assert.equal(a.correo, "juliana@empresa.com");
  assert.equal(a.rol, "aviso de aprobación");
  assert.match(a.asunto, /Por aprobar: A001 · Revisión de beneficios \(vence hoy\)/);
  assert.match(a.texto, /Si la apruebas hoy queda cumplida a tiempo/);
  assert.match(a.texto, /Conciliado contra la base/);
  assert.match(a.html, /Abrir Control de Procesos/);
});

test("si ya venció, dice el atraso y cuándo escala si no la aprueba", () => {
  const a = aviso(estado({"A001|2026-12-15": marca()}), "2026-12-17T09:00:00");
  assert.match(a.asunto, /lleva 2 días hábiles de atraso/);
  assert.match(a.texto, /escala a la dirección el 21 de dic/);
});

test("lo que vence después no avisa: sale en el reporte diario", () => {
  assert.equal(aviso(estado({"A001|2026-12-15": marca()}), "2026-12-14T09:00:00"), null);
});

test("no avisa si no está por revisar o si la marcó la propia líder", () => {
  assert.equal(aviso(estado({}), "2026-12-15T11:00:00"), null);
  assert.equal(aviso(estado({"A001|2026-12-15": {...marca(), porRevisar: null}}), "2026-12-15T11:00:00"), null);
  assert.equal(aviso(estado({"A001|2026-12-15": marca("Juliana Zapata")}), "2026-12-15T11:00:00"), null);
});

test("con la líder ausente, el aviso va a quien la reemplaza", () => {
  const ausencias = [{id: 1, persona: "Juliana Zapata", tipo: "Vacaciones", desde: "2026-12-14", hasta: "2026-12-18", reemplazo: "Laura Medina"}];
  const a = aviso(estado({"A001|2026-12-15": marca()}, {ausencias}), "2026-12-15T11:00:00");
  assert.equal(a.destinatario, "Laura Medina");
  assert.equal(a.correo, "laura@empresa.com");
});
