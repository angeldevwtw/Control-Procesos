"""Convierte el logo a PNG (Outlook no muestra WebP) y lo deja en base64 para incrustarlo en los correos.

En los correos va sobre una placa blanca con margen y esquinas redondeadas (las esquinas transparentes):
en el modo oscuro de Outlook las imágenes no cambian de color y el logo solo, con su fondo blanco,
se ve como un recuadro pegado al texto. La presentación usa el logo sin placa (LOGO_CORREO.logo)."""
import base64
import io
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "mvp" / "recursos" / "logo_wtw.webp"
SALIDA = RAIZ / "mvp" / "js" / "datos" / "logo_correo.js"
ANCHO = 192  # el doble del ancho con que se muestra (96 px) para que se vea nítido
MARGEN_X, MARGEN_Y, RADIO = 24, 16, 16  # de la placa, también al doble


def a_base64(imagen):
    buffer = io.BytesIO()
    imagen.save(buffer, "PNG", optimize=True)
    return base64.b64encode(buffer.getvalue()).decode(), len(buffer.getvalue())


def main():
    logo = Image.open(ORIGEN).convert("RGB")
    logo = logo.resize((ANCHO, round(logo.height * ANCHO / logo.width)), Image.LANCZOS)
    placa = Image.new("RGBA", (logo.width + 2 * MARGEN_X, logo.height + 2 * MARGEN_Y), (255, 255, 255, 0))
    ImageDraw.Draw(placa).rounded_rectangle((0, 0, placa.width - 1, placa.height - 1), RADIO, fill=(255, 255, 255, 255))
    placa.paste(logo, (MARGEN_X, MARGEN_Y))
    datos_placa, peso_placa = a_base64(placa)
    datos_logo, peso_logo = a_base64(logo)
    # la placa va primero: el servidor toma el primer png: del archivo
    SALIDA.write_text(f'/* Logo en PNG para los correos (generado con scripts/generar_logo_correo.py): png con placa blanca\n'
                      f'   para que en el modo oscuro de Outlook no quede un recuadro blanco pegado al texto; logo sin placa para la presentación. */\n'
                      f'"use strict";\n\nconst LOGO_CORREO = {{ancho: {placa.width // 2}, alto: {placa.height // 2}, png: "{datos_placa}",\n'
                      f'  logo: {{ancho: {logo.width // 2}, alto: {round(logo.height / 2)}, png: "{datos_logo}"}}}};\n',
                      encoding="utf-8")
    print(f"placa {placa.width // 2}x{placa.height // 2} ({peso_placa} bytes), logo ({peso_logo} bytes) -> {SALIDA}")


if __name__ == "__main__":
    main()
