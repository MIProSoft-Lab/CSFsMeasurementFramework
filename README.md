# CSFsMeasuringFramework (v2)

**Un marc per mesurar els factors crítics d'èxit en projectes de software** — Eina web interactiva per explorar la **versió 2 validada** del marc de mesura de factors crítics d'èxit en projectes de software:

- **13 Factors Crítics d'Èxit (CSFs)** agrupats en 4 dimensions (*Persones i equip*, *Gestió de projectes*, *Enginyeria i qualitat*, *Organització*).
- **63 Necessitats d'Informació (*Information Needs*)** amb la seva especificació formal completa segons **ISO/IEC/IEEE 15939** (entitats rellevants, atributs, mesures base, mètode, escala, unitat, mesura derivada, funció de mesura, indicador, model i criteris de decisió).
- **Directori cercable d'indicadors i fonts de dades** (filtrable per mètode objectiu / Likert 1–4, factor i font de dades).
- **Constructor de pla de mesura a mida** amb agregació automàtica de fonts de dades requerides, compartició per URL i exportació en Markdown, JSON, CSV i PDF.
- **Zero dependències / sense pas de compilació**: HTML, CSS i ES Modules natius, 100% estàtic.

## Previsualització local

```bash
python3 -m http.server 8080
```

Obre `http://localhost:8080` al navegador.

## Publicació a GitHub Pages

1. Crea un repositori a GitHub i puja el contingut d'aquesta carpeta a la branca `main`.
2. A **Settings → Pages**:
   - **Opció A (GitHub Actions — recomanada)**: selecciona *Source: GitHub Actions* (el workflow `.github/workflows/pages.yml` ja està inclòs).
   - **Opció B (Directe des de branca)**: selecciona *Deploy from a branch → `main` → `/ (root)`* (el fitxer `.nojekyll` ja hi és).

## Com actualitzar les dades, la tipografia o la citació

- **Tipografia `UIB Sans`**: consulta [`fonts/README.md`](./fonts/README.md) per incloure els fitxers `.woff2` oficials de la UIB al repositori de GitHub Pages (en local es detecta automàticament si la tens instal·lada).
- Tots els factors, necessitats d'informació i taules de mesura es troben a [`data/framework-v2.json`](./data/framework-v2.json).
- Els textos de la interfície (CA / ES / EN) es troben a [`data/i18n.js`](./data/i18n.js).
- La citació BibTeX es pot personalitzar a [`js/views/about.js`](./js/views/about.js).
