#!/usr/bin/env node
// Runs the unit suite repeatedly to catch intermittent failures.
// Each run uses a random test order (--sequence.shuffle) with a recorded seed; failures
// are appended to test-logs/unit-failures.jsonl by the failure-log reporter.
// Usage: node testing/repeat-unit.mjs [runs=20] [--parallel=1]
import { spawnSync } from 'node:child_process';
const runs = Number(process.argv[2] ?? 20);
let failed = 0;
for (let i = 1; i <= runs; i++) {
  const seed = Math.floor(Math.random() * 1e9);
  const r = spawnSync('npx', ['vitest', 'run', '--sequence.shuffle', `--sequence.seed=${seed}`], { encoding: 'utf8' });
  const summary = (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').match(/Tests\s+.*$/m)?.[0] ?? 'no summary';
  if (r.status !== 0) failed++;
  console.log(`run ${i}/${runs} seed ${seed}: ${summary}${r.status !== 0 ? '  <-- FAILED (see test-logs/unit-failures.jsonl)' : ''}`);
}
console.log(`\n${failed} of ${runs} runs failed.`);
process.exit(failed ? 1 : 0);
