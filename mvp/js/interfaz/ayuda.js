/* Ayuda: qué significa cada estado, resultado y nivel (al pasar el mouse) y la ventana "¿Cómo funciona?" con lo general,
   los filtros y lo que se hace en la pantalla abierta según el rol. */
"use strict";

const diasHabiles = n => `${fmtNum(n)} ${n === 1 ? "día hábil" : "días hábiles"}`;

/* explicación corta de cada término; los niveles dependen de la regla de escalamiento vigente */
function ayudaTermino(termino) {
  const e = APP.estado.escalamiento;
  return {
    "Próxima a vencer": "Vence más adelante. Se puede marcar desde que abre.",
    "Vence hoy": "Hoy es el último día para que quede a tiempo.",
    "Vencida": "Pasó la fecha sin marcarse y ya está escalando.",
    "Por revisar": "Ya se marcó y espera que la líder la apruebe. Si vence sin aprobar, sigue escalando.",
    "Cumplida": "La líder aprobó la marca; el resultado dice si fue a tiempo o tarde.",
    "Por vencer": "La próxima ejecución vence hoy o en 2 días hábiles.",
    "A tiempo": "Aprobada por la líder a más tardar el día que vencía.",
    "Tarde": "Aprobada después del vencimiento.",
    "Sin cumplir": "Venció y no se ha marcado o la líder no ha aprobado la marca.",
    "Con atraso": "Tiene al menos una ejecución vencida sin marcar.",
    "Al día": "Nada vencido y lo próximo no vence en los siguientes 2 días hábiles.",
    "Sin programar": "No tiene fechas en el periodo (por ejemplo, una anual sin mes definido).",
    "Analista": "Vencida que solo le ha llegado al responsable.",
    "Líder": `Lleva más de ${diasHabiles(e.lider)} de atraso: ya le llegó al líder.`,
    "Dirección": `Lleva más de ${diasHabiles(e.direccion)} de atraso: ya le llegó a la dirección.`,
  }[termino];
}

/* explicación con las fechas de una ejecución concreta */
function explicarEjecucion(ej) {
  const vence = fmtFecha(ej.vence), faltan = habilesEntre(APP.ahora, ej.vence);
  if (ej.cumplimiento) return `Aprobada el ${fmtFecha(ej.cumplimiento.fecha)}${ej.cumplimiento.revision?.por ? ` por ${ej.cumplimiento.revision.por}` : ""}; la marcó ${ej.cumplimiento.por}${ej.resultado === "Tarde" ? `. Quedó tarde: vencía el ${vence}` : ""}.`;
  if (ej.porRevisar) return `${ej.porRevisar.por} la marcó el ${fmtFecha(new Date(ej.porRevisar.fecha))}. Falta que la líder la apruebe${ej.atraso ? `: ya lleva ${diasHabiles(ej.atraso)} de atraso` : ` antes del ${vence} para que quede a tiempo`}.`;
  if (ej.estado === "Próxima a vencer") return iso(ej.inicio) > iso(APP.ahora) ? `Abre el ${fmtFecha(ej.inicio)} y vence el ${vence}. Antes de abrir no se puede marcar.`
    : `Ya se puede hacer. Vence el ${vence}: falta${faltan === 1 ? "" : "n"} ${diasHabiles(faltan)}.`;
  if (ej.estado === "Vence hoy") return "Hoy es el último día para que quede a tiempo.";
  const fechas = fechasEscalamiento(APP.estado, ej), siguiente = NIVELES.slice(NIVELES.indexOf(ej.nivel) + 1)[0];
  const quien = {Analista: "al responsable", "Líder": "al responsable y al líder", "Dirección": "al responsable, al líder y a la dirección"}[ej.nivel];
  return `Venció el ${vence} y lleva ${diasHabiles(ej.atraso)} de atraso: ya le llegó ${quien}.`
    + (siguiente ? ` Si no se marca, le llega ${siguiente === "Líder" ? "al líder" : "a la dirección"} el ${fmtFecha(fechas[siguiente])}.` : "");
}

/* ---------- ventana "¿Cómo funciona?" ---------- */
const parrafos = (...lineas) => lineas.filter(Boolean).map(t => el("p", {}, t));
const puntos = (...lineas) => el("ul", {class: "ayuda-puntos"}, lineas.filter(Boolean).map(t => el("li", {}, t)));

