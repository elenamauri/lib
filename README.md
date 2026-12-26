# lib

App personale per ricordare i libri letti. Funziona sul telefono, senza server e senza account.

## 1. Pubblicala

1. Su GitHub crea un repository **pubblico**, per esempio `libreria`.
2. Carica tutti i file di questa cartella (Add file, Upload files).
3. In Settings, Pages scegli il ramo `main` e la cartella `/ (root)`.
4. Dopo qualche minuto l'app è su `https://TUO-NOME.github.io/libreria/`.

Il codice è pubblico, i tuoi libri no: non finiscono mai in questo repository.

## 2. Installala sul telefono

Apri l'indirizzo in Safari, poi Condividi, Aggiungi alla schermata Home. Da lì in avanti usala sempre dall'icona: su iPhone Safari e l'app installata tengono dati separati. Inserisci quindi le chiavi solo dopo averla installata.

## 3. Collega Google Books

1. Su console.cloud.google.com attiva la Books API e crea una chiave API.
2. Limita la chiave alla Books API e al sito `https://TUO-NOME.github.io/*`.
3. Nell'app: Impostazioni, Aggiungi la chiave Google.

Senza chiave la ricerca usa solo Open Library, senza trame.

## 4. Collega il backup

1. Crea un secondo repository, **privato**, per esempio `libreria-dati`. Può restare vuoto.
2. Su GitHub: Settings, Developer settings, Personal access tokens, Fine-grained tokens.
3. Scegli "Only select repositories" e solo `libreria-dati`. In Permissions imposta Contents su "Read and write".
4. Nell'app: Impostazioni, Collega GitHub.

Se la chiave ha una scadenza, l'app avvisa in libreria quando il backup non riesce.

## Come sono divisi i file

- `app.js`: schermate e azioni
- `fonti.js`: ricerca su Google Books e Open Library
- `dati.js`: salvataggio sul telefono e backup
- `cartolina.js`: immagine da condividere
- `sw.js`: uso offline. Quando modifichi i file, cambia il numero di versione in cima
