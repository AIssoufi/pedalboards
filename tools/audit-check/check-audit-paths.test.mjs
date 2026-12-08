import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const SCRIPT = fileURLToPath(new URL('./check-audit-paths.mjs', import.meta.url));

const runFile = promisify(execFile);

// The advisory that `pnpm audit --json` reported for minimist 1.2.5, as of December 2026
const MINIMIST = {
  id: 1097678,
  title: 'Prototype Pollution in minimist',
  module_name: 'minimist',
  severity: 'critical',
  url: 'https://github.com/advisories/GHSA-xvch-5gv4-984h',
};

// A report of the minimist advisory, found at each of the paths
const reportOf = (...paths) => JSON.stringify({
  advisories: { [MINIMIST.id]: { ...MINIMIST, findings: [{ version: '1.2.5', paths }] } },
  metadata: { vulnerabilities: { critical: 1 } },
});

/** Folder of the reports of the tests, removed after them. */
let folder;
/** Number of reports written, which names each one. */
let reportCount = 0;

/**
 * Writes a report in the folder of the tests, then runs the audit check on it.
 *
 * @param {string | undefined} report - Content of the report; no argument at all when undefined.
 * @returns {Promise<{ code: number, stdout: string, stderr: string }>} How the check ended.
 */
const check = async (report) => {
  const args = [SCRIPT];

  if (report !== undefined) {
    reportCount += 1;

    const reportFile = join(folder, `audit-${reportCount}.json`);

    await writeFile(reportFile, report);
    args.push(reportFile);
  }

  try {
    const { stdout, stderr } = await runFile(process.execPath, args);

    return { code: 0, stdout, stderr };
  } catch (error) {
    return { code: error.code, stdout: error.stdout, stderr: error.stderr };
  }
};

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'audit-check-'));
});

after(async () => {
  await rm(folder, { recursive: true, force: true });
});

// Each test runs the script in a process of its own, on a report of its own: they run together
describe('check-audit-paths', { concurrency: true }, () => {
  it('passes a report without advisories', async () => {
    const result = await check(JSON.stringify({ advisories: {}, metadata: {} }));

    assert.equal(result.code, 0);
    assert.equal(
      result.stdout,
      'Audit check passed: no path outside pedalboards-cms (0 advisories, 0 paths).\n',
    );
    assert.equal(result.stderr, '');
  });

  it('passes a report whose paths are all in the CMS', async () => {
    const result = await check(
      reportOf('pedalboards-cms>minimist', 'pedalboards-cms>mkdirp>minimist'),
    );

    assert.equal(result.code, 0);
    assert.equal(
      result.stdout,
      'Audit check passed: no path outside pedalboards-cms (1 advisory, 2 paths).\n',
    );
  });

  it('fails a report with paths outside the CMS, printing each of them', async () => {
    const result = await check(reportOf(
      'pedalboards-cms>minimist',
      'pedalboards-core-service>vitest>minimist',
      '.>minimist',
    ));

    const advisory = `critical: ${MINIMIST.title} (${MINIMIST.url})`;

    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.equal(
      result.stderr,
      [
        `FAIL  pedalboards-core-service>vitest>minimist: ${advisory}`,
        `FAIL  .>minimist: ${advisory}`,
        'Audit check failed: 2 paths outside pedalboards-cms (1 advisory, 3 paths).',
        '',
      ].join('\n'),
    );
  });

  it('fails an empty report, as pnpm audit leaves it when the registry fails', async () => {
    const result = await check('');

    assert.equal(result.code, 1);
    assert.match(result.stderr, /^Audit check failed: the audit report is empty/);
  });

  it('fails a report that is not an audit report', async () => {
    const result = await check('{"error":{"code":"ERR_PNPM_AUDIT_BAD_RESPONSE"}}');

    assert.equal(result.code, 1);
    assert.match(result.stderr, /^Audit check failed: the audit report holds no advisories/);
  });

  it('fails without a report to read', async () => {
    const result = await check(undefined);

    assert.equal(result.code, 1);
    assert.equal(
      result.stderr,
      'Audit check failed: give the report of `pnpm audit --json` as argument\n',
    );
  });

  it('fails when the report does not exist', async () => {
    const { code, stderr } = await runFile(process.execPath, [SCRIPT, join(folder, 'missing.json')])
      .then(() => ({ code: 0, stderr: '' }), error => error);

    assert.equal(code, 1);
    assert.match(stderr, /^Audit check failed: ENOENT/);
  });
});
