"""Stima della temperatura di adesso in centro e in periferia, dalle stazioni ARPAE dei dintorni (dati aperti, ogni 15 minuti).

python3 stima.py FILE     scrive [centro, periferia], ognuno come leggi_centro.py piu' stima e err (margine: 9 volte su 10)
I pesi sono in stima.json, preparati da strumenti/calibra_stima.py. Solo libreria standard.
"""
import gzip, json, math, os, sys, time, urllib.request
from datetime import datetime, timedelta, timezone

QUI = os.path.dirname(os.path.abspath(__file__))
FONTE = "https://dati-simc.arpae.it/opendata/osservati/meteo/"
STAZIONI = {(1250050, 4403456): "verg", (1254549, 4405651): "ausa", (1257354, 4405919): "rurb", (1227459, 4408903): "carp",
            (1253622, 4395249): "mula", (1265516, 4400035): "ricc", (1226806, 4416562): "mart", (1258065, 4392705): "mcol",
            (1240132, 4420645): "cesp", (1243751, 4406832): "sant"}
VARI = {"B12101": "t", "B13003": "u", "B14198": "r", "B11002": "v", "B13011": "p"}
SCOSTA = ["t_ausa", "t_carp", "t_mula", "t_mart", "t_ricc", "t_mcol", "t_rurb", "t_cesp"]
ALTRE = ["r_mula", "r_rurb", "v_mula", "v_rurb", "v_mart", "u_verg", "u_carp", "u_mula", "u_ricc"]
CHIAVI = ["t_verg", *SCOSTA, *ALTRE]
GIORNO = 86400


def estrai(righe):
    """{secondi: {chiave: valore}} dalle righe JSON di ARPAE, solo le stazioni che servono e i quarti d'ora."""
    D = {}
    for l in righe:
        try:
            k = STAZIONI.get((int(l.split('"lon": ', 1)[1].split(",", 1)[0]), int(l.split('"lat": ', 1)[1].split(",", 1)[0])))
        except (IndexError, ValueError):
            continue
        if not k:
            continue
        j = json.loads(l)
        t = int(datetime.fromisoformat(j["date"].replace("Z", "+00:00")).timestamp())
        if t % 900:
            continue
        r = D.setdefault(t, {})
        for b in j["data"]:
            tr = tuple(b.get("timerange") or [])
            for c, q in b["vars"].items():
                v, x = VARI.get(c), q.get("v")
                if x is None or not v:
                    continue
                n = v + "_" + k
                if v in "tuv" and (tr == (254, 0, 0) or tr == (0, 0, 900) and n not in r):  # meglio il valore istantaneo
                    r[n] = round(x - 273.15, 2) if v == "t" else x
                elif (v, tr) in (("r", (0, 0, 900)), ("p", (1, 0, 900))):
                    r[n] = x
    for r in D.values():
        for n in [n for n, x in r.items() if n[0] == "t" and not -20 < x < 45]:
            del r[n]
    return D


def sole(t):
    """Seno dell'altezza del sole, e quanto e' a ovest (+) o a est (-)."""
    q = datetime.fromtimestamp(t, timezone.utc)
    j = q.timetuple().tm_yday + (q.hour + q.minute / 60) / 24
    d, b = -0.4092 * math.cos(2 * math.pi * (j + 10) / 365.25), 2 * math.pi * (j - 81) / 364
    e = 9.87 * math.sin(2 * b) - 7.53 * math.cos(b) - 1.5 * math.sin(b)
    a, f = math.pi / 12 * (q.hour + q.minute / 60 + 12.4467 / 15 + e / 60 - 12), math.radians(44.0634)
    return math.sin(f) * math.sin(d) + math.cos(f) * math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), j


def base(r, scarti):
    """Vergiano, la piu' vicina; se manca, le altre di pianura riportate al suo livello. None con meno di due stazioni."""
    v = {k: r[k] + s for k, s in scarti.items() if r.get(k) is not None}
    if len(v) < 2:
        return None
    return v.get("t_verg", sum(v.values()) / len(v))


