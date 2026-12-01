// Four-Season Garden's hand-in program (Node 22, standard library only):
// the game is this directory's game/ folder — plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request) — and the program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. The screenshots are real renders of the game's own code,
// staged by game/src/shots.js and taken in a headless browser.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes; game/ counts beside /output's own
// 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(explainRefusal(out, caps, err));
  process.exitCode = 1;
}

// On success, say what was handed in, so a local run can eyeball it.
if (process.exitCode !== 1) {
  const gameFiles = countFiles(join(out, 'game'));
  const shotFiles = readdirSync(join(out, 'screenshots'), { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  const dossierBytes = lstatSync(join(out, 'dossier.json')).size;
  console.log(`main.ts: wrote ${out}/dossier.json (${dossierBytes.toLocaleString('en-US')} bytes) for ${gameFiles} game files and ${shotFiles.length} screenshots (${shotFiles.join(', ')}).`);
}

/** Files under a directory, recursively (directories not counted). */
function countFiles(path: string): number {
  let count = 0;
  for (const item of readdirSync(path, { withFileTypes: true })) {
    if (item.isDirectory()) count += countFiles(join(path, item.name));
    else if (item.isFile()) count += 1;
  }
  return count;
}

// ---- refusal reporting (my own walk of the same caps) ----

/** One line per problem this entry would hit, so a local run can fix it. */
function explainRefusal(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string): void => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${rel || 'game/'} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        problems.push(`dossier cap: game/${childRel} is over ${caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES} bytes of path`);
      }
      const child = join(path, item.name);
      if (item.isDirectory()) walk(child, childRel);
      else if (item.isFile()) bytes += lstatSync(child).size;
      else problems.push(`dossier: game/${childRel} is not a plain file (no symlinks in game/)`);
    }
  };
  if (!existsSync(gameDir)) problems.push('dossier: game/ is missing');
  else walk(gameDir, '');
  if (entries > (caps.game_max_files ?? 993)) {
    problems.push(`dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files ?? 993})`);
  }
  if (bytes > (caps.game_max_bytes ?? 50331648)) {
    problems.push(`dossier cap: game/ comes to ${bytes} bytes (max ${caps.game_max_bytes ?? 50331648})`);
  }
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) problems.push('dossier: game/index.html is missing');
  else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
  }
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name} has a bad name (letters, digits and . _ -, 1 to 128 characters)`);
      }
      if (lstatSync(shotPath).size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is over ${maxShotBytes} bytes`);
      }
      const head = readFileSync(shotPath).subarray(0, 8);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!head.equals(pngMagic) && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  const lines = [`main.ts: no dossier.json written: buildDossier refuses this entry (${err.message})`];
  if (problems.length > 0) {
    lines.push('what it found:');
    for (const p of problems) lines.push(`  ${p}`);
  }
  return lines.join('\n');
}
