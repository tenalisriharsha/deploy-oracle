import type { AnalysisResult } from '../analyze.js';

const LEVEL_LABEL: Record<string, string> = {
  low: 'LOW',
  medium: 'MEDIUM',
  high: 'HIGH',
  critical: 'CRITICAL',
};

/**
 * Renders an analysis result as a plain-text report for the terminal.
 */
export function formatReport(result: AnalysisResult): string {
  const { diff, assessment, rollout } = result;
  const lines: string[] = [];

  lines.push(`Deploy Oracle risk report (${diff.base} -> ${diff.head})`);
  lines.push(`Risk score: ${assessment.score}/100 (${LEVEL_LABEL[assessment.level]})`);
  const floorNote = describeFloor(assessment);
  if (floorNote) {
    lines.push(`Floor: ${floorNote}`);
  }
  lines.push('');
  lines.push('Factors:');

  for (const factor of assessment.factors) {
    lines.push(`  - ${factor.label}: ${factor.score}/100 — ${factor.detail}`);
  }

  if (diff.files.length === 0) {
    lines.push('');
    lines.push('No file changes detected.');
  }

  lines.push('');
  lines.push('Rollout strategy:');
  lines.push(
    `  Canary: ${rollout.skipCanary ? 'skip canary, full rollout' : `${rollout.canaryPercentage}% first`}`,
  );
  lines.push('  Monitor:');
  for (const area of rollout.monitoringFocusAreas) {
    lines.push(`    - ${area}`);
  }
  lines.push(`  Rollback: ${rollout.rollbackPlan}`);

  return lines.join('\n');
}

/**
 * Renders an analysis result as GitHub-flavored Markdown, for posting as a
 * PR comment from the GitHub Action. Mirrors `formatReport`'s structure and
 * content, just formatted for rendering rather than a terminal.
 */
export function formatMarkdownReport(result: AnalysisResult): string {
  const { diff, assessment, rollout } = result;
  const lines: string[] = [];

  lines.push('### Deploy Oracle risk report');
  lines.push('');
  lines.push(`**Risk score:** ${assessment.score}/100 (${LEVEL_LABEL[assessment.level]})`);
  const floorNote = describeFloor(assessment);
  if (floorNote) {
    lines.push(`**Floor:** ${floorNote}`);
  }
  lines.push('');
  lines.push(`_Diffing \`${diff.base}\` → \`${diff.head}\`_`);
  lines.push('');

  if (diff.files.length === 0) {
    lines.push('No file changes detected.');
  } else {
    lines.push('| Factor | Score | Detail |');
    lines.push('| --- | --- | --- |');
    for (const factor of assessment.factors) {
      lines.push(`| ${factor.label} | ${factor.score}/100 | ${escapeTableCell(factor.detail)} |`);
    }
  }

  lines.push('');
  lines.push('**Rollout strategy**');
  lines.push('');
  lines.push(
    `- Canary: ${rollout.skipCanary ? 'skip canary, full rollout' : `${rollout.canaryPercentage}% first`}`,
  );
  if (rollout.monitoringFocusAreas.length > 0) {
    lines.push('- Monitor:');
    for (const area of rollout.monitoringFocusAreas) {
      lines.push(`  - ${area}`);
    }
  }
  lines.push(`- Rollback: ${rollout.rollbackPlan}`);

  return lines.join('\n');
}

/**
 * Explains a raised level, so a reader who sees HIGH next to a low weighted
 * average knows why instead of suspecting a bug.
 */
function describeFloor(assessment: AnalysisResult['assessment']): string | undefined {
  const applied = assessment.floorApplied;
  if (!applied) return undefined;
  const factor = assessment.factors.find((f) => f.id === applied.factorId);
  return `raised from ${LEVEL_LABEL[applied.rawLevel]} (weighted score ${applied.rawScore}) to ${LEVEL_LABEL[applied.level]} because ${factor?.label.toLowerCase() ?? applied.factorId} is on a critical path`;
}

function escapeTableCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}