function ayudaEstados() {
  const pasos = [
    ["Próxima a vencer", "Todavía no es el último día", "Del 1 al 6"], ["Vence hoy", "Último día", "Día 7"],
    ["Por revisar", "Se marcó; falta que la líder apruebe", "Cuando se marque"], ["Cumplida", "La líder aprobó, a tiempo o tarde", "Cuando se apruebe"],
    ["Vencida", "Pasó la fecha sin cumplirse", "Día 8"],
  ];
  return [
    ...parrafos("Cada actividad se repite según su periodicidad, y cada vez que le toca tiene una fecha en que abre y otra en que vence. "
      + "Mientras corre ese plazo pasa por estos estados. Ejemplo con una mensual de “primera semana” (abre el 1, vence el 7):"),
    el("ol", {class: "ayuda-linea"}, pasos.map(([estado, cuando, ejemplo]) => el("li", {}, chip(estado), el("b", {}, cuando), el("small", {}, ejemplo)))),
    ...parrafos("Doble check: quien hace la actividad la marca y la líder de la coordinación la aprueba o la devuelve con un comentario. "
      + "Si la aprueba a más tardar el día que vence queda A tiempo; si la aprueba después, Tarde. Mientras la líder esté ausente, aprueba la líder de reemplazo que se dejó en su ausencia.",
      "Al pasar el mouse por cualquier estado verás qué significa y, en la Agenda, sus fechas. ",
      "Si el responsable está ausente (vacaciones, incapacidad o permiso registrados en el Calendario), la ejecución pasa a su backup; si no tiene backup o también está ausente, al líder."),
  ];
}

function ayudaEscalamiento(u) {
  const e = APP.estado.escalamiento;
  return [
    ...parrafos("Una actividad vencida sin marcar va subiendo de nivel según los días hábiles de atraso:"),
    el("ol", {class: "ayuda-escalones"},
      el("li", {}, chipNivel("Analista"), el("span", {}, "Desde el día siguiente al vencimiento le llega al responsable.")),
      el("li", {}, chipNivel("Líder"), el("span", {}, `Después de ${diasHabiles(e.lider)} de atraso le llega también al líder de la coordinación.`)),
      el("li", {}, chipNivel("Dirección"), el("span", {}, `Después de ${diasHabiles(e.direccion)} de atraso le llega a la dirección.`))),
    puntos("Deja de escalar cuando la líder aprueba la marca.", "Se cuentan solo días hábiles: sin fines de semana ni festivos de Colombia.",
      puede(u, "configurar") ? "La regla general y la de cada actividad se ajustan en Configuración." : "La regla la define la dirección; cada actividad puede tener la suya."),
  ];
}

function ayudaFiltros() {
  return [puntos(
    "Pastillas (Estado, Nivel, Resultado): un clic filtra y otro clic sobre la misma lo quita. El número es cuántas hay con ese valor.",
    "Las listas desplegables, la búsqueda y las pastillas se combinan entre sí; “Limpiar” las quita todas.",
    "En Reportes, un clic en una barra, un segmento o una celda filtra todo el tablero; arriba quedan los filtros activos para quitarlos uno por uno.",
    "El buscador de la barra superior busca en Procesos por actividad, proceso, ramo o responsable.",
    "Las tarjetas de cifras que cambian al pasar el mouse también filtran o llevan a su detalle.")];
}

