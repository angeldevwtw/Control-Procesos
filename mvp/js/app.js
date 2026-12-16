/* Arranque: estado de la sesión, filtros de cada pantalla, navegación entre vistas y refresco. */
"use strict";

const VISTAS = [
  {id: "inicio", texto: "Inicio", icono: "inicio", pintar: vistaInicio, permitido: () => true},
  {id: "procesos", texto: "Procesos", icono: "procesos", pintar: vistaProcesos, permitido: () => true},
  {id: "agenda", texto: "Agenda", icono: "tareas", pintar: vistaAgenda, permitido: u => puede(u, "marcar") || puede(u, "marcar_equipo")},
  {id: "calendario", texto: "Calendario", icono: "calendario", pintar: vistaCalendario, permitido: () => true},
  {id: "alertas", texto: "Alertas", icono: "campana", pintar: vistaAlertas, permitido: () => true},
  {id: "reportes", texto: "Reportes", icono: "reportes", pintar: vistaReportes, permitido: u => puede(u, "reportes")},
  {id: "config", texto: "Configuración", icono: "config", pintar: vistaConfig, permitido: u => puede(u, "configurar")},
  {id: "cuentas", texto: "Cuentas", icono: "usuarios", pintar: vistaCuentas, permitido: esAdministrador},
];
const CLAVE_USUARIO = CLAVE_ESTADO + "-usuario";

const APP = {estado: cargarEstado(), usuarios: [], usuario: null, vista: "inicio", ahora: new Date(), cache: {}, actSel: null};

/* en la demo, las actividades creadas o editadas quedan en el estado del navegador */
incorporarActividades(APP.estado);
APP.usuarios = usuarios(APP.estado);

function reiniciarFiltros() {
  APP.procesos = {buscar: "", coordinacion: "", filial: "", ramo: "", proceso: "", periodicidad: "", responsable: "", situacion: "", abiertos: {}};
  APP.agenda = {mes: 0, estado: "", ramo: "", proceso: "", responsable: "", buscar: ""};
  APP.calendario = {vista: "mes", mes: 0, semana: 0, dia: null, ramo: "", proceso: "", responsable: "", buscar: ""};
  APP.alertas = {nivel: "", responsable: "", ramo: "", proceso: "", coordinacion: "", filial: "", buscar: ""};
  APP.reportes = {periodo: "3m", rango: null, coordinacion: "", filial: "", ramo: "", proceso: "", responsable: "", periodicidad: "", resultado: "", mes: "", abiertos: {}};
  APP.config = {seccion: "escalamiento", ramo: ""};
  APP.actSel = null;
}

const guardar = () => guardarEstado(APP.estado);
const leerUsuario = () => { try { return localStorage.getItem(CLAVE_USUARIO); } catch (e) { return null; } };
const escribirUsuario = id => { try { id ? localStorage.setItem(CLAVE_USUARIO, id) : localStorage.removeItem(CLAVE_USUARIO); } catch (e) { /* sin almacenamiento */ } };

/* modo claro u oscuro: se recuerda en el navegador; la primera vez sigue la preferencia del sistema */
const CLAVE_TEMA = CLAVE_BASE + "-tema";
const temaOscuro = () => document.documentElement.dataset.tema === "oscuro";
function aplicarTema(tema) { document.documentElement.dataset.tema = tema; }
function alternarTema() {
  const tema = temaOscuro() ? "claro" : "oscuro";
  aplicarTema(tema);
  try { localStorage.setItem(CLAVE_TEMA, tema); } catch (e) { /* sin almacenamiento */ }
  refrescar();
}
function temaInicial() {
  try { const guardado = localStorage.getItem(CLAVE_TEMA); if (guardado) return guardado; } catch (e) { /* sin almacenamiento */ }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
}

function irA(vista) {
  APP.vista = vista;
  history.replaceState(null, "", `#${vista}`);
  refrescar();
  document.querySelector(".pagina")?.scrollTo({top: 0});
}

function entrarComo(id) {
  APP.usuario = APP.usuarios.find(x => x.id === id) || null;
  escribirUsuario(APP.usuario?.id);
  reiniciarFiltros();
  irA("inicio");
}

function cerrarSesion() {
  pedir("DELETE", "api/sesion").catch(() => {}).finally(() => { location.href = "ingreso"; });
}

function reiniciarDemo() {
  APP.estado = reiniciarEstado();
  incorporarActividades(APP.estado);
  APP.usuarios = usuarios(APP.estado);
  reiniciarFiltros();
  refrescar();
  aviso("Demo reiniciada con datos de ejemplo");
}

function refrescar() {
  APP.ahora = new Date();
  APP.cache = {};
  ocultarTooltip();
  cerrarMenu();
  const raiz = document.getElementById("app");
  /* quien reemplaza a una líder ausente entra como líder mientras dura la ausencia */
  if (APP.usuario) APP.usuario = usuarioVigente(APP.estado, APP.usuario, iso(APP.ahora));
  const u = APP.usuario;
  actualizarAsistente();
  if (!u) { raiz.replaceChildren(pantallaIngreso()); return; }
  const vistas = VISTAS.filter(v => v.permitido(u));
  if (!vistas.some(v => v.id === APP.vista)) APP.vista = "inicio";
  const scroll = document.querySelector(".pagina")?.scrollTop || 0;
  const pagina = el("main", {class: "pagina"});
  const contenido = el("div", {class: "contenido"});
  pagina.append(contenido);
  vistas.find(v => v.id === APP.vista).pintar(contenido);
  raiz.replaceChildren(el("div", {class: "shell"}, menuLateral(u, vistas), el("div", {class: "zona"}, barraSuperior(vistas), pagina)));
  pagina.scrollTop = scroll;
  if (APP.actSel) abrirTrazabilidad(APP.actSel, false);
}

/* no se vuelve a dibujar mientras hay un menú, un modal, el asistente escribiendo o un campo en edición */
function ocupado() {
  const activo = document.activeElement;
  return Boolean(document.querySelector(".velo, .velo-panel, .menu") || CHAT.escribiendo || (activo && ["TEXTAREA", "INPUT", "SELECT"].includes(activo.tagName)));
}

/* ---------- arranque ---------- */
aplicarTema(temaInicial());
reiniciarFiltros();
guardar();
APP.usuario = CON_SERVIDOR ? SERVIDOR.usuarios[CATALOGO.espacio]
  : APP.usuarios.find(x => x.id === (new URLSearchParams(location.search).get("usuario") || leerUsuario())) || null;
const ruta = location.hash.slice(1);
if (VISTAS.some(v => v.id === ruta)) APP.vista = ruta;
refrescar();
/* cada minuto: con servidor trae lo que hayan marcado los demás; en la demo solo actualiza la hora */
setInterval(() => {
  if (ocupado()) return;
  if (CON_SERVIDOR) recargarEstado();
  else refrescar();
}, 60000);
