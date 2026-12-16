/* Componentes visuales: avatar, chips, tooltip, modal, panel lateral, aviso, título, KPI y tarjeta. */
"use strict";

const iniciales = nombre => nombre.split(" ").filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
const avatar = (nombre, clase = "") => el("span", {class: `avatar ${clase}`, title: nombre}, iniciales(nombre));
/* avatar animado del usuario: una personita (hombre, mujer o neutra, según elija cada quien en su menú) que parpadea;
   el color de la camisa sale del nombre, así cada persona se distingue */
const COLORES_AVATAR = ["#7f35b2", "#c2477f", "#2f78b5", "#1f8a66", "#b8700f", "#5a48c2"];
const colorAvatar = nombre => COLORES_AVATAR[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORES_AVATAR.length];
const PELO = {
  hombre: '<path class="p-pelo" d="M9.8 13.4c-.4-4.7 2.5-7.9 6.3-7.9 3.9 0 6.7 2.9 6.2 7.6-1-.9-1.6-2.5-1.8-3.6-2.5 1.4-6.7 1.9-9.3 1.2-.6.8-1 1.8-1.4 2.7z"/>',
  mujer: '<path class="p-pelo" d="M8.4 14.3c0-5.2 3.3-8.8 7.6-8.8s7.6 3.6 7.6 8.8v8.4c-1.4.9-3.3 1.3-4.8 1.1V20h-5.6v3.8c-1.5.2-3.4-.2-4.8-1.1z"/>',
  neutro: "",
};
const FLEQUILLO = {
  hombre: "",
  mujer: '<path class="p-pelo" d="M9.6 14.1c-.3-5.1 2.8-8.4 6.5-8.4s6.8 3.3 6.4 8.1c-2.9-.6-5.7-2.5-7.1-4.7-1 2.2-3.3 4.1-5.8 5z"/>',
  neutro: '<path class="p-pelo" d="M9.7 13.6c-.2-4.9 2.7-8.1 6.3-8.1s6.5 3.2 6.3 8.1c-1.3-1.6-3.6-2.7-6.3-2.7s-5 1.1-6.3 2.7z"/>',
};
const avatarPersona = (nombre, tipo = "neutro", tam = 38) => el("span", {class: "avatar-persona", title: nombre, style: `--camisa:${colorAvatar(nombre)};width:${tam}px;height:${tam}px`,
  html: `<svg viewBox="0 0 32 32" width="${tam}" height="${tam}" aria-hidden="true">
    ${tipo === "mujer" ? PELO.mujer : ""}
    <path class="p-camisa" d="M5 33c0-6.6 4.9-10.3 11-10.3S27 26.4 27 33z"/>
    <rect class="p-cuello" x="13.6" y="17.6" width="4.8" height="5.6" rx="2"/>
    <ellipse class="p-cara" cx="16" cy="14.2" rx="6.1" ry="6.7"/>
    ${FLEQUILLO[tipo] || (tipo === "hombre" ? PELO.hombre : "")}
    <ellipse class="p-ojo" cx="13.7" cy="14.8" rx=".85" ry="1.05"/><ellipse class="p-ojo" cx="18.3" cy="14.8" rx=".85" ry="1.05"/>
    <path class="p-boca" d="M14.5 17.5q1.5 1.1 3 0"/>
    <g class="p-sonrisa"><path class="p-sonrisa-boca" d="M12.9 16.9q3.1 .7 6.2 0q-.4 3.4-3.1 3.4t-3.1-3.4z"/>
      <path class="p-dientes" d="M13.5 17.15q2.5 .5 5 0l-.15.75q-2.35.4-4.7 0z"/><path class="p-lengua" d="M14.4 19.35q1.6-1 3.2 0q-.6.7-1.6.7t-1.6-.7z"/></g>
    <circle class="p-mejilla" cx="12.3" cy="16.8" r=".95"/><circle class="p-mejilla" cx="19.7" cy="16.8" r=".95"/>
  </svg>`});
const avatarAnimado = nombre => avatarPersona(nombre, APP.estado.avatares?.[nombre]);

/* ---------- chips ---------- */
const CLASE_ESTADO = {
  "Cumplida": "bien", "A tiempo": "bien", "Al día": "bien", "Tarde": "alerta", "Por vencer": "alerta", "Próxima a vencer": "info", "Por revisar": "morado",
  "Vence hoy": "alerta", "Vencida": "mal", "Sin cumplir": "mal", "Con atraso": "mal", "Sin programar": "",
  "Alta": "mal", "Media": "alerta", "Baja": "",
};
/* los chips de estado, resultado y nivel explican qué significan al pasar el mouse (ayuda.js) */
const conAyuda = (nodo, texto) => texto ? conTooltip(nodo, () => [texto]) : nodo;
const chip = (texto, clase = CLASE_ESTADO[texto] ?? "", ayuda = ayudaTermino(texto)) => conAyuda(el("span", {class: `chip punto ${clase}`}, texto), ayuda);
const etiqueta = (texto, clase = "") => el("span", {class: `chip ${clase}`}, texto);
const CLASE_NIVEL = {Analista: "", "Líder": "alerta", "Dirección": "mal"};
const chipNivel = nivel => conAyuda(el("span", {class: `chip nivel ${CLASE_NIVEL[nivel]}`}, icono("escalar", 2.5, 12), nivel), ayudaTermino(nivel));