const AYUDA_PANTALLA = {
  inicio: u => esAnalista(u)
    ? puntos("Arriba: lo que vence hoy, lo vencido, lo de los próximos 5 días y tu porcentaje a tiempo del mes.",
      "“Por hacer hoy” trae lo vencido primero; con el cuadro de la izquierda lo marcas.", "Clic en una actividad para ver su trazabilidad.")
    : puntos("Arriba: el cumplimiento del mes frente a la meta, lo escalado a tu nivel y las actividades con atraso.",
      "“Escalado a ti” ordena lo vencido por días de atraso; clic para ver su trazabilidad.",
      "El cumplimiento por responsable y la tendencia llevan a Reportes con ese filtro."),
  procesos: u => puntos("El check list agrupado por ramo, con la periodicidad, el responsable, la última y la próxima ejecución y el estado de cada actividad.",
    "Clic en una actividad abre su trazabilidad: la ficha del proceso y la historia de cada ejecución con quién la marcó y qué se hizo.",
    "Filtra por coordinación, filial, ramo, proceso, periodicidad, responsable o estado.",
    puedeEditarActividades(u) ? "«Nueva actividad» crea una con sus fechas y responsables; en su ficha, «Editar actividad» la cambia y «Dar de baja» deja de exigirla desde hoy. Un cambio de fechas rige desde el día que elijas: lo que vence antes sigue con las fechas de antes. Cada cambio queda en la ficha con quién lo hizo." : null),
  agenda: u => puntos("Arriba, el cumplimiento del mes: lo vencido sin marcar y lo cumplido. Abajo, la semana: lo que vence hoy y en los próximos 5 días hábiles; al final, el resto del mes.",
    `Con el cuadro de la izquierda la marcas como cumplida y describes qué se hizo (obligatorio). ${esAnalista(u) ? "Solo puedes marcar las tuyas." : "Puedes marcar las de tu equipo."}`,
    "No se puede marcar lo que todavía no abre. Cambia de mes con Anterior, Actual y Siguiente."),
  calendario: u => puntos("Mes: cada día muestra puntos con cuántas ejecuciones vencen, por estado; los festivos y las ausencias se marcan en el día. Clic en un día para ver sus actividades.",
    "Semana: la matriz de actividades por día de lunes a viernes; clic en una celda para ver el detalle de esa ejecución.",
    `Ausencias: ${puede(u, "configurar") ? "registra las de tu equipo" : "registra las tuyas"}. Mientras dure, lo que vence pasa al backup o, si no hay, al líder.`,
    "Al registrarla se ve a quién pasa cada tarea y se prepara el correo de aviso; la franja dice si ya se avisó o falta. Quien recibe las tareas ve un aviso en su Inicio, Agenda y Calendario, y el envío automático le manda el correo el primer día hábil de la ausencia."),
  alertas: u => esAnalista(u)
    ? puntos("Lo vencido a tu cargo con el nivel al que llegó y cuándo sube al siguiente.", "Los avisos por correo los envían tu líder y la dirección; a ti solo te llegan.")
    : puntos("Lo vencido que llegó a tu nivel, a quién se notificó y cuándo sube al siguiente.",
      "“Avisar” y “Resumen por correo” muestran la vista previa y descargan el borrador para Outlook.",
      "“Enviar a cargos altos” arma el informe para el nivel de arriba; los destinatarios se pueden cambiar."),
  reportes: () => puntos("Los segmentadores de arriba (periodo, coordinación, filial, ramo, proceso, responsable, periodicidad, resultado) filtran todo.",
    "Con «Elegir fechas» se ve cualquier rango, por la fecha en que vence cada ejecución. Generar reporte arma el reporte del periodo elegido, con su lectura, para abrirlo en Outlook y enviarlo.",
    "Las cifras se comparan con el periodo anterior de igual duración; el mapa de calor muestra el % a tiempo de cada ramo por mes.",
    "La matriz Ramo › Proceso › Actividad se despliega con clic, y “Exportar detalle” descarga lo filtrado."),
  config: () => puntos("Escalamiento: los días hábiles para llegar al líder y a la dirección, y la meta de cumplimiento.",
    "Por completar: las actividades sin fecha de entrega confirmada y el mes de las anuales.",
    "Equipo: agregar personas, su correo y su cuenta (la líder, las analistas de su coordinación). Coordinaciones y filiales (dirección): crearlas, renombrarlas, asignar la líder u ordenarlas. Banderas (dirección): las marcas que luego se ponen a cada actividad.",
    "Historial (dirección): quién administró qué. Roles: qué puede hacer cada uno. Asistente: cómo responde el chat."),
};

function abrirAyuda(pestana = "pantalla") {
  const u = APP.usuario, vista = VISTAS.find(v => v.id === APP.vista);
  const pestanas = [["pantalla", vista.texto], ["estados", "Estados"], ["escalamiento", "Escalamiento"], ["filtros", "Filtros"]];
  const cuerpo = el("div", {class: "ayuda"});
  const pintar = actual => cuerpo.replaceChildren(
    el("div", {class: "pestanas", role: "tablist"}, pestanas.map(([id, texto]) =>
      el("button", {role: "tab", "aria-selected": String(id === actual), onclick: () => pintar(id)}, texto))),
    el("div", {class: "ayuda-cuerpo"},
      actual === "pantalla" ? [AYUDA_PANTALLA[vista.id](u)] : actual === "estados" ? ayudaEstados() : actual === "escalamiento" ? ayudaEscalamiento(u) : ayudaFiltros(),
      el("p", {class: "ayuda-pie"}, mascota(22), "¿Otra duda? Pregúntale al asistente, abajo a la derecha.")));
  pintar(pestana);
  modal("¿Cómo funciona?", `${ROLES[u.rol].nombre} · ${vista.texto}`, cuerpo, cerrar => [el("button", {class: "boton primario", onclick: cerrar}, "Entendido")]);
}
