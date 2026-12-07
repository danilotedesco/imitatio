import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import type { Reporter, TestCase, TestModule, Vitest } from 'vitest/node';

/**
 * Appends every unit-test failure to test-logs/unit-failures.jsonl (one JSON
 * object per failing run), so an intermittent failure leaves a record: test
 * name, file, error, stack, the shuffle seed and the machine state at the time.
 * Passing runs write nothing. test-logs/ is not committed.
 */
export default class FailureLogReporter implements Reporter {
  private ctx?: Vitest;
  private failures: unknown[] = [];

  onInit(ctx: Vitest) {
    this.ctx = ctx;
  }

  onTestCaseResult(tc: TestCase) {
    const r = tc.result();
    if (r.state !== 'failed') return;
    this.failures.push({
      test: tc.fullName,
      file: path.relative(process.cwd(), tc.module.moduleId),
      durationMs: tc.diagnostic()?.duration,
      errors: (r.errors ?? []).map((e) => ({ name: e.name, message: e.message, stack: e.stack, diff: e.diff })),
    });
  }

  onTestRunEnd(_modules: ReadonlyArray<TestModule>, unhandled: ReadonlyArray<unknown>) {
    if (!this.failures.length && !unhandled.length) return;
    let commit = 'unknown';
    try {
      commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + (execSync('git status --porcelain', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() ? ' (with uncommitted changes)' : '');
    } catch {
      /* not a git checkout */
    }
    const entry = {
      at: new Date().toISOString(),
      commit,
      argv: process.argv.slice(2).join(' '),
      seed: this.ctx?.config.sequence?.seed,
      shuffle: this.ctx?.config.sequence?.shuffle ?? false,
      env: { node: process.version, platform: `${os.platform()} ${os.release()} ${os.arch()}`, cpus: os.cpus().length, loadavg: os.loadavg().map((x) => +x.toFixed(2)), freeMemMB: Math.round(os.freemem() / 1048576), ci: !!process.env.CI },
      failures: this.failures,
      unhandled: unhandled.map((e) => (e instanceof Error ? { name: e.name, message: e.message, stack: e.stack } : String(e))),
    };
    mkdirSync('test-logs', { recursive: true });
    appendFileSync('test-logs/unit-failures.jsonl', JSON.stringify(entry) + '\n');
    console.error(`\nFailure details saved to test-logs/unit-failures.jsonl (${this.failures.length} failed tests).`);
    this.failures = [];
  }
}
