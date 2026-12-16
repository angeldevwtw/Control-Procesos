/* Reportes: tablero de cumplimiento con segmentadores y filtro cruzado (clic en una marca filtra todo lo demás). */
"use strict";

function kpisReporte(lista, previa, meta) {
  const g = contarResultados(lista), total = totalDe(g), pct = total ? g["A tiempo"] / total : null;
  const gp = previa && contarResultados(previa), pctPrev = gp && totalDe(gp) ? gp["A tiempo"] / totalDe(gp) : null;
  const delta = pct != null && pctPrev != null ? pct - pctPrev : null;
  const tardias = lista.filter(e => e.resultado === "Tarde");
  const direccion = lista.filter(e => e.nivel === "Dirección").length;
  const flecha = delta == null ? null : el("span", {class: `delta ${delta >= 0 ? "sube" : "baja"}`, title: "Frente al periodo anterior de igual duración"},
    icono(delta >= 0 ? "subir" : "abajo", 2.5, 12), `${Math.abs(delta * 100).toLocaleString("es-CO", {maximumFractionDigits: 1})} pp`);
  return el("div", {class: "kpis cinco"},
    kpi("A tiempo", fmtPct(pct), pct == null ? null : pct >= meta ? `Cumple la meta de ${fmtPct(meta, 0)}` : `${fmtPct(meta - pct)} por debajo de la meta`, {clase: pct == null ? "" : pct >= meta ? "bien" : "mal", extra: flecha}),
    kpi("Ejecuciones evaluadas", fmtNum(total), "con fecha de vencimiento en el periodo"),
    kpi("Cumplidas tarde", fmtNum(g.Tarde), tardias.length ? `atraso promedio ${fmtDias(tardias.reduce((s, e) => s + e.atraso, 0) / tardias.length)}` : "sin atrasos", {clase: "alerta"}),
    kpi("Sin cumplir", fmtNum(g["Sin cumplir"]), "vencidas sin marcar o sin aprobar", {clase: g["Sin cumplir"] ? "mal" : ""}),
    kpi("Llegaron a dirección", fmtNum(direccion), `más de ${fmtDias(APP.estado.escalamiento.direccion)} de atraso`, {clase: direccion ? "mal" : ""}));
}

let barraFiltrosVisible = false;

/* el periodo: los fijos o, con "Elegir fechas", desde y hasta (por fecha de vencimiento) */
function campoPeriodo(f) {
  const elegir = v => { f.periodo = v; f.mes = ""; if (v === "rango") f.rango ??= rangoInicial(); refrescar(); };
  const fecha = (clave, texto) => campo(texto, entradaFecha(f.rango[clave], v => {
    if (!v) return;
    f.rango = {...f.rango, [clave]: v};
    if (f.rango.desde > f.rango.hasta) f.rango = {desde: f.rango.hasta, hasta: f.rango.desde};
    f.mes = ""; refrescar();
  }, limitesRango()));
  return [campo("Periodo", segmento(Object.entries(PERIODOS).map(([k, [t]]) => [k, t]), f.periodo, elegir)),
    f.periodo === "rango" ? [fecha("desde", "Desde"), fecha("hasta", "Hasta")] : null];
}

function segmentadores(f, base, u, periodo) {
  const valores = clave => [...new Set(aplicar(base, f, clave).map(VALOR_DIMENSION[clave]))].sort((a, b) => String(a).localeCompare(String(b)));
  const set = (k, v) => { f[k] = v; refrescar(); };
  const limpiar = () => { activos.forEach(k => { f[k] = ""; }); refrescar(); };
  const dims = ["coordinacion", "filial", "ramo", "proceso", "responsable", "periodicidad", "resultado"].filter(k => !(k === "coordinacion" && u.coordinacion));
  const activos = Object.keys(DIMENSIONES).filter(k => f[k]);
  const chips = () => activos.map(k => el("button", {class: "chip-filtro", onclick: () => set(k, ""), title: "Quitar filtro"},
    `${DIMENSIONES[k].nombre}: `, el("b", {}, DIMENSIONES[k].texto?.(f[k]) ?? f[k]), icono("cerrar", 2.5, 12)));

  const panel = el("div", {class: "segmentadores"},
    el("div", {class: "filtros"},
      campoPeriodo(f),
      dims.map(k => campo(DIMENSIONES[k].nombre, selector(valores(k).map(v => [v, DIMENSIONES[k].texto?.(v) ?? v]), f[k], v => set(k, v), "Todos"))),
      activos.length ? null : el("span", {class: "pista-filtro", title: "Haz clic en cualquier barra, segmento o celda para filtrar todo el tablero"},
        icono("filtro", 2, 13), "Clic en una gráfica para filtrar")),
    activos.length ? el("div", {class: "chips-filtro"}, icono("filtro", 2, 14), chips(),
      el("button", {class: "boton texto", onclick: limpiar}, "Limpiar filtros")) : null);

  /* franja fija que resume los filtros cuando el panel sale de la vista al bajar */
  const barra = el("div", {class: `barra-filtros${barraFiltrosVisible ? " visible" : ""}`, "aria-hidden": String(!barraFiltrosVisible)},
    el("div", {class: "barra-filtros-in"},
      icono("filtro", 2, 14), el("b", {}, oracion(periodo.nombre)),
      chips(),
      activos.length ? el("button", {class: "boton texto", onclick: limpiar}, "Limpiar") : el("span", {class: "gris"}, "Sin filtros"),
      el("button", {class: "boton texto barra-filtros-ir", onclick: () => panel.scrollIntoView({behavior: "smooth", block: "start"})}, "Cambiar filtros", icono("subir", 2, 12))));

  setTimeout(() => {
    const raiz = panel.closest(".pagina");
    if (!raiz) return;
    new IntersectionObserver(([e]) => {
      barraFiltrosVisible = !e.isIntersecting && e.boundingClientRect.top < e.rootBounds.top;
      barra.classList.toggle("visible", barraFiltrosVisible);
      barra.setAttribute("aria-hidden", String(!barraFiltrosVisible));
    }, {root: raiz}).observe(panel);
  });
  return [el("div", {class: "ancla-filtros"}, barra), panel];
}

