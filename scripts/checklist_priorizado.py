"""
PROYECTO:       29_Empleados_Control - Control de Procesos Empleados
SCRIPT:         checklist_priorizado.py
DESARROLLADOR:  Ángel Ramos
ÁREA:           Seguros de Empleados
CREADO:         2026-12-04
MODIFICADO:     2026-12-04
VERSIÓN:        1.1.0
DESCRIPCIÓN:    Lee las actividades priorizadas del check list (las filas en letra roja) y el archivo de fechas de entrega
                que responden los líderes. Lo usan generar_catalogo.py y generar_preguntas_fechas.py.
ENTRADAS:       Insumos/check list actividades procesos empleados - priorización.xlsx;
                Entregas/Fechas de entrega - actividades priorizadas.xlsx (si ya existe)
SALIDAS:        ninguna: solo funciones de lectura
DEPENDENCIAS:   openpyxl
HISTORIAL:      1.0.0 (2026-12-04) primera versión con la priorización del 4 de diciembre
                1.1.0 (2026-12-04) lista de filiales
"""
import re
import unicodedata
from pathlib import Path

from openpyxl import load_workbook

RAIZ = Path(__file__).resolve().parent.parent
PRIORIZACION = RAIZ / "Insumos" / "check list actividades procesos empleados - priorización.xlsx"
FECHAS = RAIZ / "Entregas" / "Fechas de entrega - actividades priorizadas.xlsx"
HOJA_FECHAS = "Fechas de entrega"

RAMOS = {"AUTOS": "Autos", "SALUD": "Salud", "HOGAR VOL": "Hogar voluntario", "VIDA VOLV": "Vida voluntaria",
         "AUXILIOS": "Auxilios de salud", "PATRONALES": "Patronales"}
COORDINACION = "Operativa"
ROJO = "FFFF0000"
# una fila es priorizada si casi toda va en rojo; en AUTOS fila 5 solo una celda está en rojo y no cuenta
MIN_CELDAS_ROJAS = 3

SEMANAS = [("primera", 1, 7), ("segunda", 8, 14), ("tercer", 15, 21), ("cuarta", 22, 31), ("ultima", 22, 31)]
MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre",
         "Noviembre", "Diciembre"]
TIPOS_DIA = ("Calendario", "Hábil")
# la filial que hace cada proceso; se pregunta en el archivo de fechas
FILIALES = ("Empleados", "Sufi", "Leasing", "Bancolombia")


def sin_tildes(texto):
    return "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn").lower()


def limpiar(valor):
    return re.sub(r"\s+", " ", str(valor)).strip() if valor is not None else ""


def oracion(valor):
    texto = limpiar(valor)
    return texto[:1].upper() + texto[1:]


def es_roja(celda):
    color = celda.font.color if celda.font else None
    return celda.value is not None and color is not None and color.type == "rgb" and color.rgb == ROJO


def pista_de_fecha(actividad):
    """La ventana que trae el nombre de la actividad ("primera semana mes 1- 6") y el nombre sin ese pedazo."""
    plano = sin_tildes(actividad)
    corte = re.search(r"\(?\s*(primera|segunda|tercera?|cuarta|ultima)\s+semana", plano)
    if not corte:
        return None, actividad
    nombre = limpiar(actividad[:corte.start()]).rstrip(" (-")
    rango = re.search(r"(\d{1,2})\s*-\s*(\d{1,2})", plano[corte.start():])
    if rango:
        return (int(rango[1]), int(rango[2])), nombre
    semana = next((desde, hasta) for clave, desde, hasta in SEMANAS if plano[corte.start():].lstrip(" (").startswith(clave))
    return semana, nombre


def personas(texto):
    """'Manuela Zuluaga /Lorena Valencia' -> dos personas; lo que dice 'pendiente ...' no es una persona todavía."""
    return [limpiar(p) for p in re.split(r"/", texto or "") if limpiar(p) and "pendiente" not in sin_tildes(p)]


def leer_priorizadas(ruta=PRIORIZACION):
    libro = load_workbook(ruta)
    actividades = []
    for hoja in libro.worksheets:
        encabezado = [sin_tildes(limpiar(c.value)) for c in hoja[1]]

        def columna(fila, *claves):
            for i, titulo in enumerate(encabezado):
                if any(titulo.startswith(clave) for clave in claves):
                    return limpiar(fila[i].value)
            return ""

        for fila in hoja.iter_rows(min_row=2):
            if sum(es_roja(c) for c in fila) < MIN_CELDAS_ROJAS:
                continue
            original = columna(fila, "actividad")
            pista, nombre = pista_de_fecha(original)
            proceso = columna(fila, "proceso")
            actividades.append({
                "hoja": hoja.title, "fila": fila[0].row,
                "ramo": RAMOS.get(hoja.title.strip(), hoja.title.strip().title()),
                "proceso": oracion(re.split(r"\s*-\s*", proceso, maxsplit=1)[-1]),
                "actividad": oracion(nombre), "actividad_original": original,
                "aseguradora": columna(fila, "aseguradora"),
                "periodicidad": oracion(columna(fila, "periodicidad")),
                "insumo": oracion(columna(fila, "insumo")), "entregable": oracion(columna(fila, "entregable")),
                "cargo": columna(fila, "responsable cargo"),
                "responsables": personas(columna(fila, "nombre")),
                "suplentes": personas(columna(fila, "suplente")),
                "observaciones": oracion(columna(fila, "observaciones")),
                "riesgos": columna(fila, "riesgos"), "obligacion": oracion(columna(fila, "obligacion")),
                "factores": oracion(columna(fila, "factores")),
                "pista": pista,
            })
    for n, act in enumerate(actividades, 1):
        act["id"] = f"A{n:03d}"
    return actividades


def clave(hoja, actividad_original):
    return limpiar(hoja).upper(), sin_tildes(limpiar(actividad_original))


def leer_fechas(ruta=FECHAS):
    """Respuestas del archivo de fechas por (hoja, actividad del check list); vacío si todavía no existe."""
    if not Path(ruta).exists():
        return {}
    hoja = load_workbook(ruta, data_only=True)[HOJA_FECHAS]
    titulos = [limpiar(c.value) for c in hoja[1]]
    respuestas = {}
    for fila in hoja.iter_rows(min_row=2, values_only=True):
        dato = dict(zip(titulos, fila))
        if dato.get("Hoja") and dato.get("Actividad en el check list"):
            respuestas[clave(dato["Hoja"], dato["Actividad en el check list"])] = dato
    return respuestas
