# Agents

Polis is a city-building game set in the Greek colonies of the 7th century BC. Players found Syracuse and then settle Ionia, Cyrenaica and Cimmeria. Two AI coding assistants, **Claude** (Claude Code) and **Codex**, build and maintain it. This file sets out the rules both follow. [README.md](README.md) describes the game for players and lists the test commands. [ART.md](ART.md) records how each piece of art was made.

## How the project fits together

| Path | What it holds |
| --- | --- |
| `src/` | The source. `main.js` is the entry point and owns the UI, input and saves. `game.js` holds the rules: buildings, resources, seasons, raids, festivals and wonders. `world.js` holds the map, regions and tiles, and `render.js` draws the city. Files ending in `-ui.js` build the panels and dialogs. `page.html` and `style.css` are the page shell. |
| `src/guide.js` | The in-game manual, opened from the title screen and the game menu. |
| `src/voice-lines.js` | The Ancient Greek lines citizens speak, with their translations. |
| `assets/` | Final art as WebP sprites, plus `favicon.png`. Voice clips are in `assets/voices/`. |
| `unused-art/` | Art that has been cut from the game. The build ignores it. |
| `previews/` | Screenshots of scenes for review. The game doesn't use them. |
| `tests/` | `sim/*.test.mjs` are Node simulation tests. `browser/*.mjs` drive the built game in headless Chrome. `helpers/` holds code both kinds import, such as `browser.mjs`, which opens Chrome. |
| `build.mjs` | Bundles the source, art, voices and fonts into a single `index.html`. |
| `infra/` | Terraform that hosts the game on S3 and CloudFront. `scripts/deploy.sh` (`npm run deploy`) builds, gzips and applies it. `dist/` holds the gzipped upload. Every push to `main` deploys the game through `.github/workflows/deploy.yml`, so only push work that builds and passes `npm test`. Pull requests into `main` run `.github/workflows/test.yml`, which builds the game and runs `npm test`. It doesn't run the browser checks, so run those locally. Wait for it to pass before merging. Terraform state is in S3, not in this folder. The distribution is on the Free flat-rate plan, so keep it within that plan's features (for example, no custom cache policies, and no custom error pages, which would send the game to WAF-blocked clients). |
| `index.html` | **Generated.** The playable game, about 51 MB (38 MB gzipped). |

## Project rules

* **Never edit `index.html` by hand.** Change the files in `src/` or `assets/`, then run `npm run build`. The build embeds every `.webp` in `assets/` and every `.m4a` in `assets/voices/`.
* **The game must work offline as a single file.** Opening `index.html` directly from disk must work with no server and no network. Don't add runtime requests to CDNs, web fonts or APIs. Add any new art, fonts or sounds to the bundle in `build.mjs`.
* **Keep dependencies few.** The only development dependencies are esbuild, Playwright Core and the two font packages. Don't add a runtime dependency without a good reason.
* **Saves must keep loading.** Players' games are stored in the browser under the `localStorage` key `polis.cities.1`. When you add a field to the game state, give it a default when a game loads, in the way the code already uses `??=`. Don't change the storage key or the save format. Old games load as **Classic**, and that must keep working.
* **Original work only.** All art, names and designs must be original. Don't copy another game's characters, art, interface or look. New art is made by Codex (see below). It should match the painterly isometric style described in ART.md, and its prompt goes in ART.md.
* **Stay historically grounded.** The setting begins in 650 BC. Use the drachma for money (not "gold"), Greek names and Greek gods. Region details should be plausible for the period.
* **Keep the guides current.** When a rule, control or number changes, update `src/guide.js` and README.md in the same change. Add a line to the README's **Development** section for any new test file.
* **Write plainly.** In-game text and documentation use British spelling, short sentences and the second person ("Select the Agora…").

## Before you finish a change

1. Run `npm ci` once if `node_modules/` is missing.
2. Run `npm run build`.
3. Run `npm test` for the simulation tests.
4. Run the browser checks that cover your change. For example, run `node tests/browser/trade.mjs` for trade or `node tests/browser/battle.mjs` for raids. The README's **Development** section lists them all. Run `npm run test:browser` for a general play-through, or `npm run test:browser:all` to run every browser check in turn. The browser tests use Chrome. Set `CHROME_PATH` if Chrome is installed in a nonstandard location.
5. For visual changes, run `npm start` and check the game at <http://127.0.0.1:4173>. It serves the current source on every reload. This server keeps its saves separately from the standalone file.

New features need tests. Put rules in a `tests/sim/*.test.mjs` file and screens or interactions in a `tests/browser/*.mjs` script. Put shared setup in `tests/helpers/`. Base new tests on the existing ones.

## Voice lines

Citizen voices are recorded with macOS's Greek voice and ffmpeg by running `npm run voices`. Existing clips are kept, so only new lines are recorded. After adding lines to `src/voice-lines.js`, record them and rebuild. Lines without a clip still show as text.

Egyptian, Etruscan and Punic trader lines are recorded with the Kokoro model kept in `~/Models/kokoro-82m`. That folder holds the model, its three voices and the Python libraries it needs. Run `PYTHONPATH=~/Models/kokoro-82m/libraries python3.12 scripts/record-traders.py ~/Models/kokoro-82m`. Like `npm run voices`, it records only lines that have no clip yet. See VOICES.md.

## Working alongside the other agent

* Claude and Codex may both work in this folder, sometimes at the same time. Neither can see the other's conversation or memory, so this file is the only place you share. Record any lasting decision about how the project works here.
* Both agents follow the same rules. Each is responsible for its own area:

| Agent | Responsible for |
| --- | --- |
| **Claude** (Claude Code) | Code, tests and game balance: the source in `src/`, the tests in `tests/`, the build, and the numbers that set costs, production, growth, raids and rewards. |
| **Codex** | Image generation: all new art in `assets/`, with its prompts recorded in ART.md. |

* **Claude doesn't generate images.** When a change of Claude's needs new art, Claude describes what's needed (subject, size, where it's used) in its report and leaves the image to Codex. Either agent may use art that's already in `assets/`.
* **Codex leaves code, tests and balance to Claude.** If new art needs a small code change to appear in the game, such as adding a sprite name, keep it as small as possible and say so in your report. Leave balance numbers alone, and leave anything bigger to Claude.
* This folder is a git repository with a private GitHub remote. Only committed work can be restored, and the other agent's work may be uncommitted. Read a file again before you change it, and don't overwrite or delete files you didn't create unless you've been asked to. Commit or push only when the user asks. `index.html`, `dist/` and the Terraform state are ignored. Never commit them.
* Don't delete art. Move it to `unused-art/` instead.
* Keep changes focused on the task. When you finish, say which files you changed and which tests you ran.

## New regions

[NEW-REGIONS.md](NEW-REGIONS.md) outlines the Propontis, Liguria and Iberia and holds Codex's prompt for their terrain paintings. A later region stays hidden in the game until `assets/<region>.webp` and `assets/landscape-<region>.webp` both exist. Until then it borrows earlier art.

## Patron artwork

[Patron integration notes for Claude](PATRONS.md) list the eight gods, sprite keys, festival banners and proposed building sizes. The artwork is bundled. The notes distinguish current rules from proposed gameplay.
