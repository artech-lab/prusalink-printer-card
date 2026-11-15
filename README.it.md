# PrusaLink Printer Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories/)
[![GitHub release](https://img.shields.io/github/v/release/artech-lab/prusalink-printer-card)](https://github.com/artech-lab/prusalink-printer-card/releases)
[![Validate](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml/badge.svg)](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml)
[![Licenza: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)

[English](README.md) | **Italiano**

Una card per le plance di Home Assistant dedicata alle stampanti 3D collegate con
l'[integrazione PrusaLink](https://www.home-assistant.io/integrations/prusalink/): camera live e anteprima
del lavoro, progresso, tempo rimanente, grafici delle temperature, ventole e comandi di stampa in un'unica
card. Aggiungila e trova la stampante da sola: niente helper, niente YAML, niente riavvii.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/preview.png" alt="La card con dati dimostrativi: stampa con camera live, pausa con anteprima del lavoro, inattiva" width="760">

<sub>Schermate realizzate con dati dimostrativi.</sub>

## Funzionalità

- **Nessuna configurazione**: la stampante e tutte le sue entità vengono trovate da sole, in qualsiasi
  lingua e anche se hai rinominato gli entity id. Con più stampanti ne scegli una nell'editor.
- **Immagini**: una camera live facoltativa in alto e, durante un lavoro, l'anteprima fornita da PrusaLink.
- **Progresso a colpo d'occhio**: stato, percentuale, barra di avanzamento, nome del file, ora di avvio,
  **tempo rimanente** e **fine stimata**, aggiornati ogni pochi secondi.
- **Grafici delle temperature** di ugello e piano, con valore attuale e target dallo storico del recorder.
- **Dettagli**: materiale, velocità di stampa, ventole di stampa e hotend (che girano in base ai giri),
  diametro dell'ugello e un sensore di energia facoltativo.
- **Comandi**: Pausa, Riprendi, Continua (dopo una richiesta di attenzione) e Annulla, con un tocco di
  conferma prima di annullare.
- **Italiano e inglese**, secondo lingua, formato dei numeri e dell'ora del tuo profilo di Home Assistant.
- **Aspetto nativo**: colori del tema, modalità chiara e scura, layout a sezioni, utilizzabile da tastiera,
  editor visuale per ogni opzione.

## Requisiti

- Home Assistant 2024.8 o successivo.
- Una stampante aggiunta con l'integrazione **PrusaLink** (Prusa MK4/MK4S, MK3.9/MK3.5, MINI, XL, Core One e
  le altre stampanti con PrusaLink).

## Installazione

### HACS (consigliata)

[![Apri la tua istanza di Home Assistant e questo repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=artech-lab&repository=prusalink-printer-card&category=plugin)

1. Premi il pulsante qui sopra, oppure in HACS apri il menu (⋮) > **Repository personalizzati** e aggiungi
   `https://github.com/artech-lab/prusalink-printer-card` con tipo **Dashboard**.
2. Scarica **PrusaLink Printer Card**.
3. Ricarica il browser (o riavvia l'app).

Da Home Assistant 2026.11 HACS è integrato come **Marketplace**: i passaggi sono gli stessi.
HACS registra da solo la risorsa della plancia. Se le plance sono in modalità YAML, aggiungi
`/hacsfiles/prusalink-printer-card/prusalink-printer-card.js` come risorsa di tipo `module`.

### Manuale

1. Scarica `prusalink-printer-card.js` dall'[ultima release](https://github.com/artech-lab/prusalink-printer-card/releases/latest).
2. Copialo in `/config/www/prusalink-printer-card.js`.
3. Impostazioni > Plance > ⋮ > **Risorse** > Aggiungi risorsa: URL `/local/prusalink-printer-card.js`, tipo **Modulo JavaScript**.
4. Ricarica il browser.

## Utilizzo

Modifica una plancia, aggiungi una card e scegli **PrusaLink Printer Card**, oppure incolla:

```yaml
type: custom:prusalink-printer-card
```

Non serve altro. PrusaLink non ha una camera live: se hai una camera puntata sulla stampante (ESPHome,
Prusa Connect, una camera generica...), sceglila come **Camera live** nell'editor. Senza camera la card
mostra l'anteprima del lavoro durante la stampa.

Tocca l'immagine, l'intestazione, un grafico o un riquadro per aprire il dettaglio di quell'entità.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/paused-light-it.png" alt="Lavoro in pausa, tema chiaro, italiano" width="380">

## Configurazione

Tutte le opzioni sono disponibili nell'editor visuale e sono tutte facoltative.

| Opzione | Predefinito | Descrizione |
| --- | --- | --- |
| `device` | prima stampante PrusaLink | La stampante (dispositivo) da mostrare |
| `name` | nome del dispositivo | Titolo della card |
| `subtitle` | modello del dispositivo | Testo prima dello stato; `""` lo nasconde |
| `camera_entity` | – | Camera live mostrata sopra l'anteprima del lavoro |
| `energy_entity` | – | Sensore di energia mostrato in un riquadro (ad esempio l'"energia oggi" di una presa smart) |
| `hours_to_show` | `3` | Ore di storico nei grafici delle temperature (1-24) |
| `show_media` | `true` | Mostra l'area camera / anteprima |
| `show_charts` | `true` | Mostra i grafici delle temperature |
| `show_details` | `true` | Mostra i riquadri dei dettagli |
| `show_actions` | `true` | Mostra i pulsanti del lavoro |

Avanzate: ogni entità PrusaLink può essere sostituita con `<nome>_entity`, dove `<nome>` è uno tra `status`,
`progress`, `file`, `material`, `speed`, `start`, `finish`, `nozzle`, `nozzle_target`, `bed`,
`bed_target`, `fan_print`, `fan_hotend`, `nozzle_diameter`, `preview`, `pause`, `resume`, `continue`,
`cancel`. Di solito non serve. Un esempio completo è in [`examples/full.yaml`](examples/full.yaml).

## Come viene trovata la stampante

La card legge il registro delle entità di Home Assistant, tiene le entità create dall'integrazione PrusaLink
per il dispositivo scelto e le riconosce dalla chiave di traduzione (ad esempio `nozzle_temperature`), che
è la stessa in ogni lingua e non cambia se rinomini un'entità. Le entità disattivate vengono ignorate e i
relativi riquadri nascosti.

## Lingue

La card segue la lingua del profilo utente di Home Assistant: sono inclusi italiano e inglese, le altre
lingue usano l'inglese. Per aggiungerne una copia il blocco `en` di `PPC_I18N` in
[`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js), traduci le stringhe e apri una pull
request: i test unitari controllano che ci siano tutte le chiavi e i segnaposto.

## Risoluzione dei problemi

- **"Custom element doesn't exist: prusalink-printer-card"**: la risorsa manca o è in cache. Controlla
  Impostazioni > Plance > Risorse, poi ricarica la pagina svuotando la cache.
- **"Nessuna stampante PrusaLink trovata"**: aggiungi la stampante con l'integrazione PrusaLink, oppure
  sceglila nell'editor. La card non supporta le entità di OctoPrint o Prusa Connect.
- **Viene mostrata la stampante sbagliata**: con più stampanti scegli quella giusta nel campo **Stampante**.
- **Pausa o Annulla sono grigi**: l'entità del pulsante non è disponibile, di solito perché la stampante è
  offline o lo stato del lavoro è cambiato; tornano attivi da soli.
- **Nessuna immagine**: PrusaLink fornisce l'anteprima solo durante un lavoro; aggiungi una **Camera live**
  per avere sempre un'immagine.
- Se in passato hai installato la card a mano, elimina quella copia da Impostazioni > Plance > Risorse in
  modo che resti solo la risorsa di HACS. Con due copie la console del browser mostra un avviso che inizia
  con `PRUSALINK-PRINTER-CARD`.

## Sviluppo

La card è un unico file senza dipendenze,
[`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js), senza passaggi di build.

```bash
npm test             # test unitari di ricerca entità, formattazione, grafici e traduzioni (Node 20+)
npm install && npx playwright install chromium   # una volta, per i due comandi seguenti
npm run test:e2e     # test nel browser con un Home Assistant simulato
npm run screenshots  # rigenera le immagini in images/ con dati dimostrativi
```

Il progetto include una guida [`CLAUDE.md`](CLAUDE.md) e comandi per
[Claude Code](https://claude.com/claude-code) (`/publish`, `/release`).

## Avvertenze

Progetto della comunità, non affiliato né approvato da Prusa Research. Prusa e PrusaLink sono marchi dei
rispettivi proprietari. L'annullamento di una stampa non si può revocare: la card chiede sempre una conferma.

## Licenza

Copyright © 2026 The prusalink-printer-card contributors. Rilasciata sotto la
[GNU General Public License v3.0 o successiva](LICENSE).
