# Printer Card for PrusaLink

*Progetto della comunità non ufficiale. Funziona con PrusaLink; dati facoltativi su MMU e ugello da Prusa Connect (on-premise).*

[![HACS Default](https://img.shields.io/badge/HACS-Default-41BDF5.svg)](https://github.com/hacs/default)
[![GitHub release](https://img.shields.io/github/v/release/artech-lab/prusalink-printer-card)](https://github.com/artech-lab/prusalink-printer-card/releases)
[![Validate](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml/badge.svg)](https://github.com/artech-lab/prusalink-printer-card/actions/workflows/validate.yml)
[![Licenza: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)

[English](README.md) | **Italiano**

> Progetto della comunità non ufficiale. Non è affiliato, approvato, sponsorizzato né supportato da
> Prusa Research a.s.

Una card per le plance di Home Assistant dedicata alle stampanti 3D collegate con
l'[integrazione PrusaLink](https://www.home-assistant.io/integrations/prusalink/) di Home Assistant: camera
live e anteprima del lavoro, progresso, slot dei materiali, grafici delle temperature, ugello, dettagli e
comandi di stampa in un'unica card. Aggiungila e trova la stampante da sola: niente helper, niente YAML,
niente riavvii.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/full.png" alt="La card con dati dimostrativi durante la stampa: camera live, anteprima del lavoro, materiali, temperature, ugello, dettagli e pulsanti, tema scuro" width="430">

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/preview.png" alt="La card con dati dimostrativi in tre stati: stampa con camera live, pausa con anteprima del lavoro in italiano e tema chiaro, inattiva" width="760">

<sub>Schermate realizzate con dati dimostrativi.</sub>

## Funzionalità

- **Nessuna configurazione**: la stampante e tutte le sue entità PrusaLink vengono trovate da sole, in
  qualsiasi lingua e anche se hai rinominato gli entity id. Con più stampanti ne scegli una nell'editor.
- **Immagini**: una camera live facoltativa in alto e, durante un lavoro, l'anteprima fornita da PrusaLink,
  mostrata con le proporzioni della miniatura.
- **Progresso a colpo d'occhio**: stato, percentuale, barra di avanzamento, nome del file, ora di avvio,
  **tempo rimanente** e **fine stimata**, aggiornati ogni pochi secondi.
- **Sezioni**, in quest'ordine, ognuna con la sua intestazione:
  - **Materiali** (facoltativa): un blocco per ogni slot di un'unità multimateriale / cambio filamento;
  - **Temperature**: grafici di ugello e piano con valore attuale e target dallo storico del recorder;
  - **Ugello** (facoltativa): diametro, punta indurita, alto flusso;
  - **Dettagli**: tempo rimanente, fine stimata, materiale, velocità di stampa, ventole (che girano in base
    ai giri), diametro dell'ugello e un sensore di energia facoltativo.
- **Comandi**: Pausa, Riprendi, Continua (dopo una richiesta di attenzione) e Annulla, con un tocco di
  conferma prima di annullare.
- **Italiano, inglese e tedesco**, secondo lingua, formato dei numeri e dell'ora del tuo profilo di Home Assistant.
- **Aspetto nativo**: colori del tema, modalità chiara e scura, layout a sezioni, utilizzabile da tastiera,
  editor visuale per ogni opzione.

## Requisiti

- Home Assistant 2024.8 o successivo.
- **Obbligatorio**: una stampante aggiunta con l'integrazione **PrusaLink** di Home Assistant. Dovrebbe
  funzionare con qualsiasi stampante supportata da quell'integrazione; la card è stata provata su una sola
  stampante.
- **Facoltativo**: l'integrazione personalizzata [Prusa Connect (on-premise)](#prusa-connect-on-premise),
  per le sezioni Materiali e Ugello (PrusaLink non fornisce questi dati). Senza di essa la card funziona,
  senza quelle due sezioni.

## Installazione

### HACS (consigliata)

[![Apri la tua istanza di Home Assistant e questo repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=artech-lab&repository=prusalink-printer-card&category=plugin)

1. Premi il pulsante qui sopra, oppure apri HACS e cerca **Printer Card for PrusaLink** (non serve
   aggiungere un repository personalizzato: la card è nello store predefinito di HACS).
2. Scaricala.
3. Ricarica il browser (o riavvia l'app).

Da Home Assistant 2026.11 HACS è integrato come **Marketplace**: i passaggi sono gli stessi.
HACS registra da solo la risorsa della plancia. Se le plance sono in modalità YAML, aggiungi
`/hacsfiles/prusalink-printer-card/prusalink-printer-card.js` come risorsa di tipo `module`.

### Manuale

1. Scarica `prusalink-printer-card.js` dall'[ultima release](https://github.com/artech-lab/prusalink-printer-card/releases/latest).
2. Copialo in `/config/www/prusalink-printer-card.js`.
3. Impostazioni > Plance > ⋮ > **Risorse** > Aggiungi risorsa: URL `/local/prusalink-printer-card.js`, tipo **Modulo JavaScript**.
4. Ricarica il browser.

Il tipo della card resta `custom:prusalink-printer-card` e il file `prusalink-printer-card.js`: le plance
esistenti continuano a funzionare.

## Utilizzo

Modifica una plancia, aggiungi una card e scegli **Printer Card for PrusaLink**, oppure incolla:

```yaml
type: custom:prusalink-printer-card
```

Non serve altro. PrusaLink non ha una camera live: se hai una camera puntata sulla stampante (ESPHome, una
camera generica...), sceglila come **Camera live** nell'editor. Senza camera la card mostra l'anteprima del
lavoro durante la stampa.

Sotto l'intestazione la card mostra le sezioni in quest'ordine: **Materiali**, **Temperature**, **Ugello**,
**Dettagli**, poi i pulsanti del lavoro. Una sezione senza dati viene nascosta e una linea sottile separa due
sezioni visibili. La percentuale compare nell'intestazione e nella barra, mai sopra l'immagine.

Tocca l'immagine, l'intestazione, un grafico o un riquadro per aprire il dettaglio di quell'entità.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/paused-light-it.png" alt="Lavoro in pausa con l'anteprima, tema chiaro, italiano, dati dimostrativi" width="380">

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
| `show_charts` | `true` | Mostra la sezione Temperature |
| `show_details` | `true` | Mostra la sezione Dettagli |
| `show_actions` | `true` | Mostra i pulsanti del lavoro |
| `show_materials` | `true` | Mostra la sezione Materiali (solo se c'è almeno uno slot configurato) |
| `materials_open` | `true` | Sezione Materiali aperta all'apertura della card; con `false` si vede solo l'intestazione con il materiale in uso |
| `feeder_entity` | – | Sensore dell'operazione del caricatore (carico/scarico del filamento), vedi [Materiali / slot MMU](#materiali--slot-mmu) |
| `materials` | – | Elenco degli slot, vedi [Materiali / slot MMU](#materiali--slot-mmu) |
| `show_nozzle` | `true` | Mostra la sezione Ugello (solo se almeno una delle sue entità è impostata) |
| `nozzle_open` | `true` | Sezione Ugello aperta all'apertura della card; con `false` si vede solo l'intestazione con il diametro |
| `nozzle_diameter_entity` | sensore PrusaLink | Diametro dell'ugello; se impostato compare anche nella sezione [Ugello](#ugello) |
| `nozzle_hardened_entity` | – | Sensore binario dell'ugello indurito, vedi [Ugello](#ugello) |
| `nozzle_high_flow_entity` | – | Sensore binario dell'ugello high-flow, vedi [Ugello](#ugello) |

Avanzate: ogni entità PrusaLink può essere sostituita con `<nome>_entity`, dove `<nome>` è uno tra `status`,
`progress`, `file`, `material`, `speed`, `start`, `finish`, `nozzle`, `nozzle_target`, `bed`,
`bed_target`, `fan_print`, `fan_hotend`, `nozzle_diameter`, `preview`, `pause`, `resume`, `continue`,
`cancel`. Di solito non serve. Nell'editor il diametro dell'ugello si trova nel pannello **Ugello**. Un
esempio completo è in [`examples/full.yaml`](examples/full.yaml).

## Materiali / slot MMU

Con un'unità multimateriale / cambio filamento, la card può mostrare una sezione con un blocco per ogni
slot: il nome dello slot, l'icona della bobina colorata in base allo stato, il materiale e lo stato scritto
sotto.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/materials.png" alt="Sezione materiali con cinque slot, slot 2 in uso, tema scuro, dati dimostrativi" width="380">
<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/materials-light.png" alt="Sezione materiali con lo slot 2 in carico e lo slot 5 non disponibile, tema chiaro, italiano, dati dimostrativi" width="380">

> **Le entità degli slot si scelgono a mano.** PrusaLink non fornisce gli slot, quindi la card non può
> trovarli da sola: sceglili nell'editor alla voce **Materiali (slot MMU)**. Oggi di solito arrivano
> dall'integrazione personalizzata [Prusa Connect (on-premise)](#prusa-connect-on-premise), dove ogni slot
> ha un'entità `sensor.<stampante>_slot_<n>_material` e una `binary_sensor.<stampante>_slot_<n>_active`.
> Quando scegli un sensore del materiale con un nome di questo tipo, l'editor propone il sensore "active"
> corrispondente, se esiste.

| Opzione dello slot | Obbligatoria | Descrizione |
| --- | --- | --- |
| `material_entity` | sì | Sensore con il materiale dello slot (`PLA`, `PETG`...). Gli slot senza vengono ignorati |
| `active_entity` | no | Sensore binario che vale `on` mentre lo slot è in uso |
| `name` | no | Nome mostrato come "Slot <nome>"; predefinito: la posizione nell'elenco (1, 2, 3...) |

```yaml
type: custom:prusalink-printer-card
show_materials: true
feeder_entity: sensor.printer_feeder_operation   # facoltativo
materials:
  - material_entity: sensor.printer_slot_1_material
    active_entity: binary_sensor.printer_slot_1_active
  - material_entity: sensor.printer_slot_2_material
    active_entity: binary_sensor.printer_slot_2_active
    name: "2"
```

Lo stato di uno slot, dalla priorità più alta:

| Stato | Quando | Colore |
| --- | --- | --- |
| Errore | lo slot è in uso e la stampante è in `error` o `attention` | colore di errore del tema |
| Carico-scarico | lo slot è in uso e `feeder_entity` ha un valore | colore di avviso del tema |
| In uso | `active_entity` vale `on` | colore di successo del tema |
| Pronto | lo slot ha un materiale | colore informativo del tema |
| Vuoto | il materiale è vuoto o `unknown` (cerchio tratteggiato attorno all'icona) | colore disattivato del tema |
| Non disponibile | l'entità del materiale non è disponibile o non esiste (attenuato) | colore disattivato del tema |

L'intestazione conta gli slot con un materiale (Pronto, In uso, Carico-scarico, Errore). In una riga stanno
fino a cinque slot, gli altri vanno a capo; sotto i 360 px di larghezza la riga ne mostra tre. Tocca uno slot
per aprire l'entità del suo materiale. Mentre la sezione Materiali è visibile, il riquadro **Materiale** di
PrusaLink non compare nei Dettagli; senza la sezione il riquadro resta.

Tocca l'intestazione per chiudere o aprire la sezione: da chiusa mostra solo il materiale in uso, oppure
"Nessuno in uso". Con `materials_open: false` la sezione parte chiusa; il tocco vale finché la card resta
caricata.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/collapsed.png" alt="Sezioni Materiali e Ugello chiuse: le intestazioni mostrano PLA e 0.4 mm, tema scuro, dati dimostrativi" width="380">

## Ugello

Un unico riquadro risponde a tre domande: quanto è grande il foro, di cosa è fatta la punta e che flusso
supporta. Ha una colonna per ogni entità impostata, in quest'ordine: **Diametro** (valore e una scala di
0,25 / 0,4 / 0,6 / 0,8 mm con evidenziata la misura più vicina), **Punta** (Indurito, "CF / GF ok", oppure
Standard, "No abrasivi") e **Flusso** (High-flow o Standard). È compatto come i riquadri dei dettagli.

<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/nozzle.png" alt="Sezione ugello: 0.4 mm, indurito, flusso standard, tema scuro, dati dimostrativi" width="380">
<img src="https://raw.githubusercontent.com/artech-lab/prusalink-printer-card/main/images/nozzle-light.png" alt="Sezione ugello: 0,4 mm, indurito, flusso standard, tema chiaro, italiano, dati dimostrativi" width="380">

> **Le entità si scelgono a mano**, nell'editor alla voce **Ugello**: la sezione non le cerca mai da sola.
> PrusaLink fornisce solo il diametro; i sensori di ugello indurito e high-flow di solito arrivano
> dall'integrazione personalizzata [Prusa Connect (on-premise)](#prusa-connect-on-premise), dove un
> utensile ha `sensor.<stampante>_tool_1_nozzle_diameter`, `binary_sensor.<stampante>_tool_1_hardened_nozzle`
> e `binary_sensor.<stampante>_tool_1_high_flow_nozzle`: quando ne scegli una, l'editor propone le altre due
> se esistono.

```yaml
type: custom:prusalink-printer-card
show_nozzle: true
nozzle_diameter_entity: sensor.printer_tool_1_nozzle_diameter
nozzle_hardened_entity: binary_sensor.printer_tool_1_hardened_nozzle
nozzle_high_flow_entity: binary_sensor.printer_tool_1_high_flow_nozzle
```

- Il diametro segue il formato dei numeri del profilo (`0,4 mm` in italiano) e l'unità dell'entità.
- `on` e `off` diventano Indurito / Standard e High-flow / Standard. Un sensore `unknown` o `unavailable`
  mostra "—", attenuato: non viene mai mostrato come "no".
- Quando la sezione mostra il diametro, il riquadro **Ugello Ø** dei dettagli viene nascosto per non
  ripeterlo.
- Sotto i 340 px di larghezza le colonne si impilano. Tocca una colonna per aprire la sua entità.
- Tocca l'intestazione per chiudere o aprire la sezione: da chiusa mostra solo il diametro. Con
  `nozzle_open: false` la sezione parte chiusa.

## Prusa Connect (on-premise)

Le sezioni Materiali e Ugello hanno bisogno di dati che PrusaLink non fornisce: gli slot dell'MMU e le
proprietà dell'ugello. Oggi questi dati arrivano in Home Assistant con
[Prusa Connect (on-premise)](https://github.com/prusa3d/prusa-connect-homeassistant), che è:

- un'**integrazione personalizzata separata**, da installare a parte; non fa parte di questo progetto e non
  è inclusa;
- **diversa dal servizio cloud Prusa Connect**: questa card non si collega mai a un cloud, legge solo
  entità che esistono già nel tuo Home Assistant.

I due progetti sono indipendenti. I nomi delle entità mostrati in questo README sono esempi e possono
cambiare con le nuove versioni di quell'integrazione: scegli le entità nell'editor invece di copiarne i
nomi. Vanno bene anche entità di qualsiasi altra integrazione con gli stessi dati.

## Come viene trovata la stampante

La card legge il registro delle entità di Home Assistant, tiene le entità create dall'integrazione PrusaLink
per il dispositivo scelto e le riconosce dalla chiave di traduzione (ad esempio `nozzle_temperature`), che
è la stessa in ogni lingua e non cambia se rinomini un'entità. Le entità disattivate vengono ignorate e i
relativi riquadri nascosti. Le entità di Materiali e Ugello non vengono mai cercate: sono solo quelle che
scegli.

## Lingue

La card segue la lingua del profilo utente di Home Assistant: sono inclusi italiano, inglese e
tedesco, le altre lingue usano l'inglese. Per aggiungerne una copia il blocco `en` di `PPC_I18N` in
[`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js), traduci le stringhe (scrivi lettere accentate e
simboli così come sono, senza escape: il file è UTF-8) e apri una pull request: i test unitari controllano
che ci siano tutte le chiavi e i segnaposto.

## Risoluzione dei problemi

- **"Custom element doesn't exist: prusalink-printer-card"**: la risorsa manca o è in cache. Controlla
  Impostazioni > Plance > Risorse, poi ricarica la pagina svuotando la cache.
- **"Nessuna stampante PrusaLink trovata"**: aggiungi la stampante con l'integrazione PrusaLink, oppure
  sceglila nell'editor. La ricerca automatica funziona solo con l'integrazione PrusaLink. Le entità di altre
  integrazioni (ad esempio Prusa Connect on-premise) si possono scegliere a mano nelle sezioni Materiali e
  Ugello.
- **Viene mostrata la stampante sbagliata**: con più stampanti scegli quella giusta nel campo **Stampante**.
- **Pausa o Annulla sono grigi**: l'entità del pulsante non è disponibile, di solito perché la stampante è
  offline o lo stato del lavoro è cambiato; tornano attivi da soli.
- **La sezione dell'ugello non compare**: appare solo se almeno una tra `nozzle_diameter_entity`,
  `nozzle_hardened_entity` e `nozzle_high_flow_entity` è impostata e `show_nozzle` non è `false`. Il diametro
  trovato da solo sulla stampante PrusaLink non basta: sceglilo nel pannello **Ugello**.
- **La sezione dei materiali non compare**: appare solo se almeno uno slot ha una `material_entity` e
  `show_materials` non è `false`.
- **Nessuna immagine**: PrusaLink fornisce l'anteprima solo durante un lavoro; aggiungi una **Camera live**
  per avere sempre un'immagine.
- Se in passato hai installato la card a mano, elimina quella copia da Impostazioni > Plance > Risorse in
  modo che resti solo la risorsa di HACS. Con due copie la console del browser mostra un avviso che inizia
  con `PRUSALINK-PRINTER-CARD`.

## Assistenza

Assistenza: apri una [issue](https://github.com/artech-lab/prusalink-printer-card/issues) in questo
repository. Per favore non contattare l'assistenza Prusa per questa card.

## Sviluppo

La card è un unico file senza dipendenze,
[`dist/prusalink-printer-card.js`](dist/prusalink-printer-card.js), senza passaggi di build.

```bash
npm test             # test unitari di ricerca entità, sezioni, formattazione, grafici, traduzioni e controllo dei dati personali (Node 20+)
npm install && npx playwright install chromium   # una volta, per il comando seguente
npm run test:e2e     # test nel browser con un Home Assistant simulato
```

## Avvertenze

Prusa, Original Prusa, PrusaLink, Prusa Connect, CORE One e MMU3 sono marchi di Prusa Research a.s. Qui
sono usati solo per descrivere la compatibilità. Questo progetto non è affiliato, approvato, sponsorizzato né
supportato da Prusa Research. L'annullamento di una stampa non si può revocare: la card chiede sempre una
conferma.

## Licenza

Copyright © 2026 The prusalink-printer-card contributors. Rilasciata sotto la
[GNU General Public License v3.0 o successiva](LICENSE).
