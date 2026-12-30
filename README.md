# Clima di Santarcangelo di Romagna

Il clima e gli estremi di temperatura di Santarcangelo dal 1940 a oggi: stime con il loro margine di errore, e la pioggia misurata dal 2007.

- `sito/`: la pagina e i suoi dati.
- `strumenti/aggiorna.py`: ricalcola la temperatura in centro e in periferia, legge cielo e previsioni, aggiunge il giorno finito. Ogni giro chiama il successivo dopo i minuti di attesa dell'ambiente `attesa` (Settings > Environments > attesa > Wait timer: 8); se la catena si ferma la fa ripartire l'orario di GitHub, spesso in ritardo.
- `archivio/giorni.json`: i giorni aggiunti dopo l'ultima ricostruzione.
- `sito/contatti.json`: la chiave del modulo "Contattaci". Finche' e' vuota il modulo non si vede.

## Fonti

- ERA5: contiene informazioni modificate del Copernicus Climate Change Service, 2026, tramite [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
  La Commissione europea e l'ECMWF non sono responsabili dell'uso che se ne fa.
- [ARPAE Emilia-Romagna](https://dati.arpae.it/): Eraclito, ERG5, osservazioni (CC BY 4.0), rielaborate.
- [MeteoNetwork](https://www.meteonetwork.eu/), stazione di Savignano sul Rubicone (CC BY 4.0), rielaborata.
- NOAA: ISD, GHCN-Daily e bollettini aeroportuali di aviationweather.gov.
- Le stime del centro sono calibrate sulla stazione di [meteosantarcangelo.it](https://meteosantarcangelo.it/), quelle della periferia su una stazione amatoriale
  a est del paese. Il sito non ne ripubblica le misure.
- Previsioni: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Uso non commerciale.
- Foto: Toni Pecoraro, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Panorama_di_Santarcangelo_di_Romagna.jpg), pubblico dominio, ritoccata.
- Caratteri Abril Fatface e Jost: SIL Open Font License.

I dati sono elaborazioni non ufficiali: per allerte e usi tecnici fanno fede ARPAE e Protezione civile.