function matrizProcesos(lista, f) {
  const meta = APP.estado.meta;
  const fila = (g, nivel, nombre, abrir, abierto) => el("tr", {class: `nivel-${nivel}${abrir ? " clic" : ""}`, onclick: abrir},
    el("td", {}, el("span", {class: "sangria", style: `padding-left:${nivel * 18}px`}, nivel < 2 ? icono(abierto ? "abajo" : "derecha", 2, 14) : null, nombre)),
    el("td", {class: "num"}, fmtNum(totalDe(g))), el("td", {class: "num"}, fmtNum(g["A tiempo"])), el("td", {class: "num"}, fmtNum(g.Tarde)),
    el("td", {class: "num"}, g["Sin cumplir"] ? el("b", {class: "mal-texto"}, fmtNum(g["Sin cumplir"])) : "0"),
    el("td", {class: "num"}, g.Tarde ? fmtDias(g.atraso / g.Tarde) : "–"),
    el("td", {}, el("span", {class: "celda-pct"}, el("span", {class: "mini-pista"}, el("i", {class: g.pct < meta ? "bajo" : null, style: `width:${(g.pct ?? 0) * 100}%`}), el("b", {class: "meta", style: `left:${meta * 100}%`})),
      el("span", {class: g.pct != null && g.pct < meta ? "mal-texto" : ""}, fmtPct(g.pct)))));
  const filas = [];
  for (const r of agruparPor(lista, e => e.act.ramo).sort((a, b) => a.pct - b.pct)) {
    const abierto = Boolean(f.abiertos[r.clave]);
    filas.push(fila(r, 0, r.clave, () => { f.abiertos[r.clave] = !abierto; refrescar(); }, abierto));
    if (!abierto) continue;
    for (const p of agruparPor(r.lista, e => e.act.proceso).sort((a, b) => a.pct - b.pct)) {
      const clave = `${r.clave}|${p.clave}`, abiertoP = Boolean(f.abiertos[clave]);
      filas.push(fila(p, 1, p.clave, () => { f.abiertos[clave] = !abiertoP; refrescar(); }, abiertoP));
      if (!abiertoP) continue;
      for (const a of agruparPor(p.lista, e => e.act.id).sort((x, y) => x.pct - y.pct)) {
        filas.push(fila(a, 2, a.lista[0].act.actividad, () => abrirTrazabilidad(a.clave)));
      }
    }
  }
  return el("div", {class: "envoltura-tabla"}, el("table", {class: "tabla matriz"},
    el("thead", {}, el("tr", {}, el("th", {}, "Ramo › Proceso › Actividad"), ["Evaluadas", "A tiempo", "Tarde", "Sin cumplir", "Atraso prom."].map(t => el("th", {class: "num"}, t)), el("th", {}, "% a tiempo"))),
    el("tbody", {}, filas)));
}

function exportarDetalle(lista) {
  descargarCsv("detalle_cumplimiento.csv", ["Mes", "Filial que lo hace", "Coordinación", "Ramo", "Proceso", "Actividad", "Periodicidad", "Responsable", "Vencía", "Cumplida el", "Marcada por",
    "Resultado", "Días hábiles de atraso", "Nivel alcanzado", "Qué se hizo"],
  lista.map(e => [e.mes, nombreFilial(e.act), e.act.coordinacion, e.act.ramo, e.act.proceso, e.act.actividad, PERIODICIDADES[reglaDe(APP.estado, e.act).tipo], VALOR_DIMENSION.responsable(e),
    iso(e.vence), e.cumplimiento ? fmtFechaHora(e.cumplimiento.fecha) : "", e.cumplimiento?.por || "", e.resultado, e.atraso, e.nivel || "", e.cumplimiento?.nota || ""]));
}