def ingressi(t, r, M):
    """(livello di partenza, numeri per il centro, numeri per la periferia). Dove una stazione tace si mette il suo valore tipico."""
    b = base(r, M["scarti"])
    if b is None:
        return None
    s, o, j = sole(t)
    a = 2 * math.pi * j / 365.25
    x = {k: r[k] - b if r.get(k) is not None else M["tipici"][k] for k in SCOSTA}
    x.update({k: r[k] if r.get(k) is not None else M["tipici"][k] for k in ALTRE})
    x.update(base=b, sole=s, ovest=o, j1=math.cos(a), j2=math.sin(a))
    v, n, su = math.sqrt(max(0, x["v_mula"])), float(s < 0), max(0, s)
    c = list(x.values())
    for k in ("sole", "ovest", "j1", "j2"):
        c += [x[k] * x[m] for m in ("base", "t_ausa", "t_carp", "t_mula", "t_mart", "t_ricc", "t_rurb", "v_mula", "u_verg", "r_mula", "sole", "ovest", "j1", "j2")]
    c += [v, su, n * v, n]
    p = [x[k] for k in (*SCOSTA, "r_mula", "u_verg", "base", "sole", "ovest", "j1", "j2")]
    p += [s * o, n, n * v, v, s * x["j1"], *(n * x[k] for k in ("t_ausa", "t_carp", "t_ricc", "t_mula")), su * x["r_mula"] / 500]
    return b, c, p


def stima(t, r, M):
    """(centro, periferia) in gradi, o None."""
    q = ingressi(t, r, M)
    if not q:
        return None
    return tuple(q[0] + p["zero"] + sum(w * (x - m) for w, x, m in zip(p["pesi"], f, p["medie"])) for f, p in ((q[1], M["centro"]), (q[2], M["periferia"])))


def vapore(c):
    return 6.112 * math.exp(17.62 * c / (243.12 + c))


def completa(D):
    """Alcune stazioni arrivano fino a un'ora dopo le altre: intanto vale la loro ultima lettura, se ha meno di 90 minuti."""
    ultimi, fuori = {}, {}
    for t in sorted(D):
        fuori[t] = dict(D[t])
        for k in CHIAVI:
            if D[t].get(k) is not None:
                ultimi[k] = t, D[t][k]
            elif k in ultimi and t - ultimi[k][0] <= 5400:
                u, v = ultimi[k]
                if k[0] == "r":  # il sole si riporta all'altezza di adesso
                    a, b = sole(t - 450)[0], sole(u - 450)[0]
                    v = v * min(3, max(a, 0) / max(b, .02))
                fuori[t][k] = v
    return fuori


SOLO = ["t_verg", *SCOSTA]
ATTORNO = ["u_verg", "u_carp", "u_mula", "u_ricc", "v_mula", "v_rurb", "v_mart", "r_mula"]


def punta(z, L):
    """Minima (z = "n") o massima ("x") di L = [(secondi, stima, letture)], e i numeri che dicono quanto la stima sbaglia in quel punto:
    gli estremi delle stazioni, e scarti, umidita', vento e sole quando la stima e' a meno di un grado dall'estremo."""
    f = min if z == "n" else max
    p = f(c for _, c, _ in L)
    V = [q for q in L if abs(q[1] - p) < 1]
    media = lambda v: sum(v) / len(v) if (v := [x for x in v if x is not None]) else None
    e = [[r[k] for *_, r in L if r.get(k) is not None] for k in SOLO]
    a = 2 * math.pi * sole(V[0][0])[2] / 365.25
    return p, [*(f(v) - p if v else None for v in e), *(media([r[k] - c if r.get(k) is not None else None for _, c, r in V]) for k in SOLO),
               *(media([r.get(k) for *_, r in V]) for k in ATTORNO), media([sole(t)[0] for t, *_ in V]), media([r.get("t_verg") for *_, r in V]),
               math.cos(a), math.sin(a), math.cos(2 * a), math.sin(2 * a)]


