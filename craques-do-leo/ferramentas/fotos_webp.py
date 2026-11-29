# Gera as fotos leves do jogo (WebP 160 x 160) a partir das fotos-fonte (PNG 192 x 192, recortadas em círculo).
# As PNG ficam fora do site; o jogo só baixa as WebP (~6 KB cada em vez de ~75 KB).
# Uso: python3 ferramentas/fotos_webp.py
import os
from PIL import Image

JOGO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE = os.path.join(JOGO, "fotos-fonte")
DEST = os.path.join(JOGO, "public", "assets", "jogadores")
os.makedirs(DEST, exist_ok=True)
n = 0
for f in sorted(os.listdir(FONTE)):
    if not f.endswith(".png"):
        continue
    im = Image.open(os.path.join(FONTE, f)).convert("RGBA").resize((160, 160), Image.LANCZOS)
    im.save(os.path.join(DEST, f[:-4] + ".webp"), "WEBP", quality=82, method=6)
    n += 1
print(n, "fotos WebP geradas")
