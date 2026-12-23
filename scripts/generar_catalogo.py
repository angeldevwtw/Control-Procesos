"""
PROYECTO:       29_Empleados_Control - Control de Procesos Empleados
SCRIPT:         generar_catalogo.py
DESARROLLADOR:  Ángel Ramos
ÁREA:           Seguros de Empleados
CREADO:         2026-11-24
MODIFICADO:     2026-12-22
VERSIÓN:        2.3.0
DESCRIPCIÓN:    Convierte las actividades priorizadas del check list (letra roja) en el catálogo que usa la demo, con la
                fecha de entrega que respondieron los líderes; mientras no la confirmen, la actividad queda marcada
                "fecha por confirmar" con la sugerida del check list o, si no hay, a fin de mes (o fin de quincena).
ENTRADAS:       Insumos/check list actividades procesos empleados - priorización.xlsx;
                Entregas/Fechas de entrega - actividades priorizadas.xlsx (si existe);
                Insumos/Actividades Empleados.xlsx (si existe: las adicionales de actividades_adicionales.py)
SALIDAS:        mvp/js/datos/catalogo.js; Logs/catalogo.log
DEPENDENCIAS:   openpyxl
HISTORIAL:      1.0.0 (2026-11-24) catálogo de las 196 actividades del check list antiguo
                2.0.0 (2026-12-04) solo las 32 actividades priorizadas, con riesgos, obligación de WTW, factores que
                      impiden la ejecución y la fecha de entrega
                2.1.0 (2026-12-04) espacio País › Grupo empresarial › Empresa › Proyecto y filial que hace cada actividad
                2.2.0 (2026-12-11) sin filial en el archivo de fechas, la hace Empleados (decisión del 11 dic, de momento)
                2.3.0 (2026-12-22) suma las otras actividades en rojo (A101 en adelante) y la coordinación Servicio al Cliente
"""
import json
from datetime import datetime

from actividades_adicionales import LIDER_SERVICIO_AL_CLIENTE, adicionales
from checklist_priorizado import COORDINACION, FILIALES, MESES, RAIZ, clave, leer_fechas, leer_priorizadas, limpiar

SALIDA = RAIZ / "mvp" / "js" / "datos" / "catalogo.js"
LOG = RAIZ / "Logs" / "catalogo.log"
LIDERES = {COORDINACION: "Juliana Zapata", "Servicio al Cliente": LIDER_SERVICIO_AL_CLIENTE}
# el espacio de este check list: cada País › Grupo empresarial › Empresa › Proyecto es un apartado aparte, sus datos no se cruzan
CONTEXTO = {"pais": "Colombia", "grupo": "Grupo Cibest", "empresa": "Bancolombia", "proyecto": "Empleados"}
ESPACIO = "co-grupo-cibest-bancolombia-empleados"


FILIAL_POR_DEFECTO = "Empleados"  # 11 dic: de momento todas las hace Empleados; se cambia por actividad en el archivo de fechas o en la app


def filial(respuesta):
    """La filial que hace el proceso, según el archivo de fechas; si no la dicen, FILIAL_POR_DEFECTO."""
    valor = limpiar(respuesta.get("Filial que lo hace")) if respuesta else ""
    return next((f for f in FILIALES if f.lower() == valor.lower()), FILIAL_POR_DEFECTO)


def dia(valor):
    try:
        n = int(float(valor))
    except (TypeError, ValueError):
        return None
    return n if 1 <= n <= 31 else None


def regla(act, respuesta):
    """La regla de fechas: lo que respondieron en el archivo de fechas o, si no está, lo que sugiere el check list."""
    tipo = act["periodicidad"].lower()
    tipo = tipo if tipo in ("mensual", "quincenal", "anual") else "mensual"
    if respuesta:
        primera = (dia(respuesta.get("Desde el día")) or 1, dia(respuesta.get("Día de entrega")))
        hasta2 = dia(respuesta.get("2ª entrega: día"))
        segunda = (dia(respuesta.get("2ª entrega: desde el día")) or min(31, (primera[1] or 15) + 1), hasta2)
        habil = limpiar(respuesta.get("Tipo de día")).lower().startswith("h")
        mes = limpiar(respuesta.get("Mes (anuales)")).capitalize()
    else:
        primera, segunda, habil, mes = (act["pista"] or (1, None)), (None, None), False, ""
    cortes = [list(c) for c in (primera, segunda) if c[1]]
    salida = {"tipo": tipo}
    if tipo == "quincenal":
        if cortes:
            salida["cortes"] = cortes
    elif tipo == "mensual":
        salida["desde"], salida["hasta"] = cortes[0] if cortes else (1, 31)
    else:
        if mes in MESES:
            salida["mes"] = MESES.index(mes)
        if cortes:
            salida["desde"], salida["hasta"] = cortes[0]
    if habil and cortes:
        salida["habil"] = True
    return salida


def actividad_catalogo(act, respuesta):
    confirmada = respuesta and limpiar(respuesta.get("¿Confirmada?")).lower() in ("si", "sí")
    return {
        "id": act["id"], "ramo": act["ramo"], "proceso": act["proceso"], "actividad": act["actividad"],
        "periodicidad": act["actividad_original"] if act["pista"] else act["periodicidad"],
        "regla": regla(act, respuesta),
        "fechaPorConfirmar": not confirmada,
        "comentarioFecha": limpiar(respuesta.get("Comentario")) if respuesta else "",
        "insumo": act["insumo"], "entregable": act["entregable"],
        "responsables": act["responsables"], "backup": act["suplentes"][0] if act["suplentes"] else "",
        "coordinacion": COORDINACION, "filial": filial(respuesta), "aseguradora": act["aseguradora"], "observaciones": act["observaciones"],
        "riesgos": act["riesgos"], "obligacion": act["obligacion"], "factores": act["factores"],
    }


def main():
    respuestas = leer_fechas()
    actividades = [actividad_catalogo(a, respuestas.get(clave(a["hoja"], a["actividad_original"])))
                   for a in leer_priorizadas()]
    actividades += adicionales()[0]
    catalogo = {"espacio": ESPACIO, "contexto": CONTEXTO, "filiales": list(FILIALES), "lideres": LIDERES, "actividades": actividades}
    # cada espacio se suma a window.ESPACIOS; datos/espacio.js elige cuál se usa
    SALIDA.write_text("(window.ESPACIOS = window.ESPACIOS || []).push(" + json.dumps(catalogo, ensure_ascii=False, indent=1) + ");\n",
                      encoding="utf-8")
    por_confirmar = sum(a["fechaPorConfirmar"] for a in actividades)
    sin_filial = sum(not a["filial"] for a in actividades)
    resumen = (f"{len(actividades)} actividades priorizadas, {por_confirmar} con fecha por confirmar, {sin_filial} sin filial"
               f" ({len(respuestas)} filas en el archivo de fechas) -> {SALIDA.relative_to(RAIZ)}")
    LOG.parent.mkdir(exist_ok=True)
    with LOG.open("a", encoding="utf-8") as log:
        log.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} {resumen}\n")
    print(resumen)


if __name__ == "__main__":
    main()