def ritocco(z, L, M):
    """(estremo stimato, correzione da sommare). Un numero che manca vale quanto la sua media."""
    p, x = punta(z, L)
    e = M["giorno"][z]
    return p, e["zero"] + sum(w * (v - m) for w, v, m in zip(e["pesi"], x, e["medie"]) if v is not None)


def righe(D, M):
    """Le stime di ogni quarto d'ora, con umidita', vento, pioggia, sole e letture: [(secondi, centro, periferia, {...})]."""
    fuori, D = [], completa(D)
    for t in sorted(D):
        r, q = D[t], stima(t, D[t], M)
        if not q:
            continue
        s = sole(t - 450)[0]
        v = [r[k] * f for k, f in M["vento"].items() if r.get(k) is not None]
        k = [r[n] / (1130 * s * math.exp(-.057 / s)) for n in ("r_mula", "r_rurb", "r_mart") if s > .13 and r.get(n) is not None]  # rispetto al sole a cielo sereno
        fuori.append((t, *q, {"acqua": r["u_verg"] / 100 * vapore(r["t_verg"]) if "u_verg" in r and "t_verg" in r else None,
                              "vento": sum(v) / len(v) if v else None, "mm": next((r[n] * 4 for n in ("p_sant", "p_verg") if r.get(n) is not None), None),
                              "sereno": sorted(k)[len(k) // 2] if k else None, "r": r}))
    return fuori


def scarica(nome):
    r = urllib.request.Request(FONTE + nome, headers={"User-Agent": "climate-page/1.0"})
    with urllib.request.urlopen(r, timeout=90) as u:
        d = u.read()
    return (gzip.decompress(d) if nome.endswith(".gz") else d).decode().splitlines()


def dal(g):
    """Le letture dei file mensili dalla mezzanotte italiana (con un'ora di margine) del giorno g."""
    D = {}
    for m in sorted({f"{g + timedelta(days=n):%Y-%m}" for n in (-1, 0, 1) if g + timedelta(days=n) <= datetime.now(timezone.utc).date()}):
        D.update(estrai(scarica(f"storico/{m}.json.gz")))
    return D


def letture(copia):
    """Le ultime 26 ore: quelle gia' in memoria piu' le ultime 6 pubblicate. Se in memoria manca troppo, il file del mese."""
    D = {int(t): r for t, r in json.load(open(copia)).items()} if os.path.exists(copia) else {}
    nuove = estrai(scarica("realtime/realtime.jsonl"))
    if not nuove:
        sys.exit("nessuna lettura ARPAE recente: non scrivere")
    nuove = {t: r for t, r in nuove.items() if t <= time.time() + 300 and r}  # le medie del giorno portano la data di domani
    da = max(nuove) - 26 * 3600
    if sum(t < min(nuove) and t >= da for t in D) < 60:
        try:
            D.update(dal(datetime.fromtimestamp(da, timezone.utc).date() + timedelta(days=1)))
        except OSError as e:
            print("file del mese non letto:", type(e).__name__)
    for t, r in nuove.items():
        D[t] = {**D.get(t, {}), **r}
    D = {t: r for t, r in D.items() if da <= t <= time.time() + 300 and r}
    json.dump(D, open(copia, "w"))
    return D


def giornata(g, L, M, ritocchi=None):
    """Minima, massima, media e ore solari stimate del giorno g; None se mancano piu' di due ore di letture. ritocchi: correzioni gia' fatte."""
    from zoneinfo import ZoneInfo
    R, solare = ZoneInfo("Europe/Rome"), timezone(timedelta(hours=1))
    x = [(q[0], q[1], q[3]["r"]) for q in L if datetime.fromtimestamp(q[0], R).date() == g]
    if len(x) < 88:
        return None
    n, m = (sum(q) for q in ritocchi or (ritocco("n", x, M), ritocco("x", x, M)))
    ore = {}
    for t, c, *_ in L:
        q = datetime.fromtimestamp(t, solare)
        if q.date() == g:
            ore.setdefault(q.hour, []).append(min(max(c, n), m))
    e = M["giorno"]
    o = {"n": round(n, 1), "x": round(m, 1), "m": round(sum(c for _, c, _ in x) / len(x), 1),
         "sn": e["n"]["sd"], "sx": e["x"]["sd"], "o": "", "f": "a"}
    if len(ore) == 24 and all(len(v) >= 3 for v in ore.values()):
        o["ore"] = [round(sum(ore[h]) / len(ore[h]), 1) for h in range(24)]
    return o


def finora(L, M):
    """Minima e massima della giornata in corso, L = [(secondi, stima, letture)]. Un estremo si corregge solo quando e' passato,
    cioe' se dopo la temperatura si e' mossa di almeno un grado."""
    c = [q[1] for q in L]
    (n, dn), (x, dx) = ritocco("n", L, M), ritocco("x", L, M)
    return min(n + dn * (max(c[c.index(n):]) >= n + 1), c[-1]), max(x + dx * (min(c[c.index(x):]) <= x - 1), c[-1])


def main(uscita):
    from zoneinfo import ZoneInfo
    import leggi_centro
    M = json.load(open(os.path.join(QUI, "stima.json")))
    L = righe(letture(uscita + ".arpae"), M)
    # si parla dell'ultimo quarto d'ora in cui c'e' anche Vergiano, la stazione piu' vicina
    D = json.load(open(uscita + ".arpae"))
    buone = [q for q in L if "t_verg" in D[str(q[0])]]
    if not buone or time.time() - buone[-1][0] > 3 * 3600:
        sys.exit("letture ARPAE ferme da piu' di tre ore: non scrivere")
    L = [q for q in L if q[0] <= buone[-1][0]]
    t, R = L[-1][0], ZoneInfo("Europe/Rome")
    x = L[-1][3]
    oggi = [q for q in L if datetime.fromtimestamp(q[0], R).date() == datetime.fromtimestamp(t, R).date()]
    notte = "notte" if sole(t)[0] < 0 else "giorno"
    minima, massima = finora([(q[0], q[1], q[3]["r"]) for q in oggi], M)
    fuori = []
    for n, luogo in ((1, "centro"), (2, "periferia")):
        T = L[-1][n]
        fuori.append({"luogo": luogo, "stima": True, "t": t * 1000, "temp": round(T, 1), "err": M["errore"][luogo][notte],
                      "umid": None if x["acqua"] is None else round(min(100, 100 * x["acqua"] / vapore(T))), "vento": None if x["vento"] is None else round(x["vento"], 1),
                      "min": round(minima if n == 1 else min(q[n] for q in oggi), 1), "max": round(massima if n == 1 else max(q[n] for q in oggi), 1),
                      "serie": [[q[0] * 1000, round(min(max(q[n], minima), massima) if n == 1 and q[0] >= oggi[0][0] else q[n], 1)] for q in L if q[0] > t - GIORNO]})
    try:
        B = leggi_centro.bollettini(uscita + ".boll")
        loc = [{"t": q[0] * 1000, "rain_rate": q[3]["mm"], "temperature": q[1], "humidity": None if q[3]["acqua"] is None else min(100, 100 * q[3]["acqua"] / vapore(q[1])), "sereno": q[3]["sereno"]} for q in L]
        c = leggi_centro.cielo(t * 1000, loc, B)
        if c:
            fuori[0]["cielo"] = c
        fuori[0]["cieli"] = [[c[k] for k in ("t", "nubi", "mm", "neve", "vis", "nebbia", "tuono")] for u in range(t - GIORNO, t, 1800) if (c := leggi_centro.cielo(u * 1000, loc, B))]
    except Exception as e:
        print("bollettino non letto:", type(e).__name__)
    json.dump(fuori, open(uscita, "w"))
    print("t =", t * 1000, f"{datetime.fromtimestamp(t, R):%H:%M}", *(f"{q['luogo']} {q['temp']} °C ±{q['err']} ({q['min']}/{q['max']})" for q in fuori), "umidità", fuori[0]["umid"], "vento", fuori[0]["vento"], "serie", len(fuori[0]["serie"]), fuori[0].get("cielo"))


if __name__ == "__main__":
    main(sys.argv[1])
