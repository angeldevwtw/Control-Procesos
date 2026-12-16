/* Gráficos en HTML con resaltado cruzado: al hacer clic en una marca se filtra el resto del tablero y la marca queda resaltada. */
"use strict";

const COLOR_RESULTADO = {"A tiempo": "var(--g-bien)", "Tarde": "var(--g-alerta)", "Sin cumplir": "var(--g-mal)"};

function leyendaResultados() {
  return el("div", {class: "leyenda"}, RESULTADOS.map(r => el("span", {}, el("i", {style: `background:${COLOR_RESULTADO[r]}`}), r)));
}

const claseSel = (clave, seleccion) => seleccion == null ? "" : clave === seleccion ? " sel" : " atenuada";

/* columnas apiladas por resultado (meses o semanas) con el % a tiempo encima */
function columnasResultado(grupos, {seleccion, alClic} = {}) {
  if (!grupos.length) return vacio("Sin datos para los filtros elegidos");
  const maximo = Math.max(...grupos.map(totalDe), 1);
  return el("div", {class: "graf-columnas"},
    el("div", {class: "columnas"}, grupos.map(g => conTooltip(
      el("button", {class: `columna${claseSel(g.clave, seleccion)}`, onclick: alClic ? () => alClic(g.clave) : null, "aria-label": `${g.nombre}: ${fmtPct(pctATiempo(g))} a tiempo`},
        el("span", {class: "tope"}, fmtPct(pctATiempo(g), 0)),
        el("span", {class: "pila", style: `height:${(totalDe(g) / maximo) * 100}%`},
          RESULTADOS.filter(r => g[r]).map(r => el("i", {style: `flex:${g[r]};background:${COLOR_RESULTADO[r]}`})))),
      () => [el("b", {}, g.nombre), ...RESULTADOS.map(r => el("div", {class: "fila-tt"}, el("i", {style: `background:${COLOR_RESULTADO[r]}`}), r, el("span", {}, fmtNum(g[r] || 0)))),
        el("div", {class: "pie-tt"}, `${fmtPct(pctATiempo(g))} a tiempo de ${fmtNum(totalDe(g))}`)]))),
    el("div", {class: "ejes"}, grupos.map(g => el("div", {class: claseSel(g.clave, seleccion).trim()}, g.corto || g.nombre))),
    leyendaResultados());
}

/* barras horizontales de % a tiempo con la meta marcada */
function barrasPct(filas, {seleccion, alClic, meta, maxFilas = 14} = {}) {
  if (!filas.length) return vacio("Sin datos para los filtros elegidos");
  const visibles = filas.slice(0, maxFilas);
  return el("div", {class: "hbarras"},
    visibles.map(f => conTooltip(
      el("button", {class: `hfila${claseSel(f.clave, seleccion)}`, onclick: alClic ? () => alClic(f.clave) : null},
        el("span", {class: "nom", title: f.nombre}, f.nombre),
        el("span", {class: "pista"},
          el("span", {class: `barra-h${meta && f.pct < meta ? " bajo" : ""}`, style: `width:${(f.pct ?? 0) * 100}%`}),
          meta ? el("span", {class: "meta", style: `left:${meta * 100}%`}) : null),
        el("span", {class: "n"}, fmtPct(f.pct, 0))),
      () => [el("b", {}, f.nombre), ...RESULTADOS.map(r => el("div", {class: "fila-tt"}, el("i", {style: `background:${COLOR_RESULTADO[r]}`}), r, el("span", {}, fmtNum(f[r] || 0)))),
        el("div", {class: "pie-tt"}, `${fmtPct(f.pct)} a tiempo${meta ? ` · meta ${fmtPct(meta, 0)}` : ""}`)])),
    filas.length > maxFilas ? el("div", {class: "nota-graf"}, `Se muestran ${maxFilas} de ${filas.length}; usa los filtros para ver el resto`) : null,
    meta ? el("div", {class: "nota-graf"}, el("i", {class: "meta-ley"}), `Meta ${fmtPct(meta, 0)}`, el("i", {class: "bajo-ley"}), "Por debajo de la meta") : null);
}

/* composición en una sola barra al 100 % con la tabla de valores debajo */
function barraComposicion(conteos, {seleccion, alClic} = {}) {
  const total = totalDe(conteos);
  if (!total) return vacio("Sin datos para los filtros elegidos");
  return el("div", {class: "composicion"},
    el("div", {class: "barra-100"}, RESULTADOS.filter(r => conteos[r]).map(r => conTooltip(
      el("button", {class: `seg${claseSel(r, seleccion)}`, style: `flex:${conteos[r]};background:${COLOR_RESULTADO[r]}`, onclick: alClic ? () => alClic(r) : null, "aria-label": r}),
      () => [el("b", {}, r), `${fmtNum(conteos[r])} · ${fmtPct(conteos[r] / total)}`]))),
    el("div", {class: "comp-filas"}, RESULTADOS.map(r => el("button", {class: `comp-fila${claseSel(r, seleccion)}`, onclick: alClic ? () => alClic(r) : null},
      el("i", {style: `background:${COLOR_RESULTADO[r]}`}), el("span", {}, r), el("b", {}, fmtNum(conteos[r] || 0)), el("span", {class: "pct"}, fmtPct((conteos[r] || 0) / total))))));
}

