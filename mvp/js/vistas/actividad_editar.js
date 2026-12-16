/* Crear o editar una actividad: qué es, quién la hace y cuándo vence, con sus próximas fechas a la vista antes de guardar.
   También la baja (deja de exigirse desde hoy) y la lista de cambios que se le han hecho. */
"use strict";

const DIAS_REGLA = [[1, "Lun"], [2, "Mar"], [3, "Mié"], [4, "Jue"], [5, "Vie"]];

function reglaNueva(tipo) {
  switch (tipo) {
    case "semanal": return {tipo, dias: [5]};
    case "quincenal": return {tipo, cortes: [[1, 15], [16, 30]]};
    case "anual": return {tipo, mes: APP.ahora.getMonth()};
    case "mensual": return {tipo, desde: 1, hasta: 31};
    default: return {tipo};
  }
}

/* quienes pueden quedar a cargo en la coordinación: su equipo y su líder (y quien ya esté a cargo, aunque sea de otra) */
function personasCoordinacion(coordinacion, actuales = []) {
  const equipo = APP.usuarios.filter(x => x.rol === "analista" && x.coordinacion === coordinacion).map(x => x.nombre);
  return [...new Set([...equipo, CATALOGO.lideres[coordinacion], ...actuales].filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

/* las próximas fechas en que vencería con esta regla, desde el día en que empieza a regir */
function proximosVencimientos(regla, desde, cuantos = 4) {
  const fechas = [], inicio = new Date(`${desde}T00:00`);
  for (let m = inicioMes(inicio), n = 0; n < 24 && fechas.length < cuantos; m = inicioMes(m, 1), n++)
    for (const {vence} of ventanasDelMes(regla, m.getFullYear(), m.getMonth(), inicioMes(m, 1))) if (iso(vence) >= desde && fechas.length < cuantos) fechas.push(vence);
  return fechas;
}

function editarActividad(act) {
  const u = APP.usuario, coordinaciones = u.coordinacion ? [u.coordinacion] : Object.keys(CATALOGO.lideres);
  const d = act ? fotoActividad(APP.estado, act) : {coordinacion: coordinaciones[0] || "", ramo: "", proceso: "", actividad: "", regla: reglaNueva("mensual"),
    responsables: [], insumo: "", entregable: "", backup: "", filial: "", criticidad: "", banderas: [], aseguradora: "", observaciones: "", riesgos: "", obligacion: "", factores: ""};
  const reglaOriginal = act ? JSON.stringify(d.regla) : null;
  let aplicaDesde = act ? aplicaDesdeSugerido(APP.estado, act) : iso(APP.ahora);

  const texto = (clave, {area = false, lista, placeholder = ""} = {}) => el(area ? "textarea" : "input", {type: area ? null : "text", value: area ? null : d[clave],
    list: lista, placeholder, oninput: e => { d[clave] = e.target.value; }}, area ? d[clave] : null);
  const todas = CATALOGO.actividades;
  const ramos = el("datalist", {id: "lista-ramos"}, [...new Set(todas.map(a => a.ramo))].sort().map(r => el("option", {value: r})));
  const procesos = el("datalist", {id: "lista-procesos"});
  const pintarProcesos = () => procesos.replaceChildren(...[...new Set(todas.filter(a => !d.ramo || a.ramo === d.ramo).map(a => a.proceso))].sort().map(p => el("option", {value: p})));
  pintarProcesos();
  const ramo = texto("ramo", {lista: "lista-ramos", placeholder: "Ej.: Vida voluntaria"});
  ramo.addEventListener("change", pintarProcesos);

  /* quién: responsables (al menos uno) y backup, de la coordinación elegida */
  const quien = el("div", {class: "rejilla-campos"});
  function pintarQuien() {
    const personas = personasCoordinacion(d.coordinacion, d.responsables);
    d.responsables = d.responsables.filter(n => personas.includes(n));
    if (d.responsables.includes(d.backup)) d.backup = "";
    quien.replaceChildren(
      el("div", {class: "campo ancho"}, el("span", {}, "Responsables (quién la hace)"),
        el("div", {class: "opciones-marcar"}, personas.map(n => el("label", {class: "opcion-marcar"},
          el("input", {type: "checkbox", checked: d.responsables.includes(n), onchange: e => {
            d.responsables = e.target.checked ? [...d.responsables, n] : d.responsables.filter(x => x !== n); pintarQuien();
          }}), n)))),
      campo("Backup", selector(personas.filter(n => !d.responsables.includes(n)), d.backup, v => { d.backup = v; }, "Sin backup (en ausencias pasa a la líder)")),
      campo("Filial que lo hace", selector(CATALOGO.filiales || [], d.filial, v => { d.filial = v; }, "Por definir")),
      campo("Criticidad", selector(CRITICIDADES, d.criticidad, v => { d.criticidad = v; }, "Por definir")),
      hayBanderas() ? el("div", {class: "campo ancho"}, el("span", {}, "Banderas"), el("div", {class: "opciones-marcar"},
        CATALOGO.banderas.map(b => el("label", {class: "opcion-marcar", title: b.descripcion || null},
          el("input", {type: "checkbox", checked: d.banderas.includes(b.nombre), onchange: e => {
            d.banderas = e.target.checked ? [...d.banderas, b.nombre] : d.banderas.filter(x => x !== b.nombre);
          }}), etiqueta(b.nombre, b.color))))) : "");
  }

  /* cuándo: la periodicidad y sus días, con la vista previa de las próximas fechas */
  const cuando = el("div", {class: "fila-cuando"}), vista = el("div", {class: "vista-regla"});
  const numero = (valor, alCambiar, max = 31) => el("input", {type: "number", min: 1, max, value: valor ?? "", class: "numero",
    oninput: e => { alCambiar(e.target.value === "" ? null : Number(e.target.value)); pintarVista(); }});
  const habil = () => el("label", {class: "opcion-marcar"}, el("input", {type: "checkbox", checked: Boolean(d.regla.habil),
    onchange: e => { e.target.checked ? d.regla.habil = true : delete d.regla.habil; pintarVista(); }}), "Contar en días hábiles (el 1.º, el 2.º… día hábil del mes)");
  const rango = (corte, rotulo) => el("div", {class: "campo"}, el("span", {}, rotulo),
    el("div", {class: "rango-dias"}, "abre el", numero(corte[0], v => { corte[0] = v; }), "y vence el", numero(corte[1], v => { corte[1] = v; })));
  function pintarCuando() {
    const r = d.regla, partes = [];
    if (r.tipo === "semanal") partes.push(el("div", {class: "campo"}, el("span", {}, "Días que vence"), el("div", {class: "opciones-marcar"},
      DIAS_REGLA.map(([n, t]) => el("label", {class: "opcion-marcar"}, el("input", {type: "checkbox", checked: r.dias.includes(n), onchange: e => {
        r.dias = e.target.checked ? [...r.dias, n] : r.dias.filter(x => x !== n); pintarVista();
      }}), t)))));
    if (r.tipo === "quincenal") {
      if (r.cortes.length < 2) r.cortes.push([16, 30]);
      partes.push(rango(r.cortes[0], "1.ª quincena"), rango(r.cortes[1], "2.ª quincena"));
    }
    if (r.tipo === "mensual") partes.push(el("div", {class: "campo"}, el("span", {}, "Cada mes"), el("div", {class: "rango-dias"},
      "abre el", numero(r.desde, v => { r.desde = v; }), "y vence el", numero(r.hasta, v => { r.hasta = v; }))), habil());
    if (r.tipo === "anual") partes.push(campo("Mes", selector(MESES.map((m, i) => [i, oracionDe(m)]), r.mes, v => { r.mes = Number(v); pintarVista(); })),
      el("div", {class: "campo"}, el("span", {}, "Días (vacío: todo el mes)"), el("div", {class: "rango-dias"},
        "abre el", numero(r.desde, v => { r.desde = v; }), "y vence el", numero(r.hasta, v => { r.hasta = v; }))), r.hasta != null ? habil() : null);
    cuando.replaceChildren(
      campo("Periodicidad", selector(TIPOS_EDITABLES.map(t => [t, PERIODICIDADES[t]]), r.tipo, v => { d.regla = reglaNueva(v); pintarCuando(); })),
      ...partes.filter(Boolean), vista);
    pintarVista();
  }
  function pintarVista() {
    const regla = normalizarRegla(d.regla), error = errorRegla(regla);
    const cambia = act && JSON.stringify(regla) !== reglaOriginal;
    const fechas = error ? [] : proximosVencimientos(regla, aplicaDesde);
    vista.replaceChildren(
      error ? el("div", {class: "aviso-linea alerta"}, icono("alerta", 2, 16), error)
        : el("div", {class: "aviso-linea info"}, icono("calendario", 2, 16), el("div", {},
          el("b", {}, describirRegla(regla)), ` · ${describirVentana(regla)}.`,
          el("div", {}, fechas.length ? `Próximos vencimientos: ${fechas.map(f => fmtFecha(f)).join(", ")}` : "No tiene vencimientos en los próximos dos años"))),
      !act || cambia ? el("div", {class: "rango-dias"}, act ? "El cambio de fechas aplica para lo que vence desde el" : "Se exige para lo que vence desde el",
        entradaFecha(aplicaDesde, v => { if (v) { aplicaDesde = v < iso(APP.ahora) ? iso(APP.ahora) : v; pintarVista(); } }, {min: iso(APP.ahora)}),
        act ? el("span", {class: "gris"}, "Lo que vence antes sigue con las fechas de antes.") : null) : "");
  }

  const cuerpo = el("div", {class: "formulario editar-actividad"}, ramos, procesos,
    el("h4", {}, "Qué es"),
    el("div", {class: "rejilla-campos"},
      campo("Coordinación", selector(coordinaciones, d.coordinacion, v => { d.coordinacion = v; pintarQuien(); }, null, {disabled: coordinaciones.length < 2 ? true : null})),
      campo("Ramo", ramo),
      campo("Proceso", texto("proceso", {lista: "lista-procesos", placeholder: "Ej.: Facturación"}))),
    campo("Actividad", texto("actividad", {placeholder: "Qué se hace, en una frase"})),
    el("div", {class: "rejilla-campos dos"},
      campo("Insumo (con qué se hace)", texto("insumo", {area: true})),
      campo("Entregable (qué se entrega)", texto("entregable", {area: true, placeholder: "Es lo que la líder compara al revisar"}))),
    el("h4", {}, "Quién la hace"), quien,
    el("h4", {}, "Cuándo vence"), cuando,
    el("details", {class: "mas-datos"}, el("summary", {}, "Más datos (opcionales): aseguradora, observaciones y riesgos"),
      el("div", {class: "formulario"},
        campo("Aseguradora", texto("aseguradora")),
        campo("Observaciones", texto("observaciones", {area: true})),
        campo("Riesgos si no se hace", texto("riesgos", {area: true})),
        campo("Obligación de WTW", texto("obligacion")),
        campo("Qué puede impedirla", texto("factores", {area: true})))));
  pintarQuien();
  pintarCuando();

  modal(act ? "Editar actividad" : "Nueva actividad", act ? `${act.id} · ${act.ramo} · ${act.proceso}` : "Queda en el listado de procesos y se exige según sus fechas", cuerpo, cerrar => {
    const boton = el("button", {class: "boton primario", onclick: async () => {
      const error = errorActividad({...d, regla: normalizarRegla(d.regla)});
      if (error) return aviso(error);
      boton.disabled = true;
      const guardada = await guardarActividad(APP.estado, u, act, d, act && JSON.stringify(normalizarRegla(d.regla)) === reglaOriginal ? null : aplicaDesde);
      boton.disabled = false;
      if (!guardada) return;
      guardar(); cerrar();
      APP.usuarios = usuarios(APP.estado);
      refrescar();
      abrirTrazabilidad(guardada.id);
      aviso(act ? "Actividad actualizada" : `Actividad creada (${guardada.id})`);
    }}, icono("check", 2.5, 14), act ? "Guardar cambios" : "Crear actividad");
    return [el("button", {class: "boton", onclick: cerrar}, "Cancelar"), boton];
  });
}

function darDeBajaActividad(act) {
  const reactivar = Boolean(act.baja);
  modal(reactivar ? "Reactivar actividad" : "Dar de baja la actividad", `${act.ramo} · ${act.proceso}`, el("div", {class: "formulario"},
    el("p", {class: "texto-modal"}, act.actividad),
    el("div", {class: "aviso-linea info"}, icono("ayuda", 2, 16), reactivar
      ? "Vuelve a exigirse desde hoy, con sus mismas fechas. Lo que venció mientras estuvo de baja no se cobra."
      : "Desde hoy deja de exigirse: no se crean más vencimientos. Su historia queda, y lo que ya venció sin cumplir sigue a la vista.")), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: `boton primario${reactivar ? "" : " peligro"}`, onclick: async () => {
      const guardada = await cambiarBajaActividad(APP.estado, APP.usuario, act, !reactivar);
      if (!guardada) return;
      guardar(); cerrar(); refrescar(); abrirTrazabilidad(act.id);
      aviso(reactivar ? "Actividad reactivada" : "Actividad dada de baja");
    }}, reactivar ? "Reactivar" : "Dar de baja")]);
}

