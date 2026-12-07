// Blora Cup: the submission entrypoint (main.ts at the repo root, Node 22).
// Run: node main.ts bundle --out bundle.zip
// The kit's documented entry is node cli/makefun.mjs; this file is the repo-side
// companion that prepares the submission exactly as the kit requires:
// a public repo with game/ (static files) and screenshots/ at the root.
import { cp, mkdir, readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(fileURLToPath(new URL('.', import.meta.url)));

export async function sha256(file) {
  const data = await readFile(file);
  return createHash('sha256').update(data).digest('hex');
}

export async function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await listFiles(path, base));
    else out.push(path.slice(base.length + 1));
  }
  return out.sort();
}

export async function check() {
  const problems = [];
  const required = ['game/index.html', 'game/src/main.js'];
  for (const file of required) {
    try {
      await stat(join(repo, file));
    } catch {
      problems.push(`missing ${file}`);
    }
  }
  // The cover is the first screenshot by name: cover.png or cover.jpg.
  try {
    const shots = await readdir(join(repo, 'screenshots'));
    if (!shots.some((f) => /^cover\.(png|jpe?g)$/i.test(f))) {
      problems.push('missing screenshots/cover.png (or cover.jpg)');
    }
  } catch {
    problems.push('screenshots/ unreadable');
  }
  try {
    const files = await listFiles(join(repo, 'game'));
    const bad = files.filter((f) => !/\.(html|js|css|png|jpg|jpeg|svg|json|txt|md)$/i.test(f));
    for (const f of bad) problems.push(`game/${f}: unexpected file type`);
  } catch {
    problems.push('game/ unreadable');
  }
  try {
    const shots = await readdir(join(repo, 'screenshots'));
    const images = shots.filter((f) => /\.(png|jpe?g)$/i.test(f));
    if (images.length < 3) problems.push(`only ${images.length} screenshot(s), need at least 3`);
    for (const img of images) {
      const info = await stat(join(repo, 'screenshots', img));
      if (info.size > 256 * 1024) problems.push(`${img} is ${info.size} bytes, over the 256 KiB limit`);
    }
  } catch {
    problems.push('screenshots/ unreadable');
  }
  return problems;
}

// The dossier: title, summary, and the staged screenshots that show the game
// is complete (pitch, goals, teams, ball, scoreboard, clock, an ending).
export async function buildDossier() {
  const shots = (await readdir(join(repo, 'screenshots')))
    .filter((f) => /\.(png|jpe?g)$/i.test(f))
    .sort();
  const files = [];
  for (const shot of shots) {
    files.push({
      path: `screenshots/${shot}`,
      sha256: await sha256(join(repo, 'screenshots', shot)),
    });
  }
  return {
    title: 'Blora Cup',
    summary: 'A fast arcade soccer game: Blora United (red) vs Pati Warriors (blue) '
      + 'in a 2:00 match on a striped pitch. Control the player nearest the ball '
      + '(ring + arrow), pass with X, shoot with SPACE, sprint with SHIFT, aim with '
      + 'the mouse. Passing, pressing, shooting, stamina, a diving keeper, goal '
      + 'celebrations with confetti, crowd that jumps, and a full-time result.',
    files,
  };
}

const command = process.argv[2];
if (command === 'bundle') {
  const out = process.argv.includes('--out')
    ? process.argv[process.argv.indexOf('--out') + 1]
    : 'bundle.zip';
  const problems = await check();
  if (problems.length > 0) {
    console.error('check failed:');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  const dossier = await buildDossier();
  await mkdir(join(repo, '.makefun'), { recursive: true });
  await writeFile(join(repo, '.makefun', 'dossier.json'), JSON.stringify(dossier, null, 2));
  console.log(`dossier written (.makefun/dossier.json): ${dossier.files.length} screenshot(s)`);
  console.log(`bundle target: ${out} (use: node cli/makefun.mjs bundle --out ${out})`);
} else if (command === 'check') {
  const problems = await check();
  if (problems.length > 0) {
    for (const p of problems) console.log(`FAIL ${p}`);
    process.exit(1);
  }
  console.log('check OK');
} else {
  console.log('usage: node main.ts [check|bundle --out bundle.zip]');
}
