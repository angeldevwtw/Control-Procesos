/* Roles, permisos y usuarios de la demo. */
"use strict";

const EQUIPO_SAC = ["Carolaine", "Lizeth", "Silvana"];

const ROLES = {
  direccion: {nombre: "Dirección", descripcion: "Ve todas las coordinaciones, recibe lo escalado a dirección y define las reglas de escalamiento",
    permisos: ["ver_todo", "alertas_direccion", "reportes", "configurar", "usuarios"]},
  lider: {nombre: "Líder de coordinación", descripcion: "Ve los procesos de su coordinación, recibe lo escalado al líder y ajusta los procesos",
    permisos: ["ver_coordinacion", "alertas_lider", "marcar_equipo", "reportes", "configurar"]},
  analista: {nombre: "Analista", descripcion: "Ve sus actividades, las marca describiendo qué se hizo y recibe alertas de lo que vence",
    permisos: ["ver_propias", "marcar"]},
};
const PERMISOS = {
  ver_todo: "Ver los procesos de todas las coordinaciones", ver_coordinacion: "Ver los procesos de su coordinación", ver_propias: "Ver sus actividades",
  marcar: "Marcar sus actividades como cumplidas", marcar_equipo: "Marcar actividades de su equipo", alertas_lider: "Recibir lo escalado al líder",
  alertas_direccion: "Recibir lo escalado a dirección", reportes: "Ver reportes", configurar: "Ajustar procesos y escalamiento", usuarios: "Administrar usuarios y roles",
};

const coordinacionDe = nombre => EQUIPO_SAC.includes(nombre) ? "Servicio al Cliente" : "Operativa";
const puede = (usuario, permiso) => ROLES[usuario.rol].permisos.includes(permiso);

/* con servidor, el estado trae además las personas del equipo que todavía no tienen actividades (para poder asignárselas) */
function usuarios(estado) {
  const personas = (estado?.personas || []).filter(p => p.rol === "analista");
  const lideres = new Set(Object.values(CATALOGO.lideres));
  const analistas = [...new Set([...CATALOGO.actividades.flatMap(a => a.responsables), ...personas.map(p => p.nombre)])].filter(n => !lideres.has(n)).sort((a, b) => a.localeCompare(b));
  const coordinacion = n => personas.find(p => p.nombre === n)?.coordinacion || coordinacionDe(n);
  const idLider = {Operativa: "lider-op", "Servicio al Cliente": "lider-sac"};
  const direccion = (estado?.personas || []).filter(p => p.rol === "direccion").map(p => ({id: p.nombre, nombre: p.nombre, rol: "direccion", coordinacion: null}));
  return [
    ...(direccion.length ? direccion : [{id: "direccion", nombre: "Dirección de Operaciones", rol: "direccion", coordinacion: null}]),
    /* con servidor cada quien recibe solo los líderes de lo que ve; una coordinación puede estar sin líder mientras se define */
    ...Object.entries(CATALOGO.lideres).filter(([, lider]) => lider).map(([coordinacion, nombre]) =>
      ({id: idLider[coordinacion] || `lider-${coordinacion}`, nombre, rol: "lider", coordinacion})),
    ...analistas.map(n => ({id: n, nombre: n, rol: "analista", coordinacion: coordinacion(n)})),
  ];
}