/* ---------- filtro rápido: pastillas con conteo; un clic filtra y otro clic sobre la misma lo quita ---------- */
function filtroRapido(titulo, opciones, actual, alCambiar) {
  return el("div", {class: "filtro-rapido", role: "group", "aria-label": titulo}, el("span", {class: "filtro-rapido-tit"}, titulo),
    opciones.map(({valor, texto = valor, n, tono = CLASE_ESTADO[valor] ?? ""}) => {
      const activa = valor === actual;
      return conAyuda(el("button", {class: `pastilla ${tono}${activa ? " activa" : ""}`, "aria-pressed": String(activa), disabled: n === 0 && !activa,
        onclick: () => alCambiar(activa ? "" : valor)}, tono ? el("i") : null, texto, n == null ? null : el("span", {class: "pastilla-n"}, fmtNum(n))), valor && ayudaTermino(valor));
    }));
}

/* ---------- tooltip ---------- */
const tooltip = el("div", {id: "tooltip", role: "tooltip"});
document.body.append(tooltip);
function conTooltip(nodo, contenido) {
  nodo.addEventListener("mousemove", e => {
    tooltip.replaceChildren(...contenido().filter(Boolean));
    tooltip.style.display = "block";
    tooltip.style.left = `${Math.min(e.clientX + 14, innerWidth - tooltip.offsetWidth - 8)}px`;
    tooltip.style.top = `${Math.min(e.clientY + 14, innerHeight - tooltip.offsetHeight - 8)}px`;
  });
  nodo.addEventListener("mouseleave", () => { tooltip.style.display = "none"; });
  return nodo;
}
const ocultarTooltip = () => { tooltip.style.display = "none"; };

/* ---------- modal, panel lateral y aviso ---------- */
function modal(titulo, subtitulo, cuerpo, botones) {
  const alTeclear = e => { if (e.key === "Escape") cerrar(); };
  const cerrar = () => { velo.remove(); document.removeEventListener("keydown", alTeclear); };
  const velo = el("div", {class: "velo", onclick: e => { if (e.target === velo) cerrar(); }},
    el("div", {class: "modal", role: "dialog", "aria-modal": "true", "aria-label": titulo},
      el("div", {class: "modal-enc"}, el("div", {}, el("h2", {}, titulo), subtitulo ? el("p", {}, subtitulo) : null),
        el("button", {class: "icono-boton", "aria-label": "Cerrar", onclick: () => cerrar()}, icono("cerrar"))),
      el("div", {class: "modal-cuerpo"}, cuerpo),
      el("div", {class: "modal-pie"}, botones(cerrar))));
  document.addEventListener("keydown", alTeclear);
  document.body.append(velo);
  return cerrar;
}

let quitarPanel = null;
function panelLateral(contenido, alCerrar) {
  const habiaPanel = Boolean(quitarPanel), scroll = document.querySelector(".panel")?.scrollTop || 0;
  quitarPanel?.();
  const alTeclear = e => { if (e.key === "Escape" && !document.querySelector(".velo")) cerrar(); };
  quitarPanel = () => { velo.remove(); document.removeEventListener("keydown", alTeclear); quitarPanel = null; };
  const cerrar = () => { quitarPanel?.(); alCerrar?.(); };
  const velo = el("div", {class: `velo-panel${habiaPanel ? " sin-animacion" : ""}`, onclick: e => { if (e.target === velo) cerrar(); }},
    el("aside", {class: "panel", role: "dialog", "aria-modal": "true"},
      el("button", {class: "icono-boton panel-cerrar", "aria-label": "Cerrar", onclick: () => cerrar()}, icono("cerrar")), contenido));
  document.addEventListener("keydown", alTeclear);
  document.body.append(velo);
  velo.querySelector(".panel").scrollTop = scroll;
  return cerrar;
}

function aviso(texto) {
  document.querySelector(".aviso")?.remove();
  const nodo = el("div", {class: "aviso", role: "status"}, icono("ok"), texto);
  document.body.append(nodo);
  setTimeout(() => nodo.remove(), 3200);
}

/* ---------- bloques de página ---------- */
function tituloPagina(contenedor, titulo, texto, acciones = []) {
  contenedor.append(el("div", {class: "titulo-pagina"}, el("div", {}, el("h1", {}, titulo), texto ? el("p", {}, texto) : null), el("div", {class: "acciones"}, acciones)));
}
const kpi = (titulo, valor, detalle, {clase = "", alClic, extra} = {}) => el("div", {class: `kpi ${clase}${alClic ? " clic" : ""}`, onclick: alClic, role: alClic ? "button" : null, tabindex: alClic ? 0 : null},
  el("div", {class: "kpi-tit"}, titulo), el("div", {class: "kpi-valor"}, valor, extra), detalle ? el("div", {class: "kpi-det"}, detalle) : null);
const tarjeta = (titulo, nota, cuerpo, {accion, clase = ""} = {}) => el("section", {class: `tarjeta ${clase}`},
  el("div", {class: "tarjeta-enc"}, el("div", {}, el("h2", {}, titulo), nota ? el("p", {class: "nota"}, nota) : null), accion), cuerpo);
const porDefinir = (detalle = "") => el("span", {class: "gris"}, `Por definir${detalle ? ` · ${detalle}` : ""}`);
/* texto con "1. … 2. …" o "… / …" del check list → lista; si no se puede partir, el texto tal cual */
function listaNumerada(texto) {
  const partes = texto.split(/\s*(?:\d+\.\s+|\s\/\s)/).map(s => s.trim()).filter(Boolean);
  return partes.length > 1 ? el("ul", {class: "lista-ficha"}, partes.map(p => el("li", {}, oracion(p)))) : texto;
}
const vacio = texto => el("div", {class: "vacio"}, texto);
