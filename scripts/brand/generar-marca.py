# Genera las piezas de marca de Revisando Promesas (icono, logotipo, imagen para compartir) de forma determinista.
# Identidad: docs/14-identidad-visual.md y docs/17-marca-y-comunicacion.md. Sin colores de partido ni símbolos oficiales.
# Uso (desde la raíz): python -I scripts/brand/generar-marca.py
# Necesita Pillow y la letra Georgia (instalada en Windows). Escribe en apps/web/public/.
import os
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'apps', 'web', 'public')
PRENSA = os.path.join(OUT, 'prensa')
os.makedirs(PRENSA, exist_ok=True)

# Colores de theme.css (modo oscuro y claro).
BG, SURFACE, LINE, TEXT, MUTED, ACCENT = '#111316', '#1a1d21', '#2e3339', '#ecebe6', '#aeb0b3', '#a9bfd4'
L_BG, L_TEXT, L_ACCENT, L_MUTED = '#f4f3ef', '#1d1d1b', '#34495e', '#55544e'

FONTS = 'C:/Windows/Fonts'
def font(name, size):
    path = os.path.join(FONTS, name)
    if not os.path.exists(path):
        sys.exit(f'Falta la letra {path}')
    return ImageFont.truetype(path, size)

# ── Icono: tres barras (datos) dentro de una lupa (auditar). Neutral: sin marca de «cumplido» ni colores de estado.
# Geometría en una rejilla de 64 × 64 (la misma que favicon.svg).
ICON_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Revisando Promesas">
  <rect width="64" height="64" rx="14" fill="#111316"/>
  <circle cx="28" cy="28" r="17" fill="none" stroke="#a9bfd4" stroke-width="5"/>
  <line x1="40.5" y1="40.5" x2="53" y2="53" stroke="#a9bfd4" stroke-width="7" stroke-linecap="round"/>
  <rect x="19" y="27" width="4.5" height="10" rx="1.5" fill="#ecebe6"/>
  <rect x="25.75" y="21" width="4.5" height="16" rx="1.5" fill="#ecebe6"/>
  <rect x="32.5" y="24" width="4.5" height="13" rx="1.5" fill="#ecebe6"/>
