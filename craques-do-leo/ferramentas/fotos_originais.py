# Baixa a foto original (do Wikimedia Commons, a mesma dos créditos) de algumas lendas,
# para a gente refazer o corte com calma. Guarda em fotos-originais/<id>.jpg (pasta temporária).
# Uso: python3 ferramentas/fotos_originais.py 1015 1014 ...
import json, os, re, sys, time, urllib.parse, urllib.request

JOGO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "thumbnail-fetch-script/1.0 (personal non-commercial use)"}
lendas = open(os.path.join(JOGO, "src", "dados", "lendas.js"), encoding="utf-8").read()
creditos = open(os.path.join(JOGO, "CREDITOS_FOTOS.md"), encoding="utf-8").read()
os.makedirs(os.path.join(JOGO, "fotos-originais"), exist_ok=True)

def get(url):
    for i in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception as e:
            print("tentando de novo", i, e, flush=True); time.sleep(10 * (i + 1))
    return None

for i in sys.argv[1:]:
    m = re.search(r"\{ id: %s, nome: '((?:[^'\\]|\\.)*)'" % i, lendas)
    nome = m.group(1).replace("\\'", "'")
    c = re.search(r"^\| %s \| \[[^\]]*\]\(https://commons\.wikimedia\.org/wiki/(File:[^)\s]+)\)" % re.escape(nome), creditos, re.M)
    if not c: print("sem crédito:", i, nome, flush=True); continue
    titulo = urllib.parse.unquote(c.group(1))
    ii = None
    for host in ("commons.wikimedia.org", "en.wikipedia.org"):
        try:
            d = json.loads(get(f"https://{host}/w/api.php?" + urllib.parse.urlencode({"action": "query", "titles": titulo, "prop": "imageinfo", "iiprop": "url", "iiurlwidth": "1000", "format": "json", "formatversion": "2"})))
            ii = d["query"]["pages"][0]["imageinfo"][0]; break
        except Exception as e:
            print("não achou em", host, titulo, repr(e)[:200], flush=True)
    if not ii: continue
    dados = get(ii.get("thumburl") or ii["url"])
    if not dados: print("não baixou", i, flush=True); continue
    open(os.path.join(JOGO, "fotos-originais", f"{i}.jpg"), "wb").write(dados)
    print("ok", i, nome, flush=True)
    time.sleep(2)
