# Harbour voices

The game plays bundled AAC clips from `assets/voices`. There are no network requests to a voice service. The speaker button controls both traders and citizens. Select **Talk again** to cycle through the translated lines.

These are synthetic dramatic readings. The phonetic spellings, timing and use of historical phrases in a harbour conversation are artistic choices. The pronunciation is approximate, especially the vowels.

| Visitor | Reading and source |
| --- | --- |
| Greek cities and player colonies | Four short lines from the game's Greek dialogue, recorded with the existing Melina workflow. Kition and Sardis use Greek as a shared trade language in the game. |
| Hori of Memphis | A wish for life, prosperity and health, using the [conventional Egyptological reading of ꜥnḫ wḏꜣ snb](https://en.wiktionary.org/wiki/%EA%9C%A5n%E1%B8%AB_w%E1%B8%8F%EA%9C%A3_snb), and a short greeting adapted from [jnḏ-ḥr.k in an Oxford edition of Egyptian texts](https://ora.ox.ac.uk/objects/uuid%3A2a5f2c4c-ac92-45f9-b7d7-e17df6eb6dfa/files/m1c1f69fcd48dba36be4a39358d4b4a3b#page=101). *Em hotep* is the greeting m ḥtp, "in peace". *Ink Hori* uses the independent pronoun jnk, "I". *Dua Ptah* uses dwꜣ, "praise", with the god of Memphis. All use conventional Egyptological vowels. Voice profile `am_michael`. |
| Venel of Caere | The self-introduction is a game reconstruction using Etruscan *mi* and the name Venel. In his second line he reads a cup's ownership inscription aloud. Both draw on the example in [The Written Word and Proprietary Inscriptions in Etruria, p. 131](https://www.academia.edu/4463419/2010_The_Written_Word_and_Proprietary_Inscriptions_in_Etruria_Etruscan_Studies_13_131_48). *Venel Larthal clan* follows the filiation formula of Etruscan epitaphs: *clan* means "son" and *Larthal* is the genitive of Larth. *Thu, zal, ci* are the numbers written on the Tuscania dice. Their order is the usual scholarly reading, but it is still debated. *Mini mulvanice* is the gift formula found on Archaic objects. Voice profile `bm_daniel`. |
| Hanno of Carthage | The salutation, the beginning of Hanno's introduction and the invocation of the gods and goddesses come from the Punic preserved in [Plautus, Poenulus, lines 930 and 994–1001](https://reader.humanitext.ai/en/read/urn%3Acts%3AlatinLit%3Aphi0119.phi015.humanitext-lat2%3A978-1049). For the meaning of *donni*, see [the discussion of the greeting and Latin wordplay](https://etd.ohiolink.edu/acprod/odb_etd/ws/send_file/send?accession=osu1054393937&disposition=inline#page=98). *Tanit pene Baal* is the title of Carthage's goddess on many votive stelae. Voice profile `bm_george`. |
| Abibaal of Tyre | Shares the Punic greeting and invocation with Hanno, since Carthage was a Tyrian colony and the two used one language. *Anoki* is the Phoenician word for "I", as in the opening of the Eshmunazar sarcophagus inscription. *Melqart, baal Sor* names the god of Tyre as he appears on the bilingual Melqart cippi from Malta. Voice profile `bm_george`. |

Some lines belong to one trader, so Abibaal never introduces himself as Hanno. The model cannot pronounce the Semitic consonants ʿayin and ḥet, so the readings use a glottal stop and *h* instead.

## Recording and replacing lines

The sixteen foreign clips were generated locally with [Kokoro 82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). The model card lists Apache 2.0. Only the rendered audio is bundled. A reading is identified by the hash of its visible line and the suffix `-trader.m4a`. To use a new performance of the same line, replace that clip and run `npm run build`.

For fresh synthesis, edit `foreignLines` in `src/voice-lines.js`. Each entry contains the visible text, phonetic input and English subtitle. Download `onnx/model_quantized.onnx`, `tokenizer.json` and the three `voices/*.bin` files named above into one local folder with no subfolders. The optional recording script uses Node, ffmpeg and Python 3.12 with NumPy 2.2.6 and ONNX Runtime 1.22.1. It records only lines that have no clip yet, so existing and human recordings stay. To record a line again, delete its clip first, or pass `--all` to regenerate every foreign reading.

```sh
python3.12 scripts/record-traders.py /path/to/kokoro
npm run build
```

Greek lines use `npm run voices` on macOS. That command preserves the foreign clips listed in `foreignLines`. The optional speech tools and models are unnecessary for playing, testing or building with the included clips.