</svg>
"""

def icon(size, bg=BG, ring=ACCENT, bars=TEXT, radius=True):
    s = 8  # sobremuestreo para bordes suaves
    W = size * s
    k = W / 64
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if radius:
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=14 * k, fill=bg)
    else:
        d.rectangle([0, 0, W, W], fill=bg)
    d.ellipse([(28 - 17) * k, (28 - 17) * k, (28 + 17) * k, (28 + 17) * k], outline=ring, width=round(5 * k))
    d.line([40.5 * k, 40.5 * k, 53 * k, 53 * k], fill=ring, width=round(7 * k))
    r = 3.5 * k
    for cx, cy in ((40.5, 40.5), (53, 53)):
        d.ellipse([cx * k - r, cy * k - r, cx * k + r, cy * k + r], fill=ring)
    for x, y, h in ((19, 27, 10), (25.75, 21, 16), (32.5, 24, 13)):
        d.rounded_rectangle([x * k, y * k, (x + 4.5) * k, (y + h) * k], radius=1.5 * k, fill=bars)
    return im.resize((size, size), Image.LANCZOS)

def wordmark(draw, x, y, size, text_color, accent_color):
    f = font('georgiab.ttf', size)
    draw.text((x, y), 'Revisando ', font=f, fill=text_color)
    w = draw.textlength('Revisando ', font=f)
    draw.text((x + w, y), 'Promesas', font=f, fill=accent_color)
    return w + draw.textlength('Promesas', font=f)

# Iconos
open(os.path.join(OUT, 'favicon.svg'), 'w', encoding='utf-8', newline='\n').write(ICON_SVG)
icon(48).save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])
icon(180, radius=False).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'))
icon(512).save(os.path.join(OUT, 'icon-512.png'))
icon(1024).save(os.path.join(PRENSA, 'icono-1024.png'))
icon(400, radius=False).convert('RGB').save(os.path.join(PRENSA, 'avatar-redes-400.png'))  # foto de perfil (las redes la recortan en círculo)

# Logotipo horizontal (icono + nombre), en oscuro y en claro, con fondo y transparente.
def logo(bg, text_color, accent_color, ring, bars, icon_bg, transparent=False):
    f = font('georgiab.ttf', 150)
    probe = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    W, H = int(390 + probe.textlength('Revisando Promesas', font=f) + 70), 400
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0) if transparent else bg)
    im.alpha_composite(icon(280, bg=icon_bg, ring=ring, bars=bars, radius=icon_bg != bg), (60, 60))
    d = ImageDraw.Draw(im)
    wordmark(d, 390, 118, 150, text_color, accent_color)
    return im

logo(BG, TEXT, ACCENT, ACCENT, TEXT, BG).convert('RGB').save(os.path.join(PRENSA, 'logo-fondo-oscuro.png'))
logo(L_BG, L_TEXT, L_ACCENT, L_ACCENT, L_TEXT, L_BG).convert('RGB').save(os.path.join(PRENSA, 'logo-fondo-claro.png'))
logo(None, L_TEXT, L_ACCENT, ACCENT, TEXT, BG, transparent=True).save(os.path.join(PRENSA, 'logo-transparente.png'))

LOGO_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 100" role="img" aria-label="Revisando Promesas">
  <g transform="translate(15 15) scale(1.09375)">
    <rect width="64" height="64" rx="14" fill="#111316"/>
    <circle cx="28" cy="28" r="17" fill="none" stroke="#a9bfd4" stroke-width="5"/>
    <line x1="40.5" y1="40.5" x2="53" y2="53" stroke="#a9bfd4" stroke-width="7" stroke-linecap="round"/>
    <rect x="19" y="27" width="4.5" height="10" rx="1.5" fill="#ecebe6"/>
    <rect x="25.75" y="21" width="4.5" height="16" rx="1.5" fill="#ecebe6"/>
    <rect x="32.5" y="24" width="4.5" height="13" rx="1.5" fill="#ecebe6"/>
  </g>
  <text x="97" y="64" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="37" fill="#1d1d1b">Revisando <tspan fill="#34495e">Promesas</tspan></text>
</svg>
"""
open(os.path.join(PRENSA, 'logo.svg'), 'w', encoding='utf-8', newline='\n').write(LOGO_SVG)

# Imagen para compartir (Open Graph, 1200 × 630): nombre, lema, frase y aviso de independencia.
def share_image(path, title, subtitle):
    W, H = 1200, 630
    im = Image.new('RGBA', (W, H), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 8], fill=ACCENT)
    im.alpha_composite(icon(120), (72, 72))
    wordmark(d, 216, 96, 64, TEXT, ACCENT)
    d.text((72, 250), title, font=font('georgiab.ttf', 54), fill=TEXT)
    y = 330
    for line in subtitle:
        d.text((72, y), line, font=font('segoeui.ttf', 32), fill=MUTED)
        y += 46
    d.line([72, 520, W - 72, 520], fill=LINE, width=2)
    d.text((72, 545), 'Iniciativa independiente y no gubernamental · Sin afiliación a ningún partido', font=font('segoeui.ttf', 26), fill=MUTED)
    im.convert('RGB').save(path, optimize=True)

share_image(os.path.join(OUT, 'og.png'), 'Promesas. Datos. Resultados.',
            ['Qué prometieron los partidos del Gobierno, qué se ha hecho',
             'y qué dicen los datos oficiales. Con la fuente de cada dato.'])
share_image(os.path.join(PRENSA, 'imagen-compartir-1200x630.png'), 'Promesas. Datos. Resultados.',
            ['Todas las promesas, con su cita literal, su plazo',
             'y los datos oficiales para comprobarlas.'])

# Cabecera para X / LinkedIn (1500 × 500)
W, H = 1500, 500
im = Image.new('RGBA', (W, H), BG)
d = ImageDraw.Draw(im)
d.rectangle([0, H - 8, W, H], fill=ACCENT)
wordmark(d, 520, 150, 84, TEXT, ACCENT)
d.text((520, 270), 'Promesas. Datos. Resultados.', font=font('georgia.ttf', 46), fill=MUTED)
d.text((520, 345), 'Sin opiniones: con fuentes.', font=font('segoeui.ttf', 32), fill=MUTED)
im.convert('RGB').save(os.path.join(PRENSA, 'cabecera-redes-1500x500.png'), optimize=True)
print('Marca generada en', OUT)
