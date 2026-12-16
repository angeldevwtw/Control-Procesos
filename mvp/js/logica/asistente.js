/* Asistente: consultas sobre lo que el usuario puede ver (mismos permisos de la app) y respuestas por reglas.
   Las mismas consultas son las herramientas del modelo (asistente_modelo.js), así reglas y modelo dicen las mismas cifras.
   Un solo asistente con tres modos: cada uno cambia las instrucciones, las consultas que usa y cómo contesta por reglas. */
"use strict";

const MODOS_ASISTENTE = {
  conversar: {nombre: "Conversar", descripcion: "Pregúntame por tus atrasos, lo que vence, el cumplimiento o una actividad por su código.",
    placeholder: "Pregunta sobre tus procesos…"},
  redactar: {nombre: "Redactar", descripcion: "Te armo borradores listos para enviar con las cifras de la herramienta: resúmenes, recordatorios al equipo o mensajes a tu líder.",
    placeholder: "¿Qué quieres redactar?"},
  analizar: {nombre: "Analizar", descripcion: "Te digo cómo vas frente a la meta, dónde se concentran los atrasos y qué revisar primero.",
    placeholder: "¿Qué quieres analizar?"},
};

const sinTildes = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const pctRedondo = v => v == null ? null : Math.round(v * 1000) / 10;

const resumenEjecucion = e => ({actividad: e.act.id, ramo: e.act.ramo, proceso: e.act.proceso, responsables: e.act.responsables,
  vence: iso(e.vence), atraso_dias_habiles: e.atraso, nivel: e.nivel, estado: e.estado});

const fichaActividad = a => ({id: a.id, ramo: a.ramo, proceso: a.proceso, actividad: a.actividad, periodicidad: a.periodicidad,
  responsables: a.responsables, coordinacion: a.coordinacion, filial: nombreFilial(a), situacion: resumenActividad(a).situacion});

/* periodos de "pendientes": fechas de vencimiento que cubre cada uno */
const PERIODOS_PENDIENTES = {hoy: "hoy y los próximos dos días hábiles", manana: "mañana", esta_semana: "lo que queda de esta semana", proxima_semana: "la próxima semana"};

