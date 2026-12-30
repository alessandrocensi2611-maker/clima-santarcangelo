"""Lettura attuale della stazione del centro, con le ultime 24 ore ogni 10 minuti: python3 leggi_centro.py FILE [attendi]

Aggiunge il tempo che fa: nuvole, nebbia, neve e temporali dal bollettino dell'aeroporto di Rimini (o Cervia, o Forli'), pioggia e sole dalla stazione.
Con "attendi" aspetta prima il prossimo minuto che finisce per 4: la stazione scrive ogni 5 minuti, ai minuti 3 e 8. Solo libreria standard.
"""
import json, math, os, re, sys, time, urllib.error, urllib.request
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

ROMA = ZoneInfo("Europe/Rome")


def giorno(d):
    r = urllib.request.Request(f"https://meteosantarcangelo.it/api/get_graph_data.php?range=day&date={d:%Y-%m-%d}", headers={"User-Agent": "Mozilla/5.0 (compatible; climate-research)"})
    with urllib.request.urlopen(r, timeout=30) as u:
        return [q for q in json.load(u).get("graphData") or [] if q["temperature"] is not None]


def ms(q):
    if "t" in q:  # stime da ARPAE (stima.py)
        return q["t"]
    return int(datetime.fromisoformat(q["timestamp"]).replace(tzinfo=ROMA).timestamp() * 1000)


def sole(t):
    """Seno dell'altezza del sole a Santarcangelo."""
    g, r = t / 864e5 - 10957.5, math.pi / 180
    a = (357.528 + .9856003 * g) * r
    l = (280.46 + .9856474 * g) * r + (1.915 * math.sin(a) + .02 * math.sin(2 * a)) * r
    d = math.asin(math.sin(23.439 * r) * math.sin(l))
    h = ((18.697374558 + 24.06570982441908 * g) * 15 + 12.4467) * r - math.atan2(math.cos(23.439 * r) * math.sin(l), math.cos(l))
    return math.sin(44.0634 * r) * math.sin(d) + math.cos(44.0634 * r) * math.cos(d) * math.cos(h)


def bollettini(copia=None):
    """Bollettini aeroportuali delle ultime 25 ore. Se il servizio ha un guasto riprova una volta, poi usa la copia della lettura prima."""
    r = urllib.request.Request("https://aviationweather.gov/api/data/metar?ids=LIPR,LIPC,LIPK&format=json&hours=25", headers={"User-Agent": "climate-page/1.0"})
    L = None
    for prova in (1, 2):
        try:
            with urllib.request.urlopen(r, timeout=30) as u:
                L = json.load(u)
            break
        except OSError as e:
            codice = getattr(e, "code", 0)
            print("bollettino:", codice or type(e).__name__)
            if prova == 2 or 0 < codice < 500:  # un rifiuto non si ritenta
                break
            time.sleep(8)
    if L is None:
        if not copia or not os.path.exists(copia):
            raise OSError("nessun bollettino")
        L = json.load(open(copia))
    elif copia:
        json.dump(L, open(copia, "w"))
    D = {"LIPR": [], "LIPC": [], "LIPK": []}
    for m in L:
        raw = " " + re.split(r" (?:RMK|TEMPO|BECMG|NOSIG)", m["rawOb"])[0].split("Z ", 1)[-1] + " "
        nubi = [{"FEW": .2, "SCT": .45, "BKN": .75, "OVC": 1, "VV": 1}[k] for k in re.findall(r" (FEW|SCT|BKN|OVC|VV)(?:\d{3}|///)", raw)]
        v = re.search(r" (\d{4})(?:NDV)? ", re.sub(r" \d{5}(?:G\d\d)?KT", "", raw))
        vis = 10000 if "CAVOK" in raw or not v or v[1] == "9999" else int(v[1])
        f = [x for x in raw.split() if re.fullmatch(r"[+-]?(VC)?(MI|BC|PR|DR|BL|SH|TS|FZ)?((DZ|RA|SN|SG|PL|GR|GS|UP|BR|FG|HZ|FU|DU|SA)+)?", x) and x]
        forza = lambda x: .5 if x[0] == "-" else 6 if x[0] == "+" else 2
        acqua = [forza(x) for x in f if re.search("DZ|RA|UP|PL|GR|GS", x) and "VC" not in x]
        neve = [forza(x) for x in f if re.search("SN|SG", x) and "VC" not in x]
        noto = bool(nubi) or bool(re.search(" (CAVOK|NCD|NSC|SKC|CLR) ", raw))
        D[m["icaoId"]].append({"t": m["obsTime"] * 1000, "da": m["icaoId"], "nubi": max(nubi, default=0) if noto else None, "vis": vis, "nebbia": any(re.fullmatch("(FZ|PR)?FG", x) for x in f) and vis < 1500,
                               "pioggia": max(acqua, default=0), "neve": max(neve, default=0), "tuono": any("TS" in x for x in f), "nome": {"LIPR": "Rimini", "LIPC": "Cervia", "LIPK": "Forlì"}[m["icaoId"]]})
    return D


