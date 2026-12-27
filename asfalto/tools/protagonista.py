import sys, shutil, colorsys
from PIL import Image
av = sys.argv[1]
src, dst = f'{av}/Male_Adult_01', f'{av}/Nando'
shutil.copytree(src, dst, dirs_exist_ok=True)
for part in ('body', 'head'):
    im = Image.open(f'{src}/{part}.jpg').convert('RGB')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if h < 0.11 and 0.18 < s < 0.8 and v > 0.22:      # tons de pele
                px[x, y] = (int(r * 0.70), int(g * 0.61), int(b * 0.55))
    im.save(f'{dst}/{part}.jpg', quality=84)
