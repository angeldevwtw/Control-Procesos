/* Consultas de la sesión: actividades y ejecuciones visibles para el usuario (en caché por refresco), resumen por actividad y filtro del listado. */
"use strict";

/* el espacio en uso (País › Grupo empresarial › Empresa › Proyecto) y la filial que hace cada actividad:
   la que se defina en la app o la del archivo de fechas; si no, "Por definir" */
const NIVELES_CONTEXTO = [["pais", "País"], ["grupo", "Grupo empresarial"], ["empresa", "Empresa"], ["proyecto", "Proyecto"]];
const rutaContexto = (ctx = CATALOGO.contexto || {}) => NIVELES_CONTEXTO.map(([k]) => ctx[k]).filter(Boolean);
const SIN_FILIAL = "Por definir";
const filialDe = act => APP.estado?.ajustes?.[act.id]?.filial || act.filial || "";
const nombreFilial = act => filialDe(act) || SIN_FILIAL;
const opcionesFilial = lista => [...(CATALOGO.filiales || []), ...(lista.some(a => !filialDe(a)) ? [SIN_FILIAL] : [])];

function actividadesVisibles() {
  return APP.cache.actividades ??= CATALOGO.actividades.filter(a => veActividad(APP.usuario, a));
}

/* todas las ejecuciones visibles: historia completa más el mes siguiente; incluye las que le reasignaron al usuario por una ausencia */
function ejecucionesVisibles() {
  if (!APP.cache.ejecuciones) {
    const visibles = new Set(actividadesVisibles().map(a => a.id));
    APP.cache.ejecuciones = ejecuciones(APP.estado, inicioMes(APP.ahora, 1 - MESES_HISTORIA), inicioMes(APP.ahora, 1), APP.ahora)
      .filter(e => visibles.has(e.act.id) || e.encargados.includes(APP.usuario.nombre));
  }
  return APP.cache.ejecuciones;
}

const ejecucionesDelMes = (desfase = 0) => {
  const mes = iso(inicioMes(APP.ahora, desfase)).slice(0, 7);
  return ejecucionesVisibles().filter(e => e.mes === mes);
};

/* resumen por actividad: última ejecución, la siguiente y su cumplimiento reciente */
function resumenActividad(act) {
  APP.cache.resumen ??= new Map();
  if (APP.cache.resumen.has(act.id)) return APP.cache.resumen.get(act.id);
  if (!APP.cache.porActividad) {
    APP.cache.porActividad = new Map();
    for (const e of ejecucionesVisibles()) (APP.cache.porActividad.get(e.act.id) || APP.cache.porActividad.set(e.act.id, []).get(e.act.id)).push(e);
  }
  const propias = APP.cache.porActividad.get(act.id) || [];
  const exigibles = propias.filter(e => e.exigible);
  const hechas = propias.filter(e => e.cumplimiento).sort((a, b) => new Date(b.cumplimiento.fecha) - new Date(a.cumplimiento.fecha));
  const vencidas = propias.filter(e => e.estado === "Vencida");
  const proxima = propias.filter(e => !e.cumplimiento && e.estado !== "Vencida").sort((a, b) => a.vence - b.vence)[0];
  const recientes = exigibles.filter(e => habilesEntre(e.vence, APP.ahora) <= 66);
  const r = {
    propias, exigibles, ultima: hechas[0], proxima, vencidas,
    pct: recientes.length ? recientes.filter(e => e.resultado === "A tiempo").length / recientes.length : null,
    situacion: vencidas.length ? "Con atraso" : proxima && ["Vence hoy", "Por vencer"].includes(proxima.estado) ? "Por vencer" : propias.length ? "Al día" : "Sin programar",
    peorNivel: vencidas.reduce((m, e) => Math.max(m, NIVELES.indexOf(e.nivel)), -1),
  };
  APP.cache.resumen.set(act.id, r);
  return r;
}

/* criticidad de la actividad: la que defina el líder en la app o la del check list */
const CRITICIDADES = ["Alta", "Media", "Baja"];
const criticidadDe = act => APP.estado.ajustes[act.id]?.criticidad || act.criticidad || "";

/* banderas que la dirección define (regulatoria, SOX…) y se ponen a cada actividad; el objetivo es del proceso (Ramo › Proceso) */
const banderasDe = act => act.banderas || [];
const banderaInfo = nombre => (CATALOGO.banderas || []).find(b => b.nombre === nombre);
const hayBanderas = () => (CATALOGO.banderas || []).length > 0;
const objetivoDe = act => CATALOGO.objetivos?.[`${act.ramo} › ${act.proceso}`] || act.objetivo || "";
const chipsBanderas = act => banderasDe(act).map(n => [" ", conAyuda(etiqueta(n, banderaInfo(n)?.color || "info"), banderaInfo(n)?.descripcion || "Bandera")]);

/* filtros comunes de Agenda, Alertas y Calendario sobre una ejecución */
const pasaFiltros = (e, f) => (!f.ramo || e.act.ramo === f.ramo) && (!f.proceso || e.act.proceso === f.proceso)
  && (!f.responsable || aCargoDe(e, f.responsable)) && (!f.coordinacion || e.act.coordinacion === f.coordinacion) && (!f.filial || nombreFilial(e.act) === f.filial) && (!f.bandera || banderasDe(e.act).includes(f.bandera)) && coincideTexto(e.act, f.buscar);

/* procesos para el filtro: los del ramo elegido, o todos */
const procesosDe = (lista, ramo) => [...new Set(lista.filter(x => !ramo || (x.act || x).ramo === ramo).map(x => (x.act || x).proceso))].sort();

const SITUACIONES = ["Con atraso", "Por vencer", "Al día", "Sin programar"];

/* búsqueda de texto sobre ramo, proceso, actividad y responsables */
const coincideTexto = (act, texto) => !texto || [act.ramo, act.proceso, act.actividad, filialDe(act), ...act.responsables, ...banderasDe(act)].join(" ").toLowerCase().includes(texto.toLowerCase());

function filtrarActividades(f) {
  const texto = f.buscar.toLowerCase();
  return actividadesVisibles().filter(a => (!f.coordinacion || a.coordinacion === f.coordinacion) && (!f.filial || nombreFilial(a) === f.filial) && (!f.bandera || banderasDe(a).includes(f.bandera)) && (!f.ramo || a.ramo === f.ramo) && (!f.proceso || a.proceso === f.proceso)
    && (!f.periodicidad || reglaDe(APP.estado, a).tipo === f.periodicidad) && (!f.responsable || a.responsables.includes(f.responsable))
    && (!f.situacion || resumenActividad(a).situacion === f.situacion)
    && coincideTexto(a, texto));
}