/* mapa de calor: filas por columnas con el % a tiempo; más oscuro = mejor cumplimiento */
function mapaCalor(filas, columnas, celda, {selFila, selCol, alClicFila, alClicCol, alClicCelda} = {}) {
  if (!filas.length || !columnas.length) return vacio("Sin datos para los filtros elegidos");
  const tono = pct => pct == null ? null : Math.max(0, Math.min(1, (pct - .6) / .4));
  return el("div", {class: "calor", style: `grid-template-columns:minmax(120px,180px) repeat(${columnas.length},minmax(44px,1fr))`},
    el("div", {class: "calor-esq"}),
    columnas.map(c => el("button", {class: `calor-col${claseSel(c.clave, selCol)}`, onclick: alClicCol ? () => alClicCol(c.clave) : null}, c.corto)),
    filas.map(f => [
      el("button", {class: `calor-fila${claseSel(f.clave, selFila)}`, title: f.nombre, onclick: alClicFila ? () => alClicFila(f.clave) : null}, f.nombre),
      columnas.map(c => {
        const g = celda(f, c), pct = pctATiempo(g), t = tono(pct);
        const atenuada = (selFila != null && selFila !== f.clave) || (selCol != null && selCol !== c.clave);
        return conTooltip(el("button", {class: `calor-celda${atenuada ? " atenuada" : ""}${t > .55 ? " oscura" : ""}${pct == null ? " sin" : ""}`,
          style: t == null ? null : `background:color-mix(in srgb, var(--serie) ${Math.round(12 + t * 88)}%, var(--blanco))`,
          onclick: alClicCelda && pct != null ? () => alClicCelda(f.clave, c.clave) : null}, pct == null ? "" : fmtPct(pct, 0)),
        () => pct == null ? [el("b", {}, `${f.nombre} · ${c.nombre}`), "Sin ejecuciones exigibles"] : [el("b", {}, `${f.nombre} · ${c.nombre}`),
          ...RESULTADOS.map(r => el("div", {class: "fila-tt"}, el("i", {style: `background:${COLOR_RESULTADO[r]}`}), r, el("span", {}, fmtNum(g[r] || 0)))),
          el("div", {class: "pie-tt"}, `${fmtPct(pct)} a tiempo`)]);
      })]),
    el("div", {class: "calor-ley"}, "Menos a tiempo", el("span", {class: "degradado"}), "Más a tiempo"));
}

/* tarjeta de una gráfica: debajo, su lectura armada con reglas (lecturas.js); arriba, Preguntar abre el asistente
   con los datos de esa misma gráfica para preguntas abiertas. El modelo solo se llama si la persona pregunta */
/* porcentajes y puntos en negrita para que se lean de un vistazo */
function resaltarCifras(frase) {
  return frase.split(/(\d+(?:[.,]\d+)?\s?%|\d+(?:[.,]\d+)? puntos)/).map((parte, i) => i % 2 ? el("strong", {}, parte) : parte);
}

function tarjetaGrafico(titulo, nota, grafico, {lectura = [], datos, clase} = {}) {
  const preguntar = datos ? el("button", {class: "boton texto chico preguntar-graf", title: "Abre el asistente con los datos de esta gráfica",
    onclick: () => preguntarSobreGrafico({titulo, lectura, datos})}, mascota(16), "Preguntar") : null;
  /* el análisis por reglas queda oculto hasta que la persona lo pide */
  const analisis = lectura.length ? el("div", {class: "lectura-graf", hidden: true},
    el("div", {class: "lectura-enc"}, "Análisis"),
    el("ul", {}, lectura.map(frase => el("li", {}, resaltarCifras(frase))))) : null;
  const verAnalisis = analisis ? el("button", {class: "boton texto chico", "aria-expanded": "false", title: "Muestra qué dicen las cifras de esta gráfica",
    onclick: ev => {
      analisis.hidden = !analisis.hidden;
      ev.currentTarget.setAttribute("aria-expanded", String(!analisis.hidden));
      ev.currentTarget.textContent = analisis.hidden ? "Ver análisis" : "Ocultar análisis";
    }}, "Ver análisis") : null;
  const acciones = verAnalisis || preguntar ? el("div", {class: "acciones-graf"}, verAnalisis, preguntar) : null;
  return tarjeta(titulo, nota, [grafico, analisis], {accion: acciones, clase});
}

/* tira de las últimas ejecuciones de una actividad, de la más vieja a la más reciente */
/* alElegir (opcional): cada cuadro se vuelve clic para ir a esa ejecución */
function tiraEjecuciones(lista, cantidad = 18, alElegir) {
  const ultimas = lista.filter(e => e.exigible).sort((a, b) => a.vence - b.vence).slice(-cantidad);
  if (!ultimas.length) return el("span", {class: "tira vacia"}, "Sin historia");
  return el("span", {class: `tira${alElegir ? " elegible" : ""}`}, ultimas.map(e => conTooltip(
    el("i", {style: `background:${COLOR_RESULTADO[e.resultado]}`, onclick: alElegir && (() => alElegir(e))}),
    () => [el("b", {}, `Vencía ${fmtFecha(e.vence)}`), e.resultado + (e.atraso ? ` · ${fmtDias(e.atraso)} de atraso` : ""), alElegir ? el("span", {class: "gris"}, "Clic para ver el detalle") : null])));
}
