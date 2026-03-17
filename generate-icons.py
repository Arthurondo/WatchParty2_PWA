#!/usr/bin/env python3
"""
generate-icons.py — Génère toutes les icônes PWA pour WatchParty
Usage: python3 generate-icons.py
Nécessite: pip install Pillow
"""

import os
try:
    from PIL import Image, ImageDraw, ImageFont
    HAS_PIL = True
except ImportError:
    HAS_PIL = False
    print("Pillow non installé. Création d'icônes SVG de base...")

SIZES = [72, 96, 128, 144, 152, 192, 384, 512]
OUTPUT_DIR = "icons"

def create_svg_icon(size):
    """Crée une icône SVG simple"""
    half = size // 2
    r = int(half * 0.9)
    # Triangle play
    tx = int(half * 0.82)
    pts = f"{int(half*0.65)},{int(half*0.55)} {tx},{half} {int(half*0.65)},{int(half*1.45)}"
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">
  <rect width="{size}" height="{size}" rx="{int(size*0.22)}" fill="#0d0d14"/>
  <circle cx="{half}" cy="{half}" r="{r}" fill="none" stroke="#e53935" stroke-width="{max(2, size//40)}"/>
  <polygon points="{pts}" fill="#e53935"/>
</svg>'''

def create_pil_icon(size):
    """Crée une icône PNG avec Pillow"""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Fond arrondi
    radius = int(size * 0.22)
    bg_color = (13, 13, 20, 255)
    draw.rounded_rectangle([0, 0, size, size], radius=radius, fill=bg_color)
    
    # Cercle
    half = size // 2
    margin = int(size * 0.08)
    ring_width = max(2, size // 40)
    draw.ellipse(
        [margin, margin, size - margin, size - margin],
        outline=(229, 57, 53, 255),
        width=ring_width
    )
    
    # Triangle play
    tx1 = int(size * 0.375)
    ty1 = int(size * 0.3)
    tx2 = int(size * 0.72)
    ty2 = half
    tx3 = int(size * 0.375)
    ty3 = int(size * 0.7)
    draw.polygon([(tx1, ty1), (tx2, ty2), (tx3, ty3)], fill=(229, 57, 53, 255))
    
    return img

os.makedirs(OUTPUT_DIR, exist_ok=True)

for size in SIZES:
    path_png = os.path.join(OUTPUT_DIR, f"icon-{size}.png")
    path_svg = os.path.join(OUTPUT_DIR, f"icon-{size}.svg")
    
    if HAS_PIL:
        img = create_pil_icon(size)
        img.save(path_png, "PNG")
        print(f"✅ Créé : {path_png}")
    else:
        # Sauvegarder SVG comme fallback
        with open(path_svg, 'w') as f:
            f.write(create_svg_icon(size))
        print(f"✅ Créé SVG : {path_svg}")
        
        # Créer un PNG minimal avec une data URI (1x1 transparent)
        # Note: sans Pillow on ne peut pas créer de vrais PNG
        print(f"  ⚠️  PNG non créé (installez Pillow : pip install Pillow)")

print("\n✅ Génération terminée !")
print("Pour des icônes PNG, installez Pillow et relancez : pip install Pillow && python3 generate-icons.py")
