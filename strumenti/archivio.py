"""Aggiorna l'archivio di un giorno alla volta, con le misure della stazione del centro e del pluviometro ARPAE.

python3 archivio.py PRIMO_GIORNO CARTELLA [giorni_gia_scritti.txt]

Prepara un file JSON per ogni giorno, da PRIMO_GIORNO a ieri, che manca o e' incompleto, e stampa l'elenco delle scritture.
Il terzo argomento e' l'elenco salvato da db_list (una riga JSON per documento: id, data, version). Solo libreria standard.
"""
import csv, gzip, io, json, os, re, sys, time, urllib.request, zipfile
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

ROMA, SOLARE, UN = ZoneInfo("Europe/Rome"), timezone(timedelta(hours=1)), timedelta(days=1)
# Senza una giornata intera in centro si usa la griglia ERG5 di ARPAE: scarto tipico del centro e suo errore, per stagione (2025-26).
SCARTO = [((1.1, 1.05), (0.2, 0.45)), ((2.2, 1.25), (0.5, 0.55)), ((2.4, 1.2), (0.3, 0.61)), ((1.3, 0.99), (0.2, 0.57))]
memoria = {}


def leggi(url):
    if url not in memoria:
        r = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; climate-research)"})
        with urllib.request.urlopen(r, timeout=90) as u:
            memoria[url] = u.read()
        time.sleep(1)
    return memoria[url]


def letture(g):
    j = json.loads(leggi(f"https://meteosantarcangelo.it/api/get_graph_data.php?range=day&date={g}"))
    return [(datetime.fromisoformat(r["timestamp"]), float(r["temperature"])) for r in j.get("graphData") or [] if r["temperature"] is not None]


def temperatura(g, righe, dopo=()):
    """Minima, massima e media delle 24 ore; None se la registrazione si e' interrotta per piu' di un'ora."""
    zero = datetime.combine(g, datetime.min.time())
    t = [zero, *(a for a, _ in righe), zero + UN]
    if not righe or max(b - a for a, b in zip(t, t[1:])) > timedelta(hours=1):
        return None
    x, ore = [v for _, v in righe], {}
    for a, v in [*righe, *dopo]:
        s = a.replace(tzinfo=ROMA).astimezone(SOLARE)
        if s.date() == g:
            ore.setdefault(s.hour, []).append(v)
    o = {"n": min(x), "x": max(x), "m": round(sum(x) / len(x), 1), "sn": 0, "sx": 0, "o": "c", "f": "m"}
    if len(ore) == 24 and all(len(v) >= 9 for v in ore.values()):
        o["ore"] = [round(sum(ore[h]) / len(ore[h]), 1) for h in range(24)]
        o["m"] = round(sum(o["ore"]) / 24, 1)
    return o


def erg5(g):
    z = zipfile.ZipFile(io.BytesIO(leggi(f"https://dati-simc.arpae.it/opendata/erg5v2/timeseries/02151/02151_{g.year}.zip")))
    r = next((r for r in csv.DictReader(io.StringIO(z.read(f"02151_{g.year}_d.csv").decode())) if r["PragaDate"] == str(g)), None)
    return r