/* meses que vienen: vencimientos por día hábil frente a lo normal, y por qué un mes viene pesado */
/* los meses cerrados sin vencimientos (antes de que existiera la herramienta) no se muestran: no dicen nada */
function tarjetaCarga() {
  const todos = cargaMensual(), pesadosLista = mesesPesados(), pesados = new Map(pesadosLista.map(m => [m.mes, m]));
  const referencia = referenciaCarga(todos), normal = referencia.normal;
  const carga = todos.filter(m => !m.referencia || m.total);
  const maximo = Math.max(...carga.map(m => m.porDia), 0.01);
  const dia = v => v.toLocaleString("es-CO", {maximumFractionDigits: 1});
  const grafico = el("div", {class: "carga"},
    carga.map(m => el("div", {class: `carga-mes${m.referencia ? " ref" : ""}${pesados.has(m.mes) ? " pesado" : ""}`},
      el("div", {class: "carga-nombre"}, oracion(fmtMesLargo(m.mes)), m.actual ? el("small", {}, " actual") : m.referencia ? el("small", {}, " cerrado") : null),
      el("div", {class: "carga-barra"}, el("span", {style: `width:${Math.round(m.porDia / maximo * 100)}%`}), el("i", {style: `left:${Math.round(normal / maximo * 100)}%`, title: `Lo normal: ${dia(normal)} por día`})),
      el("div", {class: "carga-cifra"}, el("b", {}, `${dia(m.porDia)}/día`), el("small", {}, `${m.total} en ${m.habiles} días hábiles`)),
      pesados.has(m.mes) ? el("ul", {class: "carga-razones"}, pesados.get(m.mes).razones.map(r => el("li", {}, r))) : null)));
  const nota = `Cuántas entregas vencen por día hábil en cada mes. La raya marca lo normal (${referencia.conCerrados ? `los meses cerrados` : "el promedio de los meses con datos"}); un mes con ${fmtPct(UMBRAL_PESADO - 1, 0)} más se marca pesado`;
  const datos = {tipo: "carga de vencimientos por mes", alcance: "Meses cerrados con datos y los próximos", lo_normal_por_dia: Math.round(normal * 10) / 10,
    grupos: carga.map(m => ({nombre: fmtMesLargo(m.mes), vencimientos: m.total, dias_habiles: m.habiles, por_dia: Math.round(m.porDia * 10) / 10,
      cerrado: m.referencia, pesado: pesados.has(m.mes), razones: pesados.get(m.mes)?.razones || []}))};
  return tarjetaGrafico("Carga de los próximos meses", nota, grafico, {lectura: lecturaCarga(todos, pesadosLista, referencia), datos});
}

