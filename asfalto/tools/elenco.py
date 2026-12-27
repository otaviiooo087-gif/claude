# Ajustes do elenco: farda preta para a polícia e tons de pele mais variados.
# uso: python3 -I elenco.py <pasta dos avatares já reduzidos (body.jpg/head.jpg)> <saída>
import sys, shutil, colorsys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
def each(im, f):
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            px[x, y] = f(r, g, b, h, s, v)
    return im
def copy(name):
    shutil.copytree(f'{src}/{name}', f'{out}/{name}', dirs_exist_ok=True)
    return f'{out}/{name}'
def skin(name, factor):
    d = copy(name)
    for part in ('body', 'head'):
        im = Image.open(f'{d}/{part}.jpg').convert('RGB')
        each(im, lambda r, g, b, h, s, v: (int(r * factor[0]), int(g * factor[1]), int(b * factor[2])) if h < 0.11 and 0.2 < s < 0.75 and v > 0.3 else (r, g, b))
        im.save(f'{d}/{part}.jpg', quality=84)

# corporação fictícia inspirada na PM: farda preta, bandeira e tarja "POLÍCIA", sem brasão oficial
d = copy('Police_Male_01')
for part in ('body', 'head'):
    im = Image.open(f'{d}/{part}.jpg').convert('RGB')
    each(im, lambda r, g, b, h, s, v: tuple([int(v * 62)] * 3) if 0.52 < h < 0.72 and s > 0.15 else (r, g, b))
    if part == 'body':
        k = im.width / 700
        g = ImageDraw.Draw(im)
        for x in (80, 574):
            g.rectangle([int(x * k), int(350 * k), int((x + 42) * k), int(382 * k)], fill=(20, 21, 23))
        g.rectangle([int(80 * k), int(352 * k), int(122 * k), int(380 * k)], fill=(32, 122, 62))
        g.polygon([(int(x * k), int(y * k)) for x, y in ((101, 355), (119, 366), (101, 377), (83, 366))], fill=(240, 196, 40))
        g.ellipse([int(95 * k), int(360 * k), int(107 * k), int(372 * k)], fill=(24, 46, 120))
        font = ImageFont.load_default(int(15 * k))
        for box, at in (((576, 355, 632, 376), (580, 358)),):
            g.rectangle([int(v * k) for v in box], fill=(205, 208, 212))
            g.text((int(at[0] * k), int(at[1] * k)), 'POLÍCIA', font=ImageFont.load_default(int(13 * k)), fill=(15, 16, 18))
    im.save(f'{d}/{part}.jpg', quality=85)
skin('Female_Adult_05', (0.74, 0.62, 0.53))
skin('Male_Adult_05', (0.82, 0.72, 0.64))
skin('Male_Adult_08', (0.6, 0.48, 0.40))
copy('Delivery_Male_01')