def griglia(g):
    r = erg5(g)
    if not r or not r["DAILY_TMIN"] or not r["DAILY_TMAX"]:
        return None
    (dn, sn), (dx, sx) = SCARTO[g.month % 12 // 3]
    n, x = float(r["DAILY_TMIN"]) + dn, float(r["DAILY_TMAX"]) + dx
    if n > x - 0.2:
        n, x = (n + x) / 2 - 0.1, (n + x) / 2 + 0.1
    m = float(r["DAILY_TAVG"]) + (dn + dx) / 2 if r["DAILY_TAVG"] else (n + x) / 2
    return {"n": round(n, 1), "x": round(x, 1), "m": round(m, 1), "sn": sn, "sx": sx, "o": "", "f": "r"}


def pioggia(g):
    """Somma delle 24 ore (UTC) del pluviometro ARPAE di Santarcangelo; None se ne manca qualcuna."""
    ore = {}
    for mese in sorted({f"{q:%Y-%m}" for q in (g, g + UN)}):
        k = "pioggia" + mese
        if k not in memoria:
            memoria[k] = {}
            try:
                dati = gzip.decompress(leggi(f"https://dati-simc.arpae.it/opendata/osservati/meteo/storico/{mese}.json.gz")).decode()
            except OSError:
                continue
            for r in dati.splitlines():
                if '"lon": 1243751, "lat": 4406832' in r:
                    j = json.loads(r)
                    for b in j["data"]:
                        v = b.get("vars", {}).get("B13011", {}).get("v")
                        if b.get("timerange") == [1, 0, 3600] and v is not None:
                            memoria[k][datetime.fromisoformat(j["date"].replace("Z", "")).replace(tzinfo=None) - timedelta(hours=1)] = float(v)
        ore.update(memoria[k])
    v = [ore.get(datetime.combine(g, datetime.min.time()) + timedelta(hours=h)) for h in range(24)]
    return None if None in v else round(sum(v), 1)


def cielo(a, b):
    """{giorno: (nuvole %, vento km/h)} da ERA5, che arriva con quasi una settimana di ritardo."""
    j = json.loads(leggi("https://archive-api.open-meteo.com/v1/archive?latitude=44.0634&longitude=12.4467&models=era5&timezone=GMT"
                         f"&start_date={a}&end_date={b}&daily=cloud_cover_mean,wind_speed_10m_mean"))["daily"]
    return {g: (round(n), round(v)) for g, n, v in zip(j["time"], j["cloud_cover_mean"], j["wind_speed_10m_mean"]) if n is not None and v is not None}


def main(primo, cartella, elenco=None):
    vecchi = {}
    if elenco:
        for r in open(elenco):
            if r.strip().startswith("{") and "version" in (q := json.loads(r)) and re.fullmatch(r"\d{4}-\d\d-\d\d", str(q.get("id"))):
                vecchi[q["id"]] = q
    ieri, g, nuovi, avvisi = datetime.now(ROMA).date() - UN, date.fromisoformat(primo), {}, []
    while g <= ieri:
        q = dict(vecchi.get(str(g), {}).get("data") or {})
        if q.get("o") != "c" and (not q or g >= ieri - 7 * UN):
            try:
                d = letture(g)
                t = temperatura(g, d, letture(g + UN) if d and d[0][0].replace(tzinfo=ROMA).dst() else ()) or (None if q else griglia(g))
                q.update(t or {})
            except Exception as e:
                avvisi.append(f"{g} temperatura: {e}")
        if "n" in q and q.get("p") is None:
            try:
                q["p"] = pioggia(g)
                if q["p"] is None and g < ieri - 3 * UN and (r := erg5(g)) and r["DAILY_PREC"]:  # al pluviometro mancano ore
                    q.update(p=float(r["DAILY_PREC"]), pf="r")
            except Exception as e:
                avvisi.append(f"{g} pioggia: {e}")
        if "n" in q:
            nuovi[str(g)] = {"d": str(g), "p": None, "nu": None, "ve": None, **q}
        else:
            avvisi.append(f"{g}: nessuna temperatura")
        g += UN
    senza = [d for d, q in nuovi.items() if q["nu"] is None and d <= str(ieri - 5 * UN)]
    if senza:
        try:
            for d, (n, v) in cielo(min(senza), max(senza)).items():
                if d in senza:
                    nuovi[d].update(nu=n, ve=v)
        except Exception as e:
            avvisi.append(f"nuvole e vento: {e}")
    os.makedirs(cartella, exist_ok=True)
    scritture = []
    for d, q in nuovi.items():
        v = vecchi.get(d)
        if v and v["data"] == q:
            continue
        f = os.path.abspath(os.path.join(cartella, d + ".json"))
        json.dump(q, open(f, "w"))
        scritture.append({"op": "set", "path": "giorni/" + d, "file_path": f, **({"ifVersion": v["version"]} if v else {})})
        print(d, {k: x for k, x in q.items() if k != "ore"})
    print("AVVISI:", "; ".join(avvisi) or "nessuno")
    print("SCRITTURE:", json.dumps(scritture[-50:]))


if __name__ == "__main__":
    main(*sys.argv[1:])