def cielo(t, locali, D):
    """Il tempo in centro all'istante t, dai bollettini piu' vicini e dalla mezz'ora di letture della stazione. None se non si sa."""
    b = None
    for k in ("LIPR", "LIPC", "LIPK"):
        c = [m for m in D[k] if -10 * 6e4 <= t - m["t"] <= 100 * 6e4 and m["nubi"] is not None]
        if c:
            b = max(c, key=lambda m: m["t"])
            break
    q = [x for x in locali if 0 <= t - ms(x) <= 32 * 6e4]
    if not b:
        return None
    ultimi = [float(x.get("rain_rate") or 0) for x in q if t - ms(x) <= 21 * 6e4]
    um, te = (float(q[-1]["humidity"] or 0), float(q[-1]["temperature"])) if q else (90, 10)
    nubi, vis, nebbia = b["nubi"], b["vis"], b["nebbia"] and um >= 93
    mm = max(ultimi, default=0) or (min(b["pioggia"] or b["neve"], 1) if um >= 88 else 0)
    if b["nebbia"] and not b["pioggia"] and not b["neve"] and mm < 1:  # nel pluviometro gocciola la nebbia
        mm = 0
    neve = mm > 0 and (b["neve"] > 0 and te <= 3 or te <= .3)
    s = sole(t)
    if s > .13 and q and "sereno" in q[-1]:
        k = max((x["sereno"] for x in q if x["sereno"] is not None), default=None)
    elif s > .13 and len(q) >= 3:  # di giorno decide il sole misurato in centro; divisore = cielo sereno per questo sensore
        rif = [.45, .45, .5, .62, .73, .8, .86, .9][min(7, int(math.degrees(math.asin(s)) // 6))]
        k = max(float(x["solar_radiation"] or 0) / (1098 * sole(ms(x)) * math.exp(-.057 / sole(ms(x)))) for x in q if sole(ms(x)) > .1) / rif
    else:
        k = None
    if k is not None:
        if k > .8:
            nubi, nebbia = min(nubi, .35), False
        else:
            nubi = max(nubi, .9 if k < .35 else .5)
    if mm:
        nubi = max(nubi, .9)
    if not nebbia and vis < 1500:
        vis = 1500
    tuono = b["tuono"] or (mm > 0 and any(m["tuono"] and abs(t - m["t"]) < 45 * 6e4 for m in D["LIPC"]))
    return {"t": t, "nubi": round(nubi, 2), "mm": round(mm, 1), "neve": int(neve), "vis": int(vis if nebbia or vis >= 1500 else 1500), "nebbia": int(nebbia), "tuono": int(tuono), "da": b["nome"], "ora": b["t"]}


def main(uscita, attendi=None):
    if attendi:
        t = time.time()
        time.sleep(min(580, (240 - t % 600) % 600 or 600))
    ora = datetime.now(ROMA)
    ieri_f = uscita + ".ieri"  # ieri si scarica una volta sola
    if os.path.exists(ieri_f):
        k, ieri = json.load(open(ieri_f))
    if not os.path.exists(ieri_f) or k != str(ora.date()):
        ieri = giorno(ora - timedelta(days=1))
        json.dump([str(ora.date()), ieri], open(ieri_f, "w"))
    oggi = giorno(ora)
    u = (oggi or ieri)[-1]
    n = lambda k: None if u.get(k) is None else float(u[k])
    if not -25 <= n("temperature") <= 50:
        sys.exit("temperatura fuori scala: non scrivere")
    x = [float(q["temperature"]) for q in (oggi or ieri)]
    serie = [[ms(q), float(q["temperature"])] for q in ieri + oggi if ms(q) > ms(u) - 864e5]
    o = {"luogo": "centro", "t": ms(u), "temp": n("temperature"), "umid": n("humidity"), "vento": n("wind_speed"), "raffica": n("wind_gust"),
         "rad": n("solar_radiation"), "min": min(x), "max": max(x), "serie": serie[::-2][::-1]}
    try:  # se il bollettino manca la temperatura si salva lo stesso
        D, L = bollettini(uscita + ".boll"), ieri + oggi
        c = cielo(o["t"], L, D)
        if c:
            o["cielo"] = c
        o["cieli"] = [[c[k] for k in ("t", "nubi", "mm", "neve", "vis", "nebbia", "tuono")] for t in range(o["t"] - 24 * 3600000, o["t"], 1800000) if (c := cielo(t, L, D))]
    except Exception as e:
        print("bollettino non letto:", type(e).__name__)
    json.dump(o, open(uscita, "w"))
    print("t =", o["t"], u["timestamp"], o["temp"], "°C", {k: v for k, v in o.get("cielo", {}).items() if k != "t"}, "; letto alle", f"{datetime.now(ROMA):%H:%M}")


if __name__ == "__main__":
    main(*sys.argv[1:])
