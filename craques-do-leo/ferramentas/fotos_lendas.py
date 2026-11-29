# Baixa e recorta as fotos das lendas que ainda não têm foto (roda no GitHub Actions: "Fotos das lendas").
# Fotos do Wikimedia Commons (licenças livres), pela imagem principal do artigo da Wikipédia em inglês.
# Recorta o rosto em círculo (192 x 192), marca foto: true no lendas.js e acrescenta os créditos.
# Uso: python3 ferramentas/fotos_lendas.py [quantas no máximo]
import html, json, os, re, sys, time, urllib.parse, urllib.request
import cv2, numpy as np
from io import BytesIO
from PIL import Image, ImageDraw

JOGO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(JOGO, "fotos-fonte")  # depois rode ferramentas/fotos_webp.py
LENDAS = os.path.join(JOGO, "src", "dados", "lendas.js")
CREDITOS = os.path.join(JOGO, "CREDITOS_FOTOS.md")
UA = {"User-Agent": "thumbnail-fetch-script/1.0 (personal non-commercial use)"}
MAXIMO = int(sys.argv[1]) if len(sys.argv) > 1 else 999
TAM = 192

def get(url, tentativas=8):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception as e:
            print("tentando de novo", i, e, flush=True)
            time.sleep(min(120, 15 * (i + 1)))
    return None

def api(host, params):
    params.update(format="json", formatversion="2")
    d = get(f"https://{host}/w/api.php?" + urllib.parse.urlencode(params))
    return json.loads(d) if d else None

src = open(LENDAS, encoding="utf-8").read()
alvos = [(int(m.group(1)), m.group(2), m.group(3)) for m in re.finditer(r"\{ id: (\d+), nome: '((?:[^'\\]|\\.)*)'.*?wiki: '((?:[^'\\]|\\.)*)', lenda: true, foto: false", src)]
alvos = [(i, n.replace("\\'", "'"), w.replace("\\'", "'")) for i, n, w in alvos][:MAXIMO]
print(len(alvos), "lendas sem foto", flush=True)

# 1) Imagem principal de cada artigo
paginas = {}
for k in range(0, len(alvos), 50):
    titulos = [w for _, _, w in alvos[k:k + 50]]
    d = api("en.wikipedia.org", {"action": "query", "titles": "|".join(titulos), "prop": "pageimages", "piprop": "thumbnail|name", "pithumbsize": "400", "pilicense": "free", "redirects": "1"})
    if not d: continue
    norm = {n["from"]: n["to"] for n in d["query"].get("normalized", [])}
    redir = {n["from"]: n["to"] for n in d["query"].get("redirects", [])}
    por = {p["title"]: p for p in d["query"]["pages"]}
    for t in titulos:
        t2 = norm.get(t, t); t2 = redir.get(t2, t2); paginas[t] = por.get(t2)
    time.sleep(2)
# 2) Licença e autor de cada arquivo
arquivos = sorted({p["pageimage"] for p in paginas.values() if p and p.get("pageimage")})
meta = {}
for k in range(0, len(arquivos), 50):
    d = api("commons.wikimedia.org", {"action": "query", "titles": "|".join("File:" + f for f in arquivos[k:k + 50]), "prop": "imageinfo", "iiprop": "extmetadata|url", "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl"})
    if not d: continue
    for p in d["query"]["pages"]:
        ii = (p.get("imageinfo") or [{}])[0]; em = ii.get("extmetadata", {})
        meta[p["title"]] = {"autor": em.get("Artist", {}).get("value", ""), "licenca": em.get("LicenseShortName", {}).get("value", ""), "url": em.get("LicenseUrl", {}).get("value", ""), "pagina": ii.get("descriptionurl", "")}
    time.sleep(2)

# 3) Baixa, acha o rosto e recorta
casc = [cv2.CascadeClassifier(cv2.data.haarcascades + n) for n in ("haarcascade_frontalface_default.xml", "haarcascade_frontalface_alt2.xml", "haarcascade_profileface.xml")]
def rosto(im):
    g = cv2.equalizeHist(cv2.cvtColor(np.array(im), cv2.COLOR_RGB2GRAY)); h, w = g.shape; m = max(24, int(min(w, h) * 0.15))
    for viz in (5, 3):
        for c in casc:
            fs = [f for f in c.detectMultiScale(g, 1.06, viz, minSize=(m, m)) if f[1] + f[3] / 2 < h * 0.42 and f[2] < w * 0.6]
            if fs: return sorted(fs, key=lambda f: -f[2] * f[3])[0]
    return None
def recortar(im, dest):
    w, h = im.size; f = rosto(im)
    if f is not None:
        x, y, fw, fh = f; cx, cy, lado = x + fw / 2, y + fh / 2 + fh * 0.18, fw * 2.1
    else:
        lado, cx, cy = w * 0.75, w * 0.5, h * 0.25
    lado = min(lado, w, h)
    x0 = min(max(cx - lado / 2, 0), w - lado); y0 = min(max(cy - lado / 2, 0), h - lado)
    face = im.crop((int(x0), int(y0), int(x0 + lado), int(y0 + lado))).resize((TAM, TAM), Image.LANCZOS)
    mask = Image.new("L", (TAM * 4, TAM * 4), 0); ImageDraw.Draw(mask).ellipse((0, 0, TAM * 4 - 1, TAM * 4 - 1), fill=255)
    out = face.convert("RGBA"); out.putalpha(mask.resize((TAM, TAM), Image.LANCZOS)); out.save(dest, optimize=True)
    return f is not None

limpa = lambda x: html.unescape(re.sub(r"<[^>]+>", "", x or "")).strip().replace("|", "/") or "autor desconhecido"
creditos = []
feitas = 0
for i, nome, wiki in alvos:
    p = paginas.get(wiki)
    if not p or "thumbnail" not in p: print("sem foto livre:", nome, flush=True); continue
    m = meta.get("File:" + p["pageimage"].replace("_", " "))
    if not m: print("sem licença:", nome, flush=True); continue
    dados = get(p["thumbnail"]["source"])
    if not dados: print("não baixou:", nome, flush=True); continue
    achou = recortar(Image.open(BytesIO(dados)).convert("RGB"), os.path.join(DEST, f"{i}.png"))
    src = re.sub(r"(\{ id: %d, [^\n]*?foto: )false" % i, r"\1true", src)
    lic = m["licenca"] + (f" ({m['url']})" if m["url"] else "")
    creditos.append(f"| {nome} | [{p['pageimage'].replace('_', ' ').replace('|', '')}]({m['pagina']}) | {limpa(m['autor'])} | {lic} |")
    feitas += 1
    print("ok", nome, "" if achou else "(sem rosto achado, corte no alto da foto)", flush=True)
    time.sleep(3)

open(LENDAS, "w", encoding="utf-8").write(src)
if creditos:
    c = open(CREDITOS, encoding="utf-8").read()
    if "\n## Lendas\n" not in c:
        c = c.rstrip("\n") + "\n\n## Lendas\n\n| Jogador | Arquivo | Autor | Licença |\n| --- | --- | --- | --- |\n"
    open(CREDITOS, "w", encoding="utf-8").write(c.rstrip("\n") + "\n" + "\n".join(creditos) + "\n")
print("fotos novas:", feitas, flush=True)