/* cómo se ve cada valor en la lista de cambios */
/* el objetivo es del proceso: sale en la ficha de todas sus actividades */
function editarObjetivo(a) {
  let texto = objetivoDe(a);
  modal(`Objetivo de ${a.proceso}`, `${a.ramo} › ${a.proceso}. Sale en la ficha de todas las actividades del proceso`, el("div", {class: "formulario"},
    campo("Para qué existe el proceso", el("textarea", {rows: 5, maxlength: 2000, placeholder: "Ej.: Garantizar que las novedades de nómina se reflejen a tiempo en las pólizas de vida grupo",
      oninput: e => { texto = e.target.value; }}, texto)),
    el("p", {class: "nota"}, "Déjalo vacío para quitarlo. Queda en el historial quién lo escribió.")), cerrar => [
    el("button", {class: "boton", onclick: cerrar}, "Cancelar"),
    el("button", {class: "boton primario", onclick: async () => {
      if (await administrar("PUT", "objetivos", {ramo: a.ramo, proceso: a.proceso, objetivo: texto.trim()}, texto.trim() ? "Objetivo guardado" : "Objetivo quitado")) {
        cerrar(); abrirTrazabilidad(a.id);
      }
    }}, "Guardar")]);
}

function valorCambio(campo, v) {
  if (campo === "regla") return v ? describirRegla(v) : "—";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
  return !v ? "vacío" : String(v).length > 90 ? `${String(v).slice(0, 89)}…` : String(v);
}

const TIPO_CAMBIO = {creada: "Creó la actividad", editada: "Editó", baja: "La dio de baja", reactivada: "La reactivó"};

function seccionCambios(a) {
  const cambios = APP.estado.cambiosActividad?.[a.id] || [];
  if (!cambios.length) return null;
  return el("section", {class: "panel-seccion"}, el("h3", {}, "Cambios en la aplicación"),
    el("ul", {class: "lista-simple"}, cambios.slice().reverse().map(c => el("li", {},
      el("b", {}, `${c.por}, ${fmtFechaHora(new Date(c.fecha))}: `), TIPO_CAMBIO[c.tipo] || c.tipo,
      c.detalle?.length ? el("ul", {class: "lista-simple"}, c.detalle.map(x => el("li", {},
        `${CAMPOS_ACTIVIDAD[x.campo] || x.campo}: `, el("span", {class: "gris"}, valorCambio(x.campo, x.antes)), " → ", valorCambio(x.campo, x.despues)))) : null))));
}
