"""Prepara i dati freschi del sito. Lo avvia GitHub ogni 10 minuti (.github/workflows/sito.yml); solo libreria standard.

sito/dati/adesso.json      temperatura stimata in centro e in periferia, e cielo, a ogni avvio
sito/dati/previsioni.json  previsioni, ogni 12 ore
archivio/giorni.json       i giorni finiti, una volta al giorno dopo le 7:30; si conserva nel repository
Se una fonte non risponde resta online il dato di prima, letto dal sito stesso (variabile SITO).
"""
import json, os, sys, tempfile, time, urllib.request
from datetime import datetime, timedelta
from pathlib import Path

QUI = Path(__file__).resolve().parent
sys.path.insert(0, str(QUI))
import archivio, leggi_previsioni, stima

RADICE = QUI.parent
ORE = 3600000


def di_prima(nome, indirizzo):
    """Il file com'e' adesso sul sito, o None."""
    if not indirizzo:
        return None
    try:
        r = urllib.request.Request(f"{indirizzo}/dati/{nome}?{int(time.time())}", headers={"User-Agent": "climate-page/1.0"})
        with urllib.request.urlopen(r, timeout=20) as u:
            return json.load(u)
    except (OSError, ValueError):
        return None


def prova(nome, f):
    """Esegue una lettura; un guasto si scrive nel registro e non ferma le altre."""
    try:
        return f()
    except (Exception, SystemExit) as e:
        print(f"{nome}: non aggiornato ({e if isinstance(e, SystemExit) else type(e).__name__ + ': ' + str(e)[:200]})")
        return None


def turno(ora):
    """L'ultima volta che sono passate le 6:30 o le 18:30 in Italia, in millisecondi."""
    q = datetime.fromtimestamp(ora / 1000, archivio.ROMA)
    t = [(q - timedelta(days=g)).replace(hour=h, minute=30, second=0, microsecond=0) for g in (0, 1) for h in (18, 6)]
    return next(x for x in t if x <= q).timestamp() * 1000


def leggi(modulo, copia):
    copia.parent.mkdir(exist_ok=True)
    modulo.main(str(copia))
    return json.loads(copia.read_text())


griglia = archivio.griglia


def giornata(g):
    """Il giorno g stimato con le stazioni ARPAE vicine; se mancano, dalla griglia ERG5."""
    M = json.loads((QUI / "stima.json").read_text())
    return stima.giornata(g, stima.righe(stima.dal(g), M), M) or griglia(g)


def giorni(f, stato_f, adesso):
    """Completa l'archivio una volta al giorno. Ritorna l'elenco dei giorni."""
    D = {q["d"]: q for q in json.loads(f.read_text())}
    oggi = f"{adesso:%Y-%m-%d}"
    stato = json.loads(stato_f.read_text()) if stato_f.exists() else {}
    if stato.get("fatto") != oggi and (adesso.hour, adesso.minute) >= (7, 30):
        with tempfile.TemporaryDirectory() as t:
            elenco = Path(t) / "elenco.txt"
            elenco.write_text("\n".join(json.dumps({"id": d, "data": q, "version": 1}) for d, q in D.items()))
            archivio.letture, archivio.griglia = lambda g: [], giornata  # il giorno prima si stima dalle stazioni ARPAE
            archivio.main(min(D), str(Path(t) / "nuovi"), str(elenco))
            for n in (Path(t) / "nuovi").glob("*.json"):
                D[n.stem] = json.loads(n.read_text())
        f.write_text("[\n" + ",\n".join(json.dumps(D[d]) for d in sorted(D)) + "\n]\n")
        stato_f.write_text(json.dumps({"fatto": oggi}) + "\n")
    return [D[d] for d in sorted(D)]


def main():
    indirizzo = os.environ.get("SITO", "").rstrip("/")
    dati, memoria, ora = RADICE / "sito/dati", RADICE / "memoria", int(time.time() * 1000)
    dati.mkdir(exist_ok=True)
    c = prova("adesso", lambda: leggi(stima, memoria / "adesso.json")) or di_prima("adesso.json", indirizzo)
    p = di_prima("previsioni.json", indirizzo) or {}
    # dopo un rifiuto si aspetta mezz'ora
    if (p.get("t", 0) < turno(ora) or "giorni" not in p) and ora - p.get("prova", 0) > ORE / 2:
        p = prova("previsioni", lambda: leggi(leggi_previsioni, memoria / "previsioni.json")) or {**p, "prova": ora}
    g = prova("giorni", lambda: giorni(RADICE / "archivio/giorni.json", RADICE / "archivio/stato.json", datetime.now(archivio.ROMA))) or json.loads((RADICE / "archivio/giorni.json").read_text())
    for nome, q in (("adesso", c), ("previsioni", p), ("giorni", g)):
        if q:
            (dati / (nome + ".json")).write_text(json.dumps(q, separators=(",", ":")))
    h = RADICE / "sito/index.html"
    h.write_text(h.read_text().replace("INDIRIZZO/", indirizzo + "/" if indirizzo else ""))


if __name__ == "__main__":
    main()