function vistaReportes(c) {
  const f = APP.reportes, u = APP.usuario, meta = APP.estado.meta;
  const periodo = periodoReporte(f.periodo, f.rango), base = periodo.base;
  const previa = !f.mes && periodo.previa ? aplicar(periodo.previa, {...f, mes: ""}) : null;
  const lista = aplicar(base, f);
  const toggle = k => v => { f[k] = f[k] === v ? "" : v; refrescar(); };

  tituloPagina(c, "Reportes", `Cumplimiento de las actividades periódicas${u.coordinacion ? ` · ${u.coordinacion}` : ""} · ${periodo.clave === "rango" ? periodo.nombre : periodo.nombre.toLowerCase()}`,
    [el("button", {class: "boton primario", title: "Arma el reporte del periodo elegido, con su lectura, para descargarlo o enviarlo por correo",
      onclick: () => vistaPreviaCorreo(correoDirectivo(u, "rango", {clave: periodo.clave, desde: periodo.desde, hasta: periodo.hasta}))}, icono("correo"), "Generar reporte"),
    el("button", {class: "boton", title: "Descarga un PowerPoint con las gráficas, su análisis y lo pendiente del periodo y los filtros elegidos",
      onclick: () => vistaPreviaPresentacion(u, f)}, icono("reportes"), "Presentación"),
    el("button", {class: "boton", title: "Vista previa del correo que les llega solo a la dirección y a los líderes",
      onclick: e => abrirMenu(e, el("div", {class: "menu", "data-origen": "directivo"}, el("div", {class: "menu-tit"}, "Reporte para directivos"),
        Object.entries(PERIODOS_DIRECTIVO).map(([p, {nombre}]) => el("button", {class: "menu-item", onclick: () => { cerrarMenu(); vistaPreviaCorreo(correoDirectivo(u, p)); }},
          icono("correo"), `${nombre}${p === "mensual" ? " (mes cerrado)" : " (mes en curso)"}`))))}, icono("correo"), "Reporte para directivos"),
    el("button", {class: "boton", onclick: () => exportarDetalle(lista)}, icono("bajar"), "Exportar detalle")]);
  c.append(...segmentadores(f, base, u, periodo));
  c.append(kpisReporte(lista, previa, meta));

  const meses = periodo.meses;
  const porMes = agruparPor(aplicar(base, f, "mes"), e => e.mes);
  const columnas = meses.map(m => ({...(porMes.find(g => g.clave === m) || {}), clave: m, nombre: fmtMesLargo(m), corto: fmtMes(m)}));
  const barras = (clave, texto = v => v) => agruparPor(aplicar(base, f, clave), VALOR_DIMENSION[clave]).map(g => ({...g, nombre: texto(g.clave)})).sort((a, b) => a.pct - b.pct);
  /* lo que el asistente sabe del tablero: el periodo y los filtros puestos */
  const alcance = [periodo.nombre, ...Object.keys(DIMENSIONES).filter(k => f[k]).map(k => `${DIMENSIONES[k].nombre}: ${DIMENSIONES[k].texto?.(f[k]) ?? f[k]}`)].join(" · ");
  const graficoBarras = (titulo, nota, clave, nombres, texto) => {
    const filas = barras(clave, texto);
    return tarjetaGrafico(titulo, nota, barrasPct(filas, {seleccion: f[clave] || null, alClic: toggle(clave), meta}),
      {lectura: lecturaBarras(filas, meta, nombres), datos: datosGrafico(`barras por ${DIMENSIONES[clave].nombre.toLowerCase()}`, alcance, meta, filas)});
  };
  const resultado = contarResultados(aplicar(base, f, "resultado"));

  c.append(el("div", {class: "rejilla r-2-1"},
    tarjetaGrafico("Cumplimiento por mes", "Ejecuciones según su fecha de vencimiento", columnasResultado(columnas, {seleccion: f.mes || null, alClic: toggle("mes")}),
      {lectura: lecturaMeses(columnas, meta), datos: datosGrafico("columnas por mes", alcance, meta, columnas), clase: "graf-llena"}),
    el("div", {class: "pila-tarjetas"},
      tarjetaGrafico("Resultado", null, barraComposicion(resultado, {seleccion: f.resultado || null, alClic: toggle("resultado")}),
        {lectura: lecturaComposicion(resultado, meta), datos: datosGrafico("composición por resultado", alcance, meta, [{...resultado, nombre: "Total del periodo"}])}),
      graficoBarras("Por periodicidad", null, "periodicidad", {uno: "periodicidad", varios: "periodicidades", femenino: true}, v => PERIODICIDADES[v]))));

  c.append(el("div", {class: "rejilla r2"},
    graficoBarras("Cumplimiento por ramo", "De menor a mayor % a tiempo", "ramo", {uno: "ramo", varios: "ramos"}),
    graficoBarras("Cumplimiento por responsable", "De menor a mayor % a tiempo", "responsable", {uno: "responsable", varios: "responsables"})));

  if (!u.coordinacion) {
    c.append(graficoBarras("Por coordinación", null, "coordinacion", {uno: "coordinación", varios: "coordinaciones", femenino: true}));
  }

  const conMes = aplicar(base, f, "mes"), ramos = [...new Set(conMes.map(e => e.act.ramo))].sort();
  const celdas = new Map(agruparPor(conMes, e => `${e.act.ramo}|${e.mes}`).map(g => [g.clave, g]));
  const filasCalor = ramos.map(r => ({clave: r, nombre: r})), celda = (fr, col) => celdas.get(`${fr.clave}|${col.clave}`) || {};
  c.append(tarjetaGrafico("Mapa de calor · ramo por mes", "% a tiempo; clic en un ramo, un mes o una celda para filtrar",
    mapaCalor(filasCalor, columnas, celda,
      {selFila: f.ramo || null, selCol: f.mes || null, alClicFila: toggle("ramo"), alClicCol: toggle("mes"),
        alClicCelda: (r, m) => { const mismo = f.ramo === r && f.mes === m; f.ramo = mismo ? "" : r; f.mes = mismo ? "" : m; refrescar(); }}),
    {lectura: lecturaCalor(filasCalor, columnas, celda, meta), datos: datosCalor(alcance, meta, filasCalor, columnas, celda)}));

  c.append(tarjetaCarga());

  c.append(tarjeta("Detalle por proceso", "Abre un ramo para ver sus procesos y un proceso para ver sus actividades; clic en una actividad para ver su trazabilidad",
    lista.length ? matrizProcesos(lista, f) : vacio("Sin datos para los filtros elegidos"), {clase: "sin-relleno"}));
}
