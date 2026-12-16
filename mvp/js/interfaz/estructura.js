/* Estructura de la página: pantalla de ingreso, menú lateral, barra superior y menús desplegables. */
"use strict";

/* ---------- pantalla de ingreso ---------- */
function pantallaIngreso() {
  return el("div", {class: "ingreso"}, el("div", {class: "ingreso-caja"},
    el("img", {class: "logo", src: "recursos/logo_wtw.webp", alt: "WTW"}),
    el("h1", {}, "Control de Procesos Empleados"),
    migaContexto(),
    el("p", {}, "Trazabilidad de las actividades periódicas de cada proceso, con alertas que escalan al líder y a la dirección cuando algo no se cumple a tiempo. Versión de demostración: elige con qué usuario entrar."),
    Object.keys(ROLES).map(rol => el("div", {class: "rol-bloque"}, el("h3", {}, ROLES[rol].nombre), el("p", {}, ROLES[rol].descripcion),
      el("div", {class: "usuarios-rol"}, APP.usuarios.filter(x => x.rol === rol).map(x => el("button", {class: "usuario-carta", onclick: () => entrarComo(x.id)}, avatar(x.nombre),
        el("div", {}, el("b", {}, x.nombre), el("small", {}, x.coordinacion || "Todas las coordinaciones")))))))));
}

/* el espacio en uso (País › Grupo empresarial › Empresa › Proyecto); con clic se cambia de espacio */
const migaContexto = () => el("button", {class: "contexto", title: "Espacio de trabajo: cada país, grupo, empresa y proyecto va aparte",
  onclick: e => abrirMenu(e, menuEspacios())}, rutaContexto().map(n => el("span", {}, n)), icono("abajo", 2.5, 12));

function menuEspacios() {
  const espacios = window.ESPACIOS || [];
  return el("div", {class: "menu menu-espacios", "data-origen": "espacios"},
    el("div", {class: "menu-tit"}, "Espacio de trabajo"),
    espacios.map(x => el("button", {class: "menu-item item-espacio", "aria-current": x.espacio === CATALOGO.espacio ? "true" : null, onclick: () => elegirEspacio(x.espacio)},
      el("span", {}, NIVELES_CONTEXTO.map(([k, t]) => el("small", {}, `${t}: `, el("b", {}, x.contexto?.[k] || "—"))), plural(x.actividades.length, "actividad", "actividades")))),
    el("p", {class: "menu-nota"}, "Cada país, grupo, empresa y proyecto es un apartado aparte: sus actividades, marcas, ausencias, usuarios y alertas no se cruzan con los de otro."));
}

/* cambiar de espacio vuelve a cargar todo con el catálogo y los datos guardados de ese espacio */
function elegirEspacio(id) {
  if (id === CATALOGO.espacio) return cerrarMenu();
  try { localStorage.setItem(CLAVE_ESPACIO, id); } catch (e) { /* sin almacenamiento */ }
  location.href = location.pathname + "?espacio=" + encodeURIComponent(id);
}

/* ---------- estructura principal ---------- */
function menuLateral(u, vistas) {
  const alertas = alertasDe(u).total;
  return el("aside", {class: "lateral"},
    el("div", {class: "marca"}, el("img", {class: "logo", src: "recursos/logo_wtw.webp", alt: "WTW"}), el("div", {}, el("b", {}, "Control de Procesos"), el("small", {}, "Seguros de empleados"))),
    el("nav", {}, vistas.map(v => el("button", {class: "nav-item", "aria-current": APP.vista === v.id ? "page" : null, onclick: () => irA(v.id)}, icono(v.icono), el("span", {}, v.texto),
      v.id === "alertas" && alertas ? el("span", {class: "cuenta"}, alertas > 99 ? "99+" : alertas) : null))),
    el("div", {class: "pie-lateral"},
      el("button", {class: "perfil", onclick: e => abrirMenu(e, menuPerfil(u))}, avatarAnimado(u.nombre), el("div", {}, el("b", {}, u.nombre), el("small", {}, ROLES[u.rol].nombre + (u.coordinacion ? ` · ${u.coordinacion}` : "")))),
      CON_SERVIDOR ? null : el("p", {class: "demo"}, "Demo con datos de ejemplo · ", el("button", {onclick: reiniciarDemo}, "Reiniciar"))));
}