function ventanaPeriodo(periodo, hoy = APP.ahora) {
  const lunes = d => { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
  const masDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  if (periodo === "manana") { const d = sumarDiasHabiles(hoy, 1); return [d, d]; }
  if (periodo === "esta_semana") return [hoy, masDias(lunes(hoy), 4)];
  if (periodo === "proxima_semana") { const l = masDias(lunes(hoy), 7); return [l, masDias(l, 4)]; }
  return [hoy, sumarDiasHabiles(hoy, 2)];
}

const periodoDe = t => /proxima semana|semana que viene|siguiente semana|otra semana/.test(t) ? "proxima_semana"
  : /\bsemana\b/.test(t) ? "esta_semana" : /\bmanana\b/.test(t) ? "manana" : "hoy";

/* ---------- consultas: devuelven datos, no texto ---------- */
const CONSULTAS = {
  atrasos(u) {
    const {vencidas} = alertasDe(u);
    return {total: vencidas.length, por_nivel: Object.fromEntries(NIVELES.map(n => [n, vencidas.filter(e => e.nivel === n).length])),
      mayor_atraso_primero: vencidas.slice(0, 15).map(resumenEjecucion)};
  },

  /* lo que vence sin marcar en un periodo, agrupado por actividad (una diaria vence varias veces en una semana) */
  pendientes(u, {periodo = "hoy"} = {}) {
    if (!PERIODOS_PENDIENTES[periodo]) periodo = "hoy";
    const [desde, hasta] = ventanaPeriodo(periodo).map(iso);
    const abiertas = ejecucionesVisibles().filter(e => !e.cumplimiento && e.estado !== "Vencida" && iso(e.vence) >= desde && iso(e.vence) <= hasta)
      .sort((a, b) => a.vence - b.vence);
    const porActividad = new Map();
    const entrada = act => porActividad.get(act.id) || porActividad.set(act.id, {actividad: act.id, ramo: act.ramo, proceso: act.proceso,
      responsables: act.responsables, periodicidad: act.periodicidad, fechas: []}).get(act.id);
    for (const e of abiertas) entrada(e.act).fechas.push(iso(e.vence));
    /* las diarias solo se generan hasta hoy (para no llenar la Agenda): sus días hábiles futuros se agregan aquí */
    const hoy = iso(APP.ahora), futuros = [];
    for (let d = new Date(desde + "T12:00"); iso(d) <= hasta; d.setDate(d.getDate() + 1)) if (esHabil(d) && iso(d) > hoy) futuros.push(iso(d));
    if (futuros.length) for (const act of actividadesVisibles().filter(a => reglaDe(APP.estado, a).tipo === "diario")) entrada(act).fechas.push(...futuros);
    const actividades = [...porActividad.values()];
    return {periodo: PERIODOS_PENDIENTES[periodo], desde, hasta, hoy, ejecuciones: actividades.reduce((s, a) => s + a.fechas.length, 0), actividades};
  },

  cumplimiento(u, {mes = "actual"} = {}) {
    const desfase = mes === "anterior" ? -1 : 0, g = contarResultados(ejecucionesDelMes(desfase));
    return {mes: iso(inicioMes(APP.ahora, desfase)).slice(0, 7), a_tiempo: g["A tiempo"], tarde: g.Tarde, sin_marcar: g["Sin cumplir"],
      exigibles: totalDe(g), pct_a_tiempo: pctRedondo(pctATiempo(g)), meta_pct: pctRedondo(APP.estado.meta)};
  },

  ranking(u) {
    if (esAnalista(u)) return {error: "Esta consulta es solo para líderes y dirección."};
    const porPersona = new Map();
    for (const e of alertasDe(u).vencidas) for (const r of e.act.responsables) (porPersona.get(r) || porPersona.set(r, []).get(r)).push(e);
    return {vencidas_por_responsable: [...porPersona].map(([responsable, lista]) => ({
      responsable, coordinacion: coordinacionDe(responsable), vencidas: lista.length,
      atraso_min_dias_habiles: Math.min(...lista.map(e => e.atraso)), atraso_max_dias_habiles: Math.max(...lista.map(e => e.atraso)),
      vencida_mas_antigua: iso(new Date(Math.min(...lista.map(e => e.vence)))),
      por_nivel: Object.fromEntries(NIVELES.map(n => [n, lista.filter(e => e.nivel === n).length]).filter(([, c]) => c)),
    })).sort((a, b) => b.vencidas - a.vencidas || b.atraso_max_dias_habiles - a.atraso_max_dias_habiles)};
  },

  buscar(u, {texto = ""} = {}) {
    const palabras = sinTildes(texto).split(/\W+/).filter(p => p.length > 2);
    const encontradas = actividadesVisibles().filter(a => palabras.length && palabras.every(p =>
      sinTildes([a.id, a.ramo, a.proceso, a.actividad, ...a.responsables].join(" ")).includes(p)));
    return {total: encontradas.length, actividades: encontradas.slice(0, 10).map(fichaActividad)};
  },

  detalle(u, {id = ""} = {}) {
    const act = actividadesVisibles().find(a => a.id === String(id).toUpperCase());
    if (!act) return {error: `La actividad ${id} no existe o el usuario no la puede ver.`};
    const r = resumenActividad(act);
    return {...fichaActividad(act), espacio: rutaContexto().join(" › "), insumo: act.insumo, entregable: act.entregable, aseguradora: act.aseguradora || null,
      fecha_entrega: describirRegla(reglaDe(APP.estado, act)), fecha_por_confirmar: !!act.fechaPorConfirmar,
      riesgos_si_no_se_hace: act.riesgos || null, obligacion_wtw: act.obligacion || null, factores_que_la_impiden: act.factores || null,
      ultima_marca: r.ultima ? {fecha: r.ultima.cumplimiento.fecha.slice(0, 10), por: r.ultima.cumplimiento.por} : null,
      proximo_vencimiento: r.proxima ? iso(r.proxima.vence) : null, vencidas_sin_marcar: r.vencidas.length,
      pct_a_tiempo_ultimos_3_meses: pctRedondo(r.pct)};
  },

  /* cumplimiento del mes partido por una dimensión, de menor a mayor % a tiempo: para ver dónde se concentra */
  desglose(u, {por = "ramo", mes = "actual"} = {}) {
    if (!DESGLOSES[por]) por = "ramo";
    const lista = ejecucionesDelMes(mes === "anterior" ? -1 : 0).filter(e => e.exigible);
    const grupos = agruparPor(lista, VALOR_DIMENSION[por]).map(g => ({...g, nombre: DESGLOSES[por](g.clave)})).sort((a, b) => a.pct - b.pct);
    return {mes: iso(inicioMes(APP.ahora, mes === "anterior" ? -1 : 0)).slice(0, 7), por, meta_pct: pctRedondo(APP.estado.meta), grupos: grupos.slice(0, 25).map(filaDatos)};
  },

  /* la gráfica desde la que se abrió el chat (Preguntar): lo mismo que se ve en pantalla, ya filtrado por el rol */
  grafica(u, args, ctx) {
    const g = ctx?.grafica;
    return g ? {grafica: g.titulo, ...g.datos, lectura: g.lectura} : {error: "No hay una gráfica abierta en esta conversación."};
  },

  /* a quién le llegó cada vencida: el nivel alcanzado, quiénes fueron notificados, desde cuándo y cuándo sube al siguiente nivel */
  escalamiento(u) {
    const {vencidas} = alertasDe(u);
    const detalle = vencidas.map(e => {
      const recorrido = recorridoEscalamiento(APP.estado, e), actual = recorrido.filter(r => r.alcanzado).pop(), siguiente = recorrido.find(r => !r.alcanzado);
      return {...resumenEjecucion(e), notificados: destinatariosAlerta(e).copia, en_nivel_desde: iso(actual.fecha),
        proximo_nivel: siguiente ? {nivel: siguiente.nivel, fecha: iso(siguiente.fecha)} : null};
    });
    const por = n => detalle.filter(d => d.nivel === n);
    return {total_vencidas: vencidas.length, lider: u.coordinacion ? CATALOGO.lideres[u.coordinacion] : null,
      umbral_lider_dias: APP.estado.escalamiento.lider, umbral_direccion_dias: APP.estado.escalamiento.direccion,
      en_direccion: por("Dirección").slice(0, 15), en_lider: por("Líder").slice(0, 15), solo_analista: por("Analista").slice(0, 15),
      conteo: {Dirección: por("Dirección").length, Líder: por("Líder").length, Analista: por("Analista").length}};
  },

  /* actividades que el usuario tiene a cargo (analista) o que ve (líder y dirección), por periodicidad y ramo */
  a_cargo(u) {
    const lista = actividadesVisibles().filter(a => !esAnalista(u) || a.responsables.includes(u.nombre));
    /* la periodicidad del check list es texto libre ("mensual - primera semana", "dia a dia"); se agrupa por el tipo de regla de la app */
    const tipo = a => PERIODICIDADES[reglaDe(APP.estado, a).tipo];
    const contar = clave => Object.entries(lista.reduce((m, a) => { const k = clave(a); m[k] = (m[k] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
    return {total: lista.length, alcance: esAnalista(u) ? "a cargo del usuario" : u.coordinacion ? `de la coordinación ${u.coordinacion}` : "de todas las coordinaciones",
      por_periodicidad: Object.fromEntries(contar(tipo)), por_ramo: Object.fromEntries(contar(a => a.ramo)), por_filial: Object.fromEntries(contar(nombreFilial)),
      actividades: lista.slice(0, 40).map(a => ({...fichaActividad(a), tipo: tipo(a), regla: describirRegla(reglaDe(APP.estado, a))}))};
  },

  /* una persona: rol, coordinación, líder, actividades a cargo y lo vencido a nivel del usuario. Mismos permisos de la app:
     dirección ve a todos, el líder a su coordinación y el analista solo a sí mismo y a su líder */
  persona(u, {nombre = ""} = {}) {
    const p = personaEn(nombre);
    if (!p) return {error: `No encontré a "${nombre}" entre los usuarios.`};
    const liderDeU = u.rol === "analista" ? CATALOGO.lideres[u.coordinacion] : null;
    const visible = puede(u, "ver_todo") || p.nombre === u.nombre || p.nombre === liderDeU || (u.rol === "lider" && p.coordinacion === u.coordinacion);
    if (!visible) return {error: `${p.nombre} no está dentro de lo que el usuario puede ver.`};
    const base = {nombre: p.nombre, rol: ROLES[p.rol].nombre, coordinacion: p.coordinacion};
    if (p.rol === "lider") return {...base, reporta_a: "Dirección de Operaciones",
      equipo: APP.usuarios.filter(x => x.rol === "analista" && x.coordinacion === p.coordinacion).map(x => x.nombre)};
    const vencidas = alertasDe(u).vencidas.filter(e => e.act.responsables.includes(p.nombre));
    return {...base, lider: CATALOGO.lideres[p.coordinacion],
      actividades_a_cargo: actividadesVisibles().filter(a => a.responsables.includes(p.nombre)).length,
      vencidas_a_nivel_del_usuario: vencidas.length,
      atraso_min_dias_habiles: vencidas.length ? Math.min(...vencidas.map(e => e.atraso)) : null,
      atraso_max_dias_habiles: vencidas.length ? Math.max(...vencidas.map(e => e.atraso)) : null};
  },

  /* ausencias registradas en el Calendario (vacaciones, incapacidad, permiso) de hoy en adelante, con quién recibe las tareas.
     Mismos permisos de la app: dirección ve a todos, el líder a su coordinación y el analista las suyas y las que le pasan tareas */
  ausencias(u, {nombre = ""} = {}) {
    const hoy = iso(APP.ahora), p = nombre ? personaEn(nombre) : null;
    if (nombre && !p) return {error: `No encontré a "${nombre}" entre los usuarios.`};
    if (p && esAnalista(u) && p.nombre !== u.nombre && !(APP.estado.ausencias || []).some(a => a.persona === p.nombre && pasesDeAusencia(APP.estado, a).some(r => r.a === u.nombre)))
      return {error: `Como analista solo ves tus ausencias y las de quien te pasa tareas; las de ${p.nombre} las ve tu líder.`};
    const coordinacion = n => APP.usuarios.find(x => x.nombre === n)?.coordinacion;
    const lista = (APP.estado.ausencias || []).filter(a => a.hasta >= hoy && (!p || a.persona === p.nombre))
      .map(a => ({a, pases: pasesDeAusencia(APP.estado, a)}))
      .filter(({a, pases}) => puede(u, "ver_todo") || a.persona === u.nombre || pases.some(r => r.a === u.nombre)
        || (u.rol === "lider" && coordinacion(a.persona) === u.coordinacion))
      .sort((x, y) => x.a.desde.localeCompare(y.a.desde));
    const ficha = ({a, pases}) => ({persona: a.persona, tipo: a.tipo, desde: a.desde, hasta: a.hasta, en_curso: a.desde <= hoy,
      tareas_pasan_a: pases.map(r => ({persona: r.a, como: r.aBackup ? "backup" : "líder", actividades: r.actividades.map(x => x.act.id), vencimientos: r.veces})),
      quedan_con_el_usuario: pases.some(r => r.a === u.nombre)});
    return {hoy, persona: p?.nombre || null, en_curso: lista.filter(x => x.a.desde <= hoy).map(ficha), proximas: lista.filter(x => x.a.desde > hoy).map(ficha)};
  },
};

/* dimensiones de consultar_desglose y cómo se muestra cada valor */
const DESGLOSES = {ramo: v => v, proceso: v => v, responsable: v => v, coordinacion: v => v, periodicidad: v => PERIODICIDADES[v] || v};

/* persona nombrada en un texto: nombre completo, nombre de pila o apellido que no se repita; gana la que aparece primero */
function personaEn(texto) {
  const t = ` ${sinTildes(texto)} `, personas = APP.usuarios.filter(x => x.rol !== "direccion");
  const apellidos = personas.flatMap(x => sinTildes(x.nombre).split(" ").slice(1));
  const posicion = x => {
    const partes = sinTildes(x.nombre).split(" ");
    const candidatos = [partes.join(" "), partes[0], ...partes.slice(1).filter(a => apellidos.filter(b => b === a).length === 1)];
    const lugares = candidatos.map(c => t.search(new RegExp(`\\b${c}\\b`))).filter(i => i >= 0);
    return lugares.length ? Math.min(...lugares) : -1;
  };
  return personas.map(x => [x, posicion(x)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
}

/* ---------- respuestas por reglas: palabras clave → consulta → texto ---------- */
const PALABRAS_AUSENCIA = ["vacacion", "ausen", "incapacid", "permiso", "licencia", "quien falta", "no vino", "reemplaz", "quien cubre", "quien queda", "fuera de la oficina"];
const INTENCIONES = [
  {id: "escalamiento", palabras: ["superior", "notific", "avisad", "se ha alertado", "han alertado", "les llego", "le llego", "le ha llegado", "les ha llegado",
    "a quien", "escalado a", "escalaron", "escalamiento", "jefes", "se entero", "se enteraron", "sabe mi", "saben mis", "ya sabe", "ya saben"]},
  {id: "ranking", palabras: ["quien", "quienes", "responsable", "ranking", "mas atrasad", "peor", "rango"]},
  {id: "atrasos", palabras: ["vencid", "atras", "alerta", "escalad", "sin marcar", "incumpl"]},
  {id: "cumplimiento", palabras: ["cumplimiento", "porcentaje", "meta", "a tiempo", "indicador", "%"]},
  {id: "resumen", palabras: ["resumen", "resume", "como vamos", "como va", "estado general", "informe", "direccion"]},
  {id: "a_cargo", palabras: ["tareas", "mis actividades", "actividades tengo", "a cargo", "que hago", "mis procesos", "mis funciones", "cuantas actividades"]},
  {id: "hoy", palabras: ["hoy", "pendiente", "por vencer", "agenda", "que tengo", "que me toca", "manana", "semana", "proxim", "vence"]},
  {id: "ayuda", palabras: ["ayuda", "que puedes", "que sabes", "hola", "buenas", "como funciona"]},
];

/* palabras de una pregunta que sigue la anterior ("y sus rangos?", "¿y de esos?") */
const SEGUIMIENTO = /^(y|e)\b|\b(sus|su|esos|esas|ellos|ellas|estos|estas|eso|mas detalle|detalle|rangos?|cuantos|cuantas)\b/;

const PREGUNTA_PERSONA = /\b(mi|su) (lider|jefe|jefa|coordinador|coordinadora|coordinacion)\b/;

function intencionDe(pregunta, anterior, {grafica} = {}) {
  const t = sinTildes(pregunta);
  if (/\ba\d{3}\b/.test(t)) return "actividad";
  if (PALABRAS_AUSENCIA.some(p => t.includes(p))) return "ausencias";
  /* "¿mi líder ya sabe?" o "¿se le avisó a mi jefe?" preguntan por el escalamiento, no por la persona */
  if (INTENCIONES.find(i => i.id === "escalamiento").palabras.some(p => t.includes(p))) return "escalamiento";
  if (personaEn(pregunta) || /\bmi (lider|jefe|jefa)\b/.test(t) || (anterior === "persona" && PREGUNTA_PERSONA.test(t))) return "persona";
  /* con una gráfica abierta en el chat, lo demás se responde sobre ella */
  if (grafica) return "grafica";
  let propia = INTENCIONES.find(i => i.palabras.some(p => t.includes(p)))?.id;
  /* "¿qué tareas tengo hoy?" o "tareas pendientes" hablan de lo que vence, no de todo lo que está a cargo */
  if (propia === "a_cargo" && INTENCIONES.find(i => i.id === "hoy").palabras.some(p => t.includes(p))) propia = "hoy";
  if (anterior && SEGUIMIENTO.test(t) && (!propia || propia === "ayuda" || (anterior === "ranking" && /rango/.test(t)))) return anterior;
  return propia || "desconocida";
}

/* lo que cada modo hace con la intención: Analizar responde con el análisis general, Redactar con un borrador */
const A_ANALISIS = new Set(["atrasos", "cumplimiento", "resumen", "desconocida"]);
function intencionEnModo(intencion, modo, pregunta) {
  const t = sinTildes(pregunta);
  if (modo === "analizar") return A_ANALISIS.has(intencion) ? "analisis" : intencion;
  if (modo !== "redactar") return intencion;
  if (intencion === "grafica") return "borrador_grafica";
  if (/vencid|atras|pendient|recordatorio|recordar/.test(t) && ["persona", "atrasos", "ranking", "escalamiento", "hoy", "desconocida"].includes(intencion)) return "recordatorio";
  if (["atrasos", "ranking", "escalamiento", "hoy"].includes(intencion)) return "recordatorio";
  if (["cumplimiento", "resumen", "desconocida"].includes(intencion) || (intencion === "persona" && /resumen|cumplimiento|informe|como voy/.test(t))) return "resumen";
  return intencion;
}

/* intención de una pregunta en su modo, con la última resuelta para contestar seguimientos */
function intencionPregunta(pregunta, historial = [], {modo = "conversar", grafica = null} = {}) {
  const anterior = [...historial].reverse().find(m => m.intencion && m.intencion !== "desconocida")?.intencion;
  return intencionEnModo(intencionDe(pregunta, anterior, {grafica}), modo, pregunta);
}

const cantidad = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const linea = e => `- **${e.actividad}** ${e.ramo} · ${e.proceso} — ${e.responsables.join(", ")}`;
const pctTexto = v => v == null ? "sin datos" : `${v.toLocaleString("es-CO")}%`;

const primerNombreDe = n => n.split(" ")[0];
const firmaDe = u => u.rol === "direccion" ? u.nombre : primerNombreDe(u.nombre);
const NOTA_BORRADOR = "Revísalo antes de enviarlo: las cifras salen de la herramienta y lo que está entre corchetes lo completas tú.";
const NOTA_CAUSAS = "Los datos dicen qué y dónde, no por qué: las causas hay que confirmarlas con el equipo.";

const RESPUESTAS = {
  ayuda: (u, pregunta, historial, ctx = {}) => ctx.modo === "redactar" ? {texto: `Hola, ${primerNombreDe(u.nombre)}. En este modo te armo borradores con las cifras de la herramienta:\n\n`
    + (esAnalista(u) ? "- **Mensaje a tu líder** sobre lo que tienes vencido\n- **Resumen de tu cumplimiento** del mes\n"
      : "- **Resumen para dirección** del cumplimiento del mes\n- **Recordatorio al equipo** de lo vencido, o a una persona: *recordatorio a Daniela*\n")
    + "- **Un párrafo sobre una gráfica**: usa *Preguntar* en Inicio o Reportes\n\nSiempre es un borrador: revísalo antes de enviarlo."}
    : ctx.modo === "analizar" ? {texto: `Hola, ${primerNombreDe(u.nombre)}. En este modo te digo:\n\n- **Qué pasa**: el cumplimiento frente a la meta y al mes anterior\n`
      + "- **Dónde se concentra**: los ramos y periodicidades por debajo de la meta" + (esAnalista(u) ? "\n" : " y quién acumula lo vencido\n")
      + "- **Qué revisar** primero en la herramienta\n\nPregunta, por ejemplo, *¿cómo vamos frente a la meta?*"}
    : RESPUESTAS.ayudaConversar(u),

  ayudaConversar: u => ({texto: `Hola, ${u.nombre.split(" ")[0]}. Respondo con los procesos que tú puedes ver en la herramienta. Por ahora sé contestar:\n\n`
    + "- **Atrasos**: qué está vencido y a qué nivel escaló\n- **Pendientes**: lo que vence hoy, mañana, esta semana o la próxima\n"
    + `- **Actividades**: ${esAnalista(u) ? "las que tienes a cargo" : "cuántas ves y de qué ramos"}\n`
    + "- **Cumplimiento**: el porcentaje a tiempo del mes frente a la meta\n"
    + (esAnalista(u) ? "- **Tu líder**: pregunta \"¿quién es mi líder?\"\n"
      : "- **Responsables**: quién acumula más atrasos\n- **Una persona**: su líder, su coordinación y sus vencidas, por ejemplo *¿quién es la líder de Daniela?*\n- **Resumen**: un párrafo listo para enviar a dirección\n")
    + "- **Una actividad**: escribe su código, por ejemplo *A016*"}),

  atrasos(u) {
    const d = CONSULTAS.atrasos(u);
    if (!d.total) return {texto: "No hay nada vencido a tu nivel. Todo lo exigible está marcado."};
    const niveles = Object.entries(d.por_nivel).filter(([, n]) => n).map(([n, c]) => `${c} en ${n}`).join(", ");
    return {texto: `Tienes **${cantidad(d.total, "ejecución vencida", "ejecuciones vencidas")}** sin marcar (${niveles}). Las de mayor atraso:\n\n`
      + d.mayor_atraso_primero.slice(0, 5).map(e => `${linea(e)} · venció el ${fmtFecha(e.vence + "T12:00")}, ${cantidad(e.atraso_dias_habiles, "día hábil", "días hábiles")} de atraso`).join("\n")
      + (d.total > 5 ? `\n\nY ${d.total - 5} más en la pantalla de Alertas.` : "")};
  },

  hoy(u, pregunta) {
    const periodo = periodoDe(sinTildes(pregunta)), d = CONSULTAS.pendientes(u, {periodo});
    if (periodo === "hoy") {
      const hoy = d.actividades.filter(a => a.fechas[0] === d.hoy), pronto = d.actividades.filter(a => a.fechas[0] !== d.hoy);
      if (!d.actividades.length) return {texto: "No tienes nada que venza hoy ni en los próximos dos días hábiles."};
      return {texto: (hoy.length ? `**Vence hoy (${hoy.length})**\n\n${hoy.slice(0, 8).map(linea).join("\n")}\n\n` : "Hoy no vence nada. ")
        + (pronto.length ? `**En los próximos dos días hábiles (${pronto.length})**\n\n${pronto.slice(0, 8).map(linea).join("\n")}` : "")};
    }
    const rango = `${fmtFecha(d.desde + "T12:00")}${d.desde === d.hasta ? "" : ` al ${fmtFecha(d.hasta + "T12:00")}`}`;
    if (!d.actividades.length) return {texto: `Para ${d.periodo} (${rango}) no tienes nada pendiente por vencer.`};
    const veces = a => a.fechas.length === 1 ? `vence el ${fmtFecha(a.fechas[0] + "T12:00")}`
      : a.periodicidad === "Diario" ? `todos los días hábiles (${a.fechas.length})` : `${a.fechas.length} veces`;
    return {texto: `**${oracion(d.periodo)} (${rango})**: ${cantidad(d.actividades.length, "actividad", "actividades")}, `
      + `${cantidad(d.ejecuciones, "vencimiento", "vencimientos")} en total.\n\n`
      + d.actividades.slice(0, 10).map(a => `${linea(a)} · ${veces(a)}`).join("\n")
      + (d.actividades.length > 10 ? `\n\nY ${d.actividades.length - 10} más en la Agenda.` : "")};
  },

  escalamiento(u) {
    const d = CONSULTAS.escalamiento(u), f = x => fmtFecha(x + "T12:00");
    if (!d.total_vencidas) return {texto: "No tienes nada vencido, así que no se ha escalado nada a nadie."};
    const desde = e => `${linea(e)} · venció el ${f(e.vence)}, ahí desde el ${f(e.en_nivel_desde)}`;
    const partes = [];
    if (esAnalista(u)) {
      const arriba = d.conteo["Líder"] + d.conteo["Dirección"];
      partes.push(arriba ? `De tus ${d.total_vencidas} vencidas, **${cantidad(arriba, "ya le llegó a tus superiores", "ya les llegaron a tus superiores")}**:`
        : `Tus ${cantidad(d.total_vencidas, "vencida sigue", "vencidas siguen")} solo contigo; todavía no ha llegado nada a tus superiores.`);
      if (arriba) partes.push(`- **A tu líder (${d.lider})**: ${d.conteo["Líder"]} (le llegan después de ${cantidad(d.umbral_lider_dias, "día hábil", "días hábiles")} de atraso)`
        + `\n- **A la Dirección de Operaciones**: ${d.conteo["Dirección"]}, con tu líder en copia (después de ${d.umbral_direccion_dias} días hábiles)`
        + (d.conteo.Analista ? `\n- **Solo contigo**: ${d.conteo.Analista}` : ""));
    } else {
      partes.push(`Hay **${cantidad(d.total_vencidas, "vencida", "vencidas")}** a tu nivel: ${d.conteo["Dirección"]} ya ${d.conteo["Dirección"] === 1 ? "llegó" : "llegaron"} a la **Dirección de Operaciones**`
        + (u.rol === "lider" ? ` y ${d.conteo["Líder"]} ${d.conteo["Líder"] === 1 ? "está" : "están"} solo contigo.` : "."));
    }
    if (d.en_direccion.length) partes.push(`**Las que están en Dirección**\n\n${d.en_direccion.slice(0, 4).map(desde).join("\n")}`);
    const proximas = [...d.en_lider, ...d.solo_analista].filter(e => e.proximo_nivel).sort((a, b) => a.proximo_nivel.fecha.localeCompare(b.proximo_nivel.fecha));
    if (proximas.length) partes.push(`**Las próximas en subir**\n\n${proximas.slice(0, 3).map(e => `${linea(e)} · llega a ${e.proximo_nivel.nivel === "Líder" ? "tu líder" : "la Dirección"} el ${f(e.proximo_nivel.fecha)}`).join("\n")}`
      + "\n\nSi las marcas antes de esa fecha, ya no suben.");
    return {texto: partes.join("\n\n"), consultas: ["atrasos"]};
  },

  a_cargo(u) {
    const d = CONSULTAS.a_cargo(u);
    if (!d.total) return {texto: "No tienes actividades a cargo en el check list."};
    const enPlural = (p, n) => n === 1 || / /.test(p) ? p : p.endsWith("l") ? `${p}es` : `${p}s`;
    const periodicidades = Object.entries(d.por_periodicidad).map(([p, n]) => `${n} ${enPlural(p.toLowerCase(), n)}`).join(", ");
    if (!esAnalista(u)) return {texto: `Ves **${cantidad(d.total, "actividad", "actividades")}** ${d.alcance} (${periodicidades}).\n\n`
      + "Por ramo:\n\n" + Object.entries(d.por_ramo).slice(0, 8).map(([r, n]) => `- **${r}**: ${n}`).join("\n")
      + (Object.keys(d.por_ramo).length > 8 ? `\n\nY ${Object.keys(d.por_ramo).length - 8} ramos más en Procesos.` : "")
      + (Object.keys(d.por_filial).length > 1 ? "\n\nPor filial:\n\n" + Object.entries(d.por_filial).map(([f, n]) => `- **${f}**: ${n}`).join("\n") : ""), consultas: ["a_cargo"]};
    return {texto: `Tienes **${cantidad(d.total, "actividad", "actividades")}** a cargo (${periodicidades}):\n\n`
      + d.actividades.slice(0, 12).map(a => `- **${a.id}** ${a.ramo} · ${a.proceso} — ${a.regla.toLowerCase()}`).join("\n")
      + (d.total > 12 ? `\n\nY ${d.total - 12} más en Procesos.` : ""), consultas: ["a_cargo"]};
  },

  cumplimiento(u) {
    const a = CONSULTAS.cumplimiento(u), b = CONSULTAS.cumplimiento(u, {mes: "anterior"});
    /* a comienzo de mes puede no haber nada exigible todavía: se dice así y se muestra el cierre del mes anterior */
    if (!a.exigibles) return {texto: `Este mes todavía no tienes ejecuciones exigibles: nada ha vencido desde el 1 de ${fmtMesLargo(a.mes).split(" ")[0]}. `
      + (b.exigibles ? `El mes pasado cerraste en **${pctTexto(b.pct_a_tiempo)} a tiempo** (${b.a_tiempo} de ${b.exigibles}), ${b.pct_a_tiempo >= b.meta_pct ? "cumpliendo" : "por debajo de"} la meta de ${pctTexto(b.meta_pct)}.`
        + `\n\n- Tarde: ${b.tarde}\n- Sin cumplir: ${b.sin_marcar}` : "Tampoco hay datos del mes pasado.")};
    const cambio = a.pct_a_tiempo != null && b.pct_a_tiempo != null ? Math.round((a.pct_a_tiempo - b.pct_a_tiempo) * 10) / 10 : null;
    return {texto: `Este mes vas en **${pctTexto(a.pct_a_tiempo)} a tiempo** (${a.a_tiempo} de ${a.exigibles} ejecuciones exigibles), `
      + `${a.pct_a_tiempo != null && a.pct_a_tiempo >= a.meta_pct ? "por encima" : "por debajo"} de la meta de ${pctTexto(a.meta_pct)}.`
      + (cambio == null ? "" : ` Frente al mes pasado (${pctTexto(b.pct_a_tiempo)}) ${cambio >= 0 ? "subió" : "bajó"} ${pctTexto(Math.abs(cambio))}.`)
      + `\n\n- Tarde: ${a.tarde}\n- Sin cumplir: ${a.sin_marcar}`};
  },

  ranking(u) {
    const d = CONSULTAS.ranking(u);
    if (d.error) return {texto: "Esa consulta es para líderes y dirección. Puedo contarte tus propios atrasos o tu cumplimiento."};
    if (!d.vencidas_por_responsable.length) return {texto: "Nadie tiene ejecuciones vencidas a tu nivel."};
    const rango = r => r.atraso_min_dias_habiles === r.atraso_max_dias_habiles ? `${cantidad(r.atraso_max_dias_habiles, "día hábil", "días hábiles")}`
      : `de ${r.atraso_min_dias_habiles} a ${r.atraso_max_dias_habiles} días hábiles`;
    const niveles = r => Object.entries(r.por_nivel).map(([n, c]) => `${c} en ${n}`).join(", ");
    return {texto: "Responsables con más ejecuciones vencidas a tu nivel, con su rango de atraso:\n\n"
      + d.vencidas_por_responsable.slice(0, 6).map((r, i) => `${i + 1}. **${r.responsable}** (${r.coordinacion}): ${cantidad(r.vencidas, "vencida", "vencidas")}, ${rango(r)} de atraso (${niveles(r)}); la más antigua venció el ${fmtFecha(r.vencida_mas_antigua + "T12:00")}`).join("\n")
      + (d.vencidas_por_responsable.length > 6 ? `\n\nY ${d.vencidas_por_responsable.length - 6} responsables más en Alertas.` : "")};
  },

  resumen(u, pregunta, historial, ctx = {}) {
    if (esAnalista(u)) return ctx.modo === "redactar" ? RESPUESTAS.resumenParaLider(u) : RESPUESTAS.cumplimiento(u);
    const c = CONSULTAS.cumplimiento(u), d = CONSULTAS.atrasos(u), ramos = new Map();
    for (const e of alertasDe(u).vencidas) ramos.set(e.act.ramo, (ramos.get(e.act.ramo) || 0) + 1);
    const ramo = [...ramos].sort((a, b) => b[1] - a[1])[0];
    return {texto: "Borrador para dirección:\n\n"
      + `> En lo corrido del mes, ${u.coordinacion ? `la coordinación ${u.coordinacion} cumple` : "las coordinaciones cumplen"} `
      + `a tiempo el ${pctTexto(c.pct_a_tiempo)} de las actividades exigibles, frente a una meta de ${pctTexto(c.meta_pct)}. `
      + `Hay ${cantidad(d.total, "ejecución vencida", "ejecuciones vencidas")} sin marcar` + (ramo ? `, concentradas principalmente en ${ramo[0]} (${ramo[1]}).` : ".")
      + "\n\nRevísalo antes de enviarlo: las cifras salen de la herramienta, la redacción es automática."};
  },

  /* el analista le cuenta a su líder cómo va: cifras del mes y sus vencidas */
  resumenParaLider(u) {
    const c = CONSULTAS.cumplimiento(u), vencidas = alertasDe(u).vencidas, lider = CATALOGO.lideres[u.coordinacion];
    const cifra = c.exigibles ? `este mes llevo ${pctTexto(c.pct_a_tiempo)} a tiempo (${c.a_tiempo} de ${c.exigibles} ejecuciones), frente a una meta de ${pctTexto(c.meta_pct)}`
      : "este mes todavía no tengo ejecuciones exigibles";
    return {texto: `Borrador para ${lider || "tu líder"}:\n\n> Hola${lider ? `, ${primerNombreDe(lider)}` : ""}:\n> Te cuento que ${cifra}.`
      + (vencidas.length ? `\n> Tengo ${cantidad(vencidas.length, "ejecución vencida", "ejecuciones vencidas")} sin marcar; ${vencidas.length === 1 ? "la" : "las"} tendré al día el [fecha].` : "\n> No tengo nada vencido.")
      + `\n> Gracias,\n> ${firmaDe(u)}\n\n${NOTA_BORRADOR}`, consultas: ["cumplimiento"]};
  },

  /* recordatorio de lo vencido: la líder o la dirección al equipo (o a una persona); el analista, a su líder */
  recordatorio(u, pregunta) {
    const f = x => fmtFecha(x);
    if (esAnalista(u)) {
      const mias = alertasDe(u).vencidas, lider = CATALOGO.lideres[u.coordinacion];
      if (!mias.length) return {texto: "No tienes nada vencido, así que no hace falta avisarle a tu líder. Si quieres, te armo un resumen de tu cumplimiento."};
      return {texto: `Borrador para ${lider || "tu líder"}:\n\n> Hola${lider ? `, ${primerNombreDe(lider)}` : ""}:\n`
        + `> Tengo ${cantidad(mias.length, "ejecución vencida", "ejecuciones vencidas")} sin marcar:\n`
        + mias.slice(0, 6).map(e => `> - ${e.act.id} ${e.act.ramo} · ${e.act.proceso}: venció el ${f(e.vence)}`).join("\n")
        + (mias.length > 6 ? `\n> - y ${mias.length - 6} más` : "")
        + `\n> ${mias.length === 1 ? "La" : "Las"} tendré al día el [fecha]. [Motivo del atraso, si aplica.]\n> Gracias,\n> ${firmaDe(u)}\n\n${NOTA_BORRADOR}`, consultas: ["atrasos"]};
    }
    const p = personaEn(pregunta), todas = alertasDe(u).vencidas;
    const vencidas = p ? todas.filter(e => e.act.responsables.includes(p.nombre)) : todas;
    if (!vencidas.length) return {texto: `No hay vencidas a tu nivel${p ? ` de ${p.nombre}` : ""}, así que no hace falta recordatorio.`};
    let detalle;
    if (p) detalle = vencidas.slice(0, 6).map(e => `> - ${e.act.id} ${e.act.ramo} · ${e.act.proceso}: venció el ${f(e.vence)}`).join("\n") + (vencidas.length > 6 ? `\n> - y ${vencidas.length - 6} más` : "");
    else {
      const porPersona = new Map();
      for (const e of vencidas) for (const r of e.act.responsables) (porPersona.get(r) || porPersona.set(r, []).get(r)).push(e);
      detalle = [...porPersona].sort((a, b) => b[1].length - a[1].length).slice(0, 8)
        .map(([r, l]) => `> - ${r}: ${l.length} (la más antigua venció el ${f(Math.min(...l.map(e => e.vence)))})`).join("\n");
    }
    return {texto: `Borrador para ${p ? p.nombre : "tu equipo"}:\n\n> Hola, ${p ? primerNombreDe(p.nombre) : "equipo"}:\n`
      + `> A hoy ${vencidas.length === 1 ? "hay 1 ejecución vencida" : `hay ${vencidas.length} ejecuciones vencidas`} sin marcar:\n${detalle}\n`
      + `> Por favor ${p ? "márcala" : "márquenla"}${vencidas.length === 1 ? "" : "s"} en la Agenda o ${p ? "cuéntame" : "cuéntenme"} si algo ${p ? "te" : "les"} impide hacerlo.\n> Gracias,\n> ${firmaDe(u)}\n\n${NOTA_BORRADOR}`,
      consultas: ["atrasos"]};
  },

  /* análisis general: qué pasa frente a la meta, dónde se concentra y qué revisar primero */
  analisis(u) {
    let a = CONSULTAS.cumplimiento(u), b = CONSULTAS.cumplimiento(u, {mes: "anterior"}), mes = "actual";
    /* a comienzo de mes se analiza el cierre del anterior */
    if (!a.exigibles && b.exigibles) { a = b; b = null; mes = "anterior"; }
    if (!a.exigibles) return {texto: "Todavía no hay ejecuciones exigibles para analizar, ni este mes ni el anterior."};
    const pp = v => `${Math.abs(Math.round(v * 10) / 10).toLocaleString("es-CO")} puntos`;
    const cambio = b?.pct_a_tiempo != null && b.exigibles ? `; ${a.pct_a_tiempo === b.pct_a_tiempo ? "igual que" : `${pp(a.pct_a_tiempo - b.pct_a_tiempo)} ${a.pct_a_tiempo > b.pct_a_tiempo ? "más" : "menos"} que`} el mes pasado` : "";
    const partes = [`**Qué pasa**\n\n${mes === "actual" ? "Este mes" : `En ${fmtMesLargo(a.mes)} (mes cerrado)`} ${esAnalista(u) ? "vas en" : "el cumplimiento a tiempo es"} `
      + `**${pctTexto(a.pct_a_tiempo)}** (${a.a_tiempo} de ${a.exigibles}), ${a.pct_a_tiempo >= a.meta_pct ? "cumpliendo" : `${pp(a.meta_pct - a.pct_a_tiempo)} por debajo de`} la meta de ${pctTexto(a.meta_pct)}${cambio}. `
      + `Tarde: ${a.tarde}; sin cumplir: ${a.sin_marcar}.`];

    const bajo = g => g.evaluadas >= MIN_EVALUADAS && g.pct_a_tiempo < a.meta_pct;
    const ramos = CONSULTAS.desglose(u, {por: "ramo", mes}).grupos.filter(bajo).slice(0, 3);
    const periodicidad = CONSULTAS.desglose(u, {por: "periodicidad", mes}).grupos.find(bajo);
    const cifra = g => `${pctTexto(g.pct_a_tiempo)} a tiempo (${g.a_tiempo} de ${g.evaluadas}${g.sin_cumplir ? `, ${g.sin_cumplir} sin cumplir` : ""})`;
    const donde = [...ramos.map(g => `- Ramo **${g.nombre}**: ${cifra(g)}`), ...(periodicidad ? [`- Periodicidad **${periodicidad.nombre}**: ${cifra(periodicidad)}`] : [])];
    const vencidas = CONSULTAS.atrasos(u);
    if (!esAnalista(u) && vencidas.total) donde.push(...CONSULTAS.ranking(u).vencidas_por_responsable.slice(0, 2)
      .map(r => `- **${r.responsable}** tiene ${vencidas.total === 1 ? "la única vencida a tu nivel" : `${cantidad(r.vencidas, "vencida", "vencidas")} de las ${vencidas.total} a tu nivel`}`));
    partes.push(`**Dónde se concentra**\n\n${donde.length ? donde.join("\n") : "Ningún ramo ni periodicidad con datos suficientes queda por debajo de la meta."}`);

    const revisar = [];
    const enDireccion = vencidas.por_nivel["Dirección"], una = vencidas.total === 1;
    if (enDireccion && !esAnalista(u)) revisar.push(enDireccion === 1 ? "- La que ya llegó a la Dirección, en **Alertas**" : `- Las ${enDireccion} que ya llegaron a la Dirección, en **Alertas**`);
    if (vencidas.total) revisar.push(esAnalista(u)
      ? (una ? "- Tu vencida en la **Agenda**: al marcarla deja de escalar" : `- Tus ${vencidas.total} vencidas en la **Agenda**: al marcarlas dejan de escalar`)
      : (una ? "- La vencida sin marcar: sigue escalando hasta que se marque" : `- Las ${vencidas.total} vencidas sin marcar: siguen escalando hasta que se marquen`));
    if (ramos[0]) revisar.push(`- El ramo ${ramos[0].nombre} en **Reportes**, filtrado por ramo, para ver qué procesos lo bajan`);
    if (revisar.length) partes.push(`**Qué revisar**\n\n${revisar.join("\n")}`);
    partes.push(NOTA_CAUSAS);
    return {texto: partes.join("\n\n"), consultas: ["cumplimiento", ...(vencidas.total ? ["atrasos"] : [])]};
  },

  /* la gráfica abierta en el chat: su lectura y los grupos bajo la meta */
  grafica(u, pregunta, historial, ctx = {}) {
    const g = ctx.grafica;
    if (!g) return RESPUESTAS.desconocida();
    if (!g.datos.grupos.length) return {texto: `**${g.titulo}** no tiene datos para los filtros elegidos.`};
    const bajos = g.datos.grupos.filter(x => x.pct_a_tiempo != null && x.pct_a_tiempo < g.datos.meta_pct).sort((a, b) => a.pct_a_tiempo - b.pct_a_tiempo);
    return {texto: `**${g.titulo}** · ${g.datos.alcance}\n\n${g.lectura.join(" ")}`
      + (bajos.length && g.datos.grupos.length > 1 ? `\n\n**Por debajo de la meta**\n\n${bajos.slice(0, 5).map(x => `- ${x.nombre}: ${pctTexto(x.pct_a_tiempo)} (${x.a_tiempo} de ${x.evaluadas}${x.sin_cumplir ? `, ${x.sin_cumplir} sin cumplir` : ""})`).join("\n")}`
        + (bajos.length > 5 ? `\n\nY ${bajos.length - 5} más en la gráfica.` : "") : "")
      + `\n\n${NOTA_CAUSAS}`};
  },

  borrador_grafica(u, pregunta, historial, ctx = {}) {
    const g = ctx.grafica;
    if (!g) return RESPUESTAS.resumen(u, pregunta, historial, ctx);
    if (!g.lectura.length) return {texto: `**${g.titulo}** no tiene datos para los filtros elegidos, así que no hay nada que redactar.`};
    return {texto: `Borrador sobre ${g.titulo.toLowerCase()} (${g.datos.alcance}):\n\n> ${g.lectura.join(" ")}\n\nRevísalo antes de enviarlo: las cifras salen de la gráfica, la redacción es automática.`};
  },

  actividad(u, pregunta, historial = []) {
    /* el código va en la pregunta o, si es de seguimiento ("y eso?"), en lo último que se habló */
    const textos = [pregunta, ...[...historial].reverse().map(m => m.texto)];
    const codigo = textos.map(t => sinTildes(t).match(/\ba(\d{3})\b/)).find(Boolean);
    if (!codigo) return {texto: "¿De qué actividad? Escribe su código, por ejemplo A016."};
    const d = CONSULTAS.detalle(u, {id: `A${codigo[1]}`});
    if (d.error) return {texto: "No encontré esa actividad entre las que puedes ver. Revisa el código (por ejemplo A016)."};
    return {texto: `**${d.id} · ${d.ramo} › ${d.proceso}**\n\n${d.actividad}\n\n`
      + `- Filial: ${d.filial}\n- Fecha de entrega: ${d.fecha_entrega}${d.fecha_por_confirmar ? " (por confirmar)" : ""}\n- Responsable: ${d.responsables.join(", ")}\n- Estado: **${d.situacion}**`
      + (d.ultima_marca ? `\n- Última vez marcada: ${d.ultima_marca.fecha} por ${d.ultima_marca.por}` : "")
      + (d.proximo_vencimiento ? `\n- Próximo vencimiento: ${d.proximo_vencimiento}` : "")
      + (d.pct_a_tiempo_ultimos_3_meses != null ? `\n- A tiempo en los últimos 3 meses: ${pctTexto(d.pct_a_tiempo_ultimos_3_meses)}` : "")
      + (d.riesgos_si_no_se_hace ? `\n- Si no se hace: ${d.riesgos_si_no_se_hace}` : ""), actividad: d.id};
  },

  persona(u, pregunta, historial = []) {
    /* la persona va en la pregunta; "mi líder" es la del usuario; en un seguimiento ("y su líder?") es la última nombrada */
    const t = sinTildes(pregunta);
    if (/\bmi (lider|jefe|jefa)\b/.test(t)) return {texto: u.rol === "analista"
      ? `Tu líder es **${CATALOGO.lideres[u.coordinacion]}**, de la coordinación **${u.coordinacion}**.`
      : "Como líder respondes a la **Dirección de Operaciones**."};
    const ambiguas = APP.usuarios.filter(x => x.rol !== "direccion" && sinTildes(x.nombre).split(" ").slice(1).some(a => new RegExp(`\\b${a}\\b`).test(t)));
    if (!personaEn(pregunta) && ambiguas.length > 1) return {texto: `¿A quién te refieres: ${ambiguas.map(x => `**${x.nombre}**`).join(" o ")}?`};
    const textos = [pregunta, ...[...historial].reverse().map(m => m.texto)];
    const nombre = textos.map(personaEn).find(Boolean)?.nombre;
    if (!nombre) return {texto: "¿De quién? Escribe su nombre, por ejemplo Daniela Manco."};
    const d = CONSULTAS.persona(u, {nombre});
    if (d.error) return {texto: `No puedo darte información de esa persona: solo veo ${u.rol === "lider" ? `la coordinación ${u.coordinacion}` : "tus actividades y tu líder"}.`};
    if (d.equipo) return {texto: `**${d.nombre}** es líder de la coordinación **${d.coordinacion}** y responde a la Dirección de Operaciones.\n\n`
      + `Su equipo: ${d.equipo.join(", ")}.`};
    const rango = d.atraso_min_dias_habiles === d.atraso_max_dias_habiles ? cantidad(d.atraso_max_dias_habiles, "día hábil", "días hábiles")
      : `de ${d.atraso_min_dias_habiles} a ${d.atraso_max_dias_habiles} días hábiles`;
    return {texto: `**${d.nombre}** es ${d.rol.toLowerCase()} de la coordinación **${d.coordinacion}**. Su líder es **${d.lider}**.\n\n`
      + `- Actividades a cargo: ${d.actividades_a_cargo}\n`
      + `- Vencidas a tu nivel: ${d.vencidas_a_nivel_del_usuario}${d.vencidas_a_nivel_del_usuario ? ` (${rango} de atraso)` : ""}`,
      consultas: d.vencidas_a_nivel_del_usuario ? ["atrasos"] : []};
  },

  ausencias(u, pregunta) {
    const p = personaEn(pregunta), d = CONSULTAS.ausencias(u, {nombre: p?.nombre || ""});
    if (d.error) return {texto: d.error};
    const f = s => fmtFecha(new Date(`${s}T00:00`));
    const pasa = x => x.tareas_pasan_a.length ? x.tareas_pasan_a.map(r => `${r.persona === u.nombre ? "**ti**" : r.persona} (${r.como}, ${cantidad(r.vencimientos, "vencimiento", "vencimientos")})`).join(", ")
      : null;
    const linea = x => `- **${x.persona}** · ${x.tipo.toLowerCase()} del ${f(x.desde)} al ${f(x.hasta)}` + (pasa(x) ? ` — sus tareas pasan a ${pasa(x)}` : " — no le vence nada en esos días");
    if (!d.en_curso.length && !d.proximas.length && esAnalista(u) && !d.persona) return {texto: "No tienes ausencias registradas ni te pasan tareas de alguien ausente. Las del resto del equipo las ve tu líder.", consultas: ["ausencias"]};
    if (!d.en_curso.length && !d.proximas.length) return {texto: `${d.persona ? `${d.persona} no tiene` : "No hay"} ausencias registradas de hoy en adelante. Se registran en el **Calendario**.`, consultas: ["ausencias"]};
    const partes = [d.en_curso.length ? `**Ausentes hoy**\n\n${d.en_curso.map(linea).join("\n")}` : `${d.persona ? `${d.persona} no está` : esAnalista(u) ? "No estás" : "Nadie está"} ausente hoy.`];
    if (d.proximas.length) partes.push(`**Próximas**\n\n${d.proximas.map(linea).join("\n")}`);
    return {texto: partes.join("\n\n"), consultas: ["ausencias"]};
  },

  desconocida: () => ({texto: "Todavía no sé responder eso con reglas. Contesto sobre atrasos, pendientes, cumplimiento, responsables, ausencias y actividades por código; "
    + "con el modelo activado (Configuración → Asistente) entiendo preguntas más abiertas."}),
};

/* botones de acción según lo que se consultó */
function accionesDe(consultas, u, actividad) {
  const acciones = [];
  if (consultas.has("atrasos") || consultas.has("ranking")) acciones.push({texto: "Ver alertas", vista: "alertas"});
  if (consultas.has("pendientes") && (puede(u, "marcar") || puede(u, "marcar_equipo"))) acciones.push({texto: "Ir a la agenda", vista: "agenda"});
  if (consultas.has("cumplimiento") && puede(u, "reportes")) acciones.push({texto: "Abrir reportes", vista: "reportes"});
  if (consultas.has("a_cargo")) acciones.push({texto: "Ver procesos", vista: "procesos"});
  if (consultas.has("ausencias")) acciones.push({texto: "Ver calendario", vista: "calendario"});
  if (actividad) acciones.push({texto: `Ver trazabilidad de ${actividad}`, actividad});
  return acciones;
}

const CONSULTA_DE = {atrasos: ["atrasos"], hoy: ["pendientes"], cumplimiento: ["cumplimiento"], ranking: ["ranking"]};

/* historial: mensajes previos; la última intención resuelta permite contestar preguntas de seguimiento.
   ctx: {modo, grafica} del chat */
function responderPorReglas(pregunta, u, historial = [], ctx = {}) {
  const intencion = intencionPregunta(pregunta, historial, ctx), r = RESPUESTAS[intencion](u, pregunta, historial, ctx);
  return {intencion, texto: r.texto, acciones: accionesDe(new Set([...(CONSULTA_DE[intencion] || []), ...(r.consultas || [])]), u, r.actividad)};
}

/* ---------- apoyo al modelo ---------- */

/* consultas que se hacen antes de llamar al modelo, según lo que las reglas entienden de la pregunta:
   así el modelo siempre tiene los datos a la mano, aunque sea uno débil que no use las herramientas */
function consultasPrevias(pregunta, u, historial = [], ctx = {}) {
  const intencion = intencionPregunta(pregunta, historial, ctx), t = sinTildes(pregunta);
  const textos = [pregunta, ...[...historial].reverse().map(m => m.texto)];
  const pedir = {
    atrasos: () => [["atrasos", {}]],
    hoy: () => [["pendientes", {periodo: periodoDe(t)}]],
    cumplimiento: () => [["cumplimiento", {mes: "actual"}], ["cumplimiento", {mes: "anterior"}]],
    ranking: () => [["ranking", {}]],
    escalamiento: () => [["escalamiento", {}]],
    a_cargo: () => [["a_cargo", {}]],
    resumen: () => [["cumplimiento", {mes: "actual"}], ["atrasos", {}]],
    recordatorio: () => [["atrasos", {}]],
    analisis: () => [["cumplimiento", {mes: "actual"}], ["cumplimiento", {mes: "anterior"}], ["desglose", {por: "ramo", mes: "actual"}], ["atrasos", {}]],
    actividad: () => { const c = textos.map(x => sinTildes(x).match(/\ba(\d{3})\b/)).find(Boolean); return c ? [["detalle", {id: `A${c[1]}`}]] : []; },
    ausencias: () => [["ausencias", {nombre: textos.map(personaEn).find(Boolean)?.nombre || ""}]],
    persona: () => {
      const nombre = /\bmi (lider|jefe|jefa)\b/.test(t) ? CATALOGO.lideres[u.coordinacion] || u.nombre : textos.map(personaEn).find(Boolean)?.nombre;
      return nombre ? [["persona", {nombre}]] : [];
    },
  }[intencion];
  /* con una gráfica abierta, sus datos van siempre: casi toda pregunta en ese momento es sobre ella */
  const lista = [...(ctx.grafica ? [["grafica", {}]] : []), ...(pedir?.() || [])];
  return {intencion, consultas: lista.map(([consulta, args]) => ({consulta, args, resultado: CONSULTAS[consulta](u, args, ctx)}))};
}

/* revisa que la respuesta no nombre personas ni actividades que no existen en la herramienta */
const INICIOS_COMUNES = new Set(["el", "la", "los", "las", "un", "una", "su", "sus", "tu", "tus", "mi", "en", "de", "del", "al", "para", "por", "con", "hay",
  "este", "esta", "estos", "estas", "hoy", "ayer", "y", "o", "si", "no", "todas", "todos", "cada", "segun", "entre", "desde", "hasta", "frente", "lider", "direccion"]);

function verificarRespuesta(texto) {
  const conocido = [
    ...APP.usuarios.map(x => x.nombre), ...Object.values(CATALOGO.lideres), "Dirección de Operaciones", "Control de Procesos", "Servicio al Cliente", "Operativa",
    ...CATALOGO.actividades.flatMap(a => [a.ramo, a.proceso, a.actividad, a.insumo || "", a.entregable || ""]),
  ].map(sinTildes).join(" | ");
  const codigos = [...new Set(texto.match(/\bA\d{3}\b/g) || [])].filter(c => !CATALOGO.actividades.some(a => a.id === c));
  const nombres = [...new Set((texto.match(/\p{Lu}\p{Ll}+(?:\s+(?:de\s+)?\p{Lu}\p{Ll}+)+/gu) || []))]
    .map(n => n.split(/\s+/)[0] && INICIOS_COMUNES.has(sinTildes(n.split(/\s+/)[0])) ? n.split(/\s+/).slice(1).join(" ") : n)
    .filter(n => n.includes(" ") && !conocido.includes(sinTildes(n)));
  const raros = [...codigos, ...nombres];
  return raros.length ? `Revisa esta respuesta: menciona ${raros.join(", ")}, que no ${raros.length === 1 ? "está" : "están"} en la herramienta.` : null;
}

/* sugerencias según el rol, el modo y si hay una gráfica abierta; las que traen modo lo cambian al usarlas */
function sugerenciasAsistente(u, modo = "conversar", grafica = null) {
  if (grafica) return ["Explícame esta gráfica", "¿Qué debería revisar primero?",
    {texto: esAnalista(u) ? "Redáctalo para mi líder" : "Redáctalo para dirección", modo: "redactar"}];
  const analista = esAnalista(u);
  if (modo === "redactar") return analista ? ["Mensaje a mi líder sobre lo vencido", "Resumen de mi cumplimiento para mi líder"]
    : ["Resumen del mes para dirección", "Recordatorio al equipo de lo vencido"];
  if (modo === "analizar") return analista ? ["¿Cómo va mi cumplimiento?", "¿Qué se me está atrasando?"]
    : ["¿Cómo vamos frente a la meta?", "¿Dónde se concentran los atrasos?", "¿Quién tiene más atrasos?"];
  return analista
    ? ["¿Qué tengo pendiente hoy?", "¿Qué tengo vencido?", "¿Cómo va mi cumplimiento?", "¿Qué tareas tengo?"]
    : ["¿Qué está vencido a mi nivel?", "¿Quién tiene más atrasos?", "Hazme un resumen para dirección", "¿Quién tiene vacaciones?"];
}
