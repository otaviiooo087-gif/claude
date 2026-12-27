# Pinta o protagonista: cabeça do Male_Adult_07 e corpo do Male_Adult_09 (Microsoft Rocketbox, MIT).
# uso: python3 -I protagonista.py <pasta com m07_*/m09_*> <pasta de saída>
import sys, math, random, colorsys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
src, out = sys.argv[1], sys.argv[2]
random.seed(7)
S = 1024
load = lambda n: Image.open(f'{src}/{n}.tga').convert('RGB').resize((S, S), Image.LANCZOS)
k = S / 700                                              # coordenadas medidas numa prévia de 700 px
box = lambda *c: tuple(int(v * k) for v in c)

def skin_mask(im):
    m = Image.new('L', im.size, 0); a, b = im.load(), m.load()
    for y in range(S):
        for x in range(S):
            r, g, bl = a[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, bl / 255)
            if (h < 0.11 or h > 0.97) and 0.2 < s < 0.75 and v > 0.3: b[x, y] = 255
    return m.filter(ImageFilter.GaussianBlur(1))
def tan(im, mask, f=(0.70, 0.585, 0.50)):
    dark = Image.merge('RGB', [c.point(lambda v, k=k: int(v * k)) for c, k in zip(im.split(), f)])
    return Image.composite(dark, im, mask)

def ink(im, mask, region, density):
    """tatuagem: sombreado, linhas curvas e formas, só sobre a pele da região"""
    layer = Image.new('L', im.size, 0); d = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = region
    for _ in range(int(density * 0.22)):                          # sombreado fechado, como manga
        x, y, r = random.uniform(x0, x1), random.uniform(y0, y1), random.uniform(10, 34)
        d.ellipse((x - r, y - r * 1.4, x + r, y + r * 1.4), fill=random.randint(60, 165))
    layer = layer.filter(ImageFilter.GaussianBlur(5)); d = ImageDraw.Draw(layer)
    for _ in range(max(3, density // 26)):                        # rosas e folhagens
        x, y, r = random.uniform(x0, x1), random.uniform(y0, y1), random.uniform(16, 30)
        for i in range(9):
            q = r * (1 - i * 0.095); a = i * 137
            d.arc((x - q, y - q, x + q, y + q), a, a + 190, fill=225, width=2)
        for i in range(5):
            a = i * 1.26 + x
            d.polygon([(x + math.cos(a + t) * r * m, y + math.sin(a + t) * r * m) for t, m in ((0, 1.1), (0.3, 1.55), (0, 2.1), (-0.3, 1.55))], fill=140, outline=220)
    for _ in range(density // 9):                                 # traços compridos
        x, y = random.uniform(x0, x1), random.uniform(y0, y1)
        d.line([(x, y), (x + random.uniform(-14, 14), y + random.uniform(8, 30)), (x + random.uniform(-20, 20), y + random.uniform(25, 55))], fill=190, width=2)
    layer = ImageChops.multiply(layer.filter(ImageFilter.GaussianBlur(0.7)), mask)
    return Image.composite(Image.new('RGB', im.size, (24, 36, 40)), im, layer.point(lambda v: int(v * 0.82)))

# corpo: camiseta preta lisa, calça jeans escura, braços morenos e tatuados
body = load('m09_body_color')
for region in (box(225, 0, 475, 622), box(0, 296, 222, 408), box(478, 296, 700, 408)):
    part = body.crop(region)
    lum = part.convert('L').point(lambda v: min(v, 40))              # apaga a estampa, mantém as dobras
    lum = lum.filter(ImageFilter.MedianFilter(3))
    black = Image.merge('RGB', [lum.point(lambda v: int(v * 0.62))] * 3)
    shirt = part.convert('L').point(lambda v: 255 if v > 4 else 0)   # não pinta o fundo do mapa
    part.paste(black, (0, 0), shirt); body.paste(part, region[:2])
for region in (box(0, 0, 222, 300), box(480, 0, 700, 300)):
    body.paste(body.crop(region).point(lambda v: int(v * 0.55)), region[:2])
skin = skin_mask(body)
body = tan(body, skin)
for x0, x1 in ((15, 195), (505, 690)):
    body = ink(body, skin, box(x0, 405, x1, 585), 420)
body.save(f'{out}/body.jpg', quality=86)

# cabeça: pele morena, sobrancelha, bigode e cavanhaque, tatuagem no pescoço
head = load('m07_head_color')
skin = skin_mask(head)
for r in (box(0, 415, 162, 700), box(130, 586, 252, 700)):           # dentes e olhos ficam como são
    ImageDraw.Draw(skin).rectangle(r, fill=0)
head = tan(head, skin)
beard = Image.new('L', head.size, 0); d = ImageDraw.Draw(beard)
def hairs(poly, n, length, tone):
    area = Image.new('L', head.size, 0); ImageDraw.Draw(area).polygon([box(*p) for p in poly], fill=255)
    area = area.filter(ImageFilter.GaussianBlur(2)); a = area.load()
    xs = [p[0] * k for p in poly]; ys = [p[1] * k for p in poly]
    done = 0
    while done < n:
        x, y = random.uniform(min(xs), max(xs)), random.uniform(min(ys), max(ys))
        if a[int(x), int(y)] < random.randint(40, 255): continue
        d.line((x, y, x + random.uniform(-1.5, 1.5), y + random.uniform(0.5, length)), fill=random.randint(tone - 50, tone), width=1)
        done += 1
hairs([(320, 276), (335, 268), (350, 271), (365, 268), (381, 276), (384, 286), (368, 279), (350, 280), (333, 279), (317, 287)], 700, 4, 235)
hairs([(316, 282), (323, 282), (328, 305), (335, 312), (322, 318), (314, 300)], 260, 4, 190)
hairs([(385, 282), (378, 282), (373, 305), (366, 312), (379, 318), (387, 300)], 260, 4, 190)
hairs([(326, 312), (342, 300), (358, 300), (374, 312), (372, 338), (350, 350), (328, 338)], 1500, 5, 230)
head = Image.composite(Image.new('RGB', head.size, (22, 16, 13)), head, beard.filter(ImageFilter.GaussianBlur(0.6)))
head = ink(head, skin, box(148, 350, 205, 420), 60)                # um lado do pescoço
eyes = head.crop(box(135, 588, 250, 700)).point(lambda v: int(v * 0.74))   # branco do olho menos aceso
head.paste(eyes, box(135, 588, 250, 700)[:2])
head.save(f'{out}/head.jpg', quality=88)

# relevo (invertendo o verde: os mapas vêm no padrão DirectX)
for name, kind in (('m09_body_normal', 'body_n'), ('m07_head_normal', 'head_n')):
    r, g, b = load(name).resize((512, 512), Image.LANCZOS).split()
    Image.merge('RGB', (r, ImageChops.invert(g), b)).save(f'{out}/{kind}.jpg', quality=82)
Image.open(f'{src}/m07_opacity_color.tga').convert('RGBA').resize((256, 256)).save(f'{out}/opacity.png')
