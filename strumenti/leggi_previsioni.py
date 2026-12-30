"""Previsioni ogni 3 ore per il centro di Santarcangelo: python3 leggi_previsioni.py FILE

Cinque modelli gratuiti letti da Open-Meteo (CC BY 4.0, uso non commerciale, senza chiave), ognuno corretto sulla stazione del centro e poi
pesato. Pesi e correzioni sono in previsioni.json, preparati da calibra_previsioni.py. Solo libreria standard.
"""
import json, math, os, sys, time, urllib.error, urllib.parse, urllib.request

QUI = os.path.dirname(os.path.abspath(__file__))
VARI = ["temperature_2m", "relative_humidity_2m", "precipitation", "snowfall", "weather_code", "cloud_cover", "wind_speed_10m", "is_day"]
FONTE = "Media di cinque modelli meteo (ItaliaMeteo-ARPAE, Germania, Francia e due del centro europeo, uno dei quali con intelligenza artificiale), corretta sul centro del paese"


def termini(ora, anno, temp, nubi):
    """Da che cosa dipende lo scarto di un modello dalla stazione: ora (UTC), giorno dell'anno, temperatura e nuvole previste."""
    h, a = 2 * math.pi * ora / 24, 2 * math.pi * anno / 365.25
    b = [1, math.cos(h), math.sin(h), math.cos(2 * h), math.sin(2 * h)]
    n = ((50 if nubi is None or nubi != nubi else nubi) - 50) / 50
    return b + [x * y for x in (math.cos(a), math.sin(a)) for y in b[:3]] + [(temp - 14) / 10, *(n * y for y in b[:3])]


def media(v):
    v = [x for x in v if x is not None]
    return sum(v) / len(v) if v else None


def tipo(prob, mm, neve, temp, codici, nubi, umid):
    """Il disegno del riquadro. codici: quelli di ogni modello nelle tre ore."""
    if prob >= .4:
        if any(c >= 95 for L in codici for c in L):
            return "tuono"
        return "neve" if neve > .7 and temp < 3 else "misto" if neve > .2 and temp < 4 else "pioggia"
    n = sum(any(c in (45, 48) for c in L) for L in codici)
    if n >= 2 or n and (umid or 0) >= 95:
        return "nebbia"
    return "sole" if nubi < 20 else "poco" if nubi < 50 else "nubi" if nubi < 88 else "coperto"


def pulisci(j, M, adesso):
    """Dalle ore dei modelli alle prossime 42 ore: abbastanza per mostrarne sempre 24 fino alla lettura dopo."""
    h, nomi = j["hourly"], list(M["modelli"])
    v = lambda k, m, i: (h.get(f"{k}_{m}") or [None] * len(h["time"]))[i]
    ore = []
    for i, t in enumerate(h["time"]):
        if t % 10800 or i < 2 or not adesso < t * 1000 <= adesso + 42 * 3600000:
            continue
        g, somma, peso = time.gmtime(t), 0, 0
        for m in nomi:
            x = v("temperature_2m", m, i)
            if x is not None:
                p = M["modelli"][m]["peso"]
                somma += p * (x + sum(a * b for a, b in zip(M["modelli"][m]["scarto"], termini(g.tm_hour, g.tm_yday, x, v("cloud_cover", m, i)))))
                peso += p
        tre = {m: [v("precipitation", m, k) for k in (i - 2, i - 1, i)] for m in nomi}
        acqua = {m: sum(x) for m, x in tre.items() if None not in x}
        if peso < .4 or len(acqua) < 2:
            break
        temp = somma / peso
        if not -30 < temp < 50:
            sys.exit("previsione fuori scala: non scrivere")
        a, b, c = M["pioggia"]
        prob = 1 / (1 + math.exp(-a - b * sum(x >= .3 for x in acqua.values()) / len(acqua) - c * media([math.log1p(x) for x in acqua.values()])))
        mm, giu = media(acqua.values()), range(i - 2, i + 1)
        # la neve e' in cm: 0,7 cm per ogni mm d'acqua
        neve = [min(1, sum(v("snowfall", m, k) or 0 for k in giu) / .7 / x) for m, x in acqua.items() if x > .1 and v("snowfall", m, i) is not None]
        nubi = media([v("cloud_cover", m, k) for m in nomi for k in giu])
        ore.append({"t": t * 1000, "temp": round(temp, 1), "mm": round(mm, 1), "prob": round(100 * prob), "neve": round(media(neve) or 0, 2), "vento": round(media([v("wind_speed_10m", m, i) for m in nomi]) or 0),
                    "di": int(max((v("is_day", m, i - 1) or 0) for m in nomi)), "tipo": tipo(prob, mm, media(neve) or 0, temp, [[c for k in giu if (c := v("weather_code", m, k)) is not None] for m in nomi], 50 if nubi is None else nubi, media([v("relative_humidity_2m", m, k) for m in nomi for k in giu]))})
    if len(ore) < 8:
        sys.exit("meno di 24 ore di previsione: non scrivere")
    return {"t": adesso, "fonte": FONTE, "err": M["errore"], "ore": ore}


def main(uscita):
    M = json.load(open(os.path.join(QUI, "previsioni.json")))
    q = urllib.parse.urlencode({"latitude": 44.0634, "longitude": 12.4467, "timezone": "GMT", "timeformat": "unixtime", "forecast_days": 3, "hourly": ",".join(VARI), "models": ",".join(M["modelli"])})
    try:
        with urllib.request.urlopen(urllib.request.Request("https://api.open-meteo.com/v1/forecast?" + q, headers={"User-Agent": "climate-page/1.0"}), timeout=40) as u:
            j = json.load(u)
    except urllib.error.HTTPError as e:
        sys.exit(f"Open-Meteo ha risposto {e.code}: " + e.read(300).decode("utf8", "replace"))
    except OSError as e:
        sys.exit("Open-Meteo non risponde: " + type(e).__name__)
    o = pulisci(j, M, int(time.time() * 1000))
    json.dump(o, open(uscita, "w"))
    print("t =", o["t"], "passi:", len(o["ore"]), *(f"{time.strftime('%d/%H', time.gmtime(x['t'] / 1000))}Z {x['temp']}° {x['tipo']} {x['prob']}%" for x in o["ore"][:8]))


if __name__ == "__main__":
    main(sys.argv[1])
