"""I caratteri del sito, stretti alla gamma che le pagine usano (23/12/2026).

Google serve Fraunces da 100 a 900 e DM Sans da 100 a 1000, con la dimensione ottica fino a 40 punti, anche a chi chiede solo i pesi da 300 a 700. Qui si tagliano le parti che nessuna pagina può raggiungere: il disegno, la crenatura e le legature restano gli stessi. DM Sans perde quattro decimi del peso perché 300 e 24 punti sono proprio due nodi del suo disegno, e oltre quei punti c'erano forme intere da togliere; Fraunces ha due soli estremi e guadagna poco.

MISURATO su 34 pagine a cinque larghezze: Fraunces si usa fra 300 e 600 e fino a 128 px, DM Sans fra 300 e 700 e fino a 22 px. Sopra i 24 px DM Sans usa la forma da 24.

I nomi dei glifi (tabella post) restano, anche se pesano 0,7 KB: senza, sugli schermi a densità 1 il browser allinea le lettere alla griglia in un altro modo e a 16 px il testo stampa il 4,7% di inchiostro in più. MISURATO.

Gli originali di Google stanno in strumenti/caratteri/ e non vengono serviti. I file vanno in fonts/ con la gamma nel nome, perché la cache dura un anno: se cambia la gamma cambia il nome, qui, in styles.css e nelle cinque pagine che ne tengono una copia (bussola, iscritto, conferma-iscrizione, disiscrivi, disiscritto).

Uso: python3 -m venv /tmp/v && /tmp/v/bin/pip install fonttools brotli && /tmp/v/bin/python strumenti/caratteri-leggeri.py
"""
import glob
import os

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

QUI = os.path.dirname(os.path.abspath(__file__))
GAMMA = {
    'dm-sans': {'wght': (300, 400, 700), 'opsz': (9, 9, 24)},
    'fraunces': {'wght': (300, 300, 700)},
}

for origine in sorted(glob.glob(os.path.join(QUI, 'caratteri', '*.woff2'))):
    nome = os.path.basename(origine)
    limiti = next(v for k, v in GAMMA.items() if nome.startswith(k))
    font = instancer.instantiateVariableFont(TTFont(origine, recalcTimestamp=False), limiti, overlap=instancer.OverlapMode.KEEP_AND_DONT_SET_FLAGS)
    font.flavor = 'woff2'
    uscita = os.path.join(QUI, '..', 'fonts', nome.replace('.woff2', '-300-700.woff2'))
    font.save(uscita)
    print(f'{os.path.basename(uscita):50}{os.path.getsize(origine) / 1024:6.1f} -> {os.path.getsize(uscita) / 1024:5.1f} KB')