function barraSuperior(vistas) {
  const actual = vistas.find(v => v.id === APP.vista);
  const buscador = el("input", {type: "search", placeholder: "Buscar proceso, actividad o responsable…", value: APP.procesos.buscar, "aria-label": "Buscar procesos",
    onkeydown: e => { if (e.key === "Enter") { APP.procesos.buscar = e.target.value.trim(); irA("procesos"); } }});
  return el("header", {class: "barra"},
    el("button", {class: "icono-boton menu-movil", "aria-label": "Menú", onclick: e => abrirMenu(e, menuMovil(vistas))}, icono("menu")),
    el("div", {class: "miga"}, migaContexto(), el("span", {}, actual.texto)),
    el("div", {class: "buscador"}, icono("buscar", 2, 16), buscador),
    el("div", {class: "fecha-hoy"}, icono("calendario", 2, 15), fmtFechaLarga(APP.ahora)),
    el("button", {class: "boton-ayuda", title: "Qué significa cada estado, los filtros y esta pantalla", onclick: () => abrirAyuda()}, icono("ayuda", 2, 16), el("span", {}, "¿Cómo funciona?")),
    el("button", {class: "icono-boton cambiar-tema", title: temaOscuro() ? "Modo claro" : "Modo oscuro", "aria-label": temaOscuro() ? "Cambiar a modo claro" : "Cambiar a modo oscuro",
      onclick: alternarTema}, icono(temaOscuro() ? "sol" : "luna", 2, 17)));
}

/* el menú desplegable vive fuera de #app; se cierra al hacer clic afuera o cada vez que la app se vuelve a dibujar */
let menuAbierto = null;

function cerrarMenu() {
  if (!menuAbierto) return;
  menuAbierto.nodo.remove();
  document.removeEventListener("click", menuAbierto.alClicAfuera);
  menuAbierto = null;
}

function abrirMenu(evento, contenido) {
  evento.stopPropagation();
  const mismo = menuAbierto?.nodo.dataset.origen === contenido.dataset.origen;
  cerrarMenu();
  if (mismo) return;
  document.body.append(contenido);
  const r = evento.currentTarget.getBoundingClientRect();
  contenido.style.left = `${Math.max(8, Math.min(r.left, innerWidth - contenido.offsetWidth - 8))}px`;
  contenido.style.top = r.top > innerHeight / 2 ? `${r.top - contenido.offsetHeight - 6}px` : `${r.bottom + 6}px`;
  const alClicAfuera = e => { if (!contenido.contains(e.target)) cerrarMenu(); };
  menuAbierto = {nodo: contenido, alClicAfuera};
  setTimeout(() => { if (menuAbierto?.nodo === contenido) document.addEventListener("click", alClicAfuera); }, 0);
}

function menuPerfil(u) {
  const r = ROLES[u.rol];
  return el("div", {class: "menu", "data-origen": "perfil"},
    el("div", {class: "menu-tit"}, "Lo que puede hacer"),
    el("ul", {class: "menu-lista"}, r.permisos.map(p => el("li", {}, PERMISOS[p]))),
    el("div", {class: "menu-tit"}, "Tu avatar"),
    el("div", {class: "elegir-avatar"}, [["mujer", "Mujer"], ["hombre", "Hombre"], ["neutro", "Neutro"]].map(([tipo, texto]) =>
      el("button", {class: "opcion-avatar", "aria-pressed": String((APP.estado.avatares?.[u.nombre] || "neutro") === tipo), title: texto,
        onclick: () => { definirAvatar(APP.estado, u.nombre, tipo); guardar(); refrescar(); }}, avatarPersona(u.nombre, tipo, 34), el("small", {}, texto)))),
    CON_SERVIDOR ? [
      el("a", {class: "menu-item", href: "ingreso#clave"}, icono("config"), "Cambiar mi clave"),
      el("button", {class: "menu-item", onclick: cerrarSesion}, icono("salir"), "Cerrar sesión"),
    ] : [
      el("button", {class: "menu-item", onclick: () => entrarComo(null)}, icono("usuarios"), "Cambiar de usuario"),
      el("button", {class: "menu-item", onclick: reiniciarDemo}, icono("salir"), "Reiniciar demo"),
    ]);
}

const menuMovil = vistas => el("div", {class: "menu", "data-origen": "movil"},
  vistas.map(v => el("button", {class: "menu-item", onclick: () => irA(v.id)}, icono(v.icono), v.texto)));
