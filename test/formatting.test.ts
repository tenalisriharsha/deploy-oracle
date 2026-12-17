import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prettierBin = path.join(repoRoot, 'node_modules', '.bin', 'prettier');

describe('prettier formatting (issue #7)', () => {
  it('passes `prettier --check .` across the repo', () => {
    expect(() => {
      execFileSync(prettierBin, ['--check', '.'], { cwd: repoRoot, stdio: 'pipe' });
    }).not.toThrow();
  });

  it('runs a prettier check step in CI', () => {
    const ciWorkflow = readFileSync(path.join(repoRoot, '.github', 'workflows', 'ci.yml'), 'utf8');
    expect(ciWorkflow).toMatch(/prettier\s+--check/);
  });
});
