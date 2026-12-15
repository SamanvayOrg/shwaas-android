#!/usr/bin/env node

/**
 * Runs tsc and compares the number of errors in each file with
 * typecheck-baseline.json, which records the errors that existed when this check
 * was added. A file may not gain errors, and files not listed must have none.
 *
 * After fixing errors, run "npm run typecheck -- --update" to lower the baseline.
 * The update never raises a count.
 */
const {spawnSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const baselinePath = path.join(root, 'typecheck-baseline.json');
const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));

const tsc = spawnSync(
  process.execPath,
  [require.resolve('typescript/bin/tsc'), '--noEmit', '--pretty', 'false'],
  {cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024},
);
const output = `${tsc.stdout || ''}${tsc.stderr || ''}`;

const errorsByFile = {};
for (const line of output.split('\n')) {
  const match = line.match(/^(.+?)\(\d+,\d+\): error TS\d+:/);
  if (match) (errorsByFile[match[1]] ||= []).push(line);
}

// tsc failed without reporting errors in files: bad config, crash, not installed.
if (tsc.error || (tsc.status !== 0 && Object.keys(errorsByFile).length === 0)) {
  console.error(tsc.error || output);
  process.exit(1);
}

const count = file => (errorsByFile[file] || []).length;
const worse = Object.keys(errorsByFile)
  .filter(file => count(file) > (baseline[file] || 0))
  .sort();
const better = Object.keys(baseline).filter(file => count(file) < baseline[file]);

for (const file of worse) {
  console.error(`\n${file}: ${count(file)} type errors, ${baseline[file] || 0} allowed`);
  errorsByFile[file].forEach(line => console.error(`  ${line}`));
}

if (process.argv.includes('--update')) {
  const updated = {};
  for (const file of Object.keys(baseline).sort()) {
    const allowed = Math.min(baseline[file], count(file));
    if (allowed > 0) updated[file] = allowed;
  }
  fs.writeFileSync(baselinePath, `${JSON.stringify(updated, null, 2)}\n`);
  console.log(`Lowered the baseline for ${better.length} file(s).`);
} else if (better.length > 0) {
  console.error(
    `\nThese files have fewer type errors than the baseline: ${better.join(', ')}` +
      '\nRun "npm run typecheck -- --update" and commit typecheck-baseline.json.',
  );
}

if (worse.length > 0 || (better.length > 0 && !process.argv.includes('--update'))) {
  process.exit(1);
}
console.log('Typecheck passed.');
