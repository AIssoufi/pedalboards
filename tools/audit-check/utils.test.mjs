import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ALLOWED_PROJECT, ERROR_EXCERPT_LENGTH_CHARS } from './constants.mjs';
import {
  describeAdvisory,
  findPathsOutsideAllowedProject,
  formatCount,
  formatExcerpt,
  formatFailure,
  isOutsideAllowedProject,
  listAuditPaths,
  readAuditReport,
  readProject,
} from './utils.mjs';

// The advisory that `pnpm audit --json` reported for minimist 1.2.5, as of December 2026
const MINIMIST = {
  id: 1097678,
  title: 'Prototype Pollution in minimist',
  module_name: 'minimist',
  severity: 'critical',
  url: 'https://github.com/advisories/GHSA-xvch-5gv4-984h',
};

const CLEAN_REPORT = {
  advisories: {},
  metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0 } },
};

// A report of the minimist advisory, found at each of the paths
const reportOf = (...paths) => ({
  advisories: { [MINIMIST.id]: { ...MINIMIST, findings: [{ version: '1.2.5', paths }] } },
});

describe('readAuditReport', () => {
  it('reads a clean report and a report with advisories', () => {
    assert.deepEqual(readAuditReport(JSON.stringify(CLEAN_REPORT)), CLEAN_REPORT);
    assert.deepEqual(
      readAuditReport(JSON.stringify(reportOf('pedalboards-cms>minimist'))),
      reportOf('pedalboards-cms>minimist'),
    );
  });

  it('throws on an empty report, as pnpm audit leaves it when the registry fails', () => {
    for (const text of ['', '  \n', undefined, null]) {
      assert.throws(() => readAuditReport(text), /the audit report is empty/);
    }
  });

  it('throws on a text that is not JSON, quoting it', () => {
    assert.throws(
      () => readAuditReport('Error: ERR_PNPM_AUDIT_BAD_RESPONSE\n  Failed'),
      { message: 'the audit report is not JSON: Error: ERR_PNPM_AUDIT_BAD_RESPONSE Failed' },
    );
  });

  it('throws on JSON without an advisories object', () => {
    for (const text of ['{}', '[]', '42', 'null', '{"advisories":[]}', '{"advisories":null}']) {
      assert.throws(() => readAuditReport(text), /the audit report holds no advisories/);
    }
  });

  it('throws on an error that pnpm wrote as JSON, quoting it', () => {
    const text = JSON.stringify({ error: { code: 'ERR_PNPM_AUDIT_BAD_RESPONSE' } });

    assert.throws(() => readAuditReport(text), /ERR_PNPM_AUDIT_BAD_RESPONSE/);
  });
});

describe('formatExcerpt', () => {
  it('folds the white space of a text', () => {
    assert.equal(formatExcerpt('{\n  "error": 1\n}\n'), '{ "error": 1 }');
  });

  it(`keeps the first ${ERROR_EXCERPT_LENGTH_CHARS} characters of a long text`, () => {
    const excerpt = formatExcerpt('x'.repeat(ERROR_EXCERPT_LENGTH_CHARS + 1));

    assert.equal(excerpt.length, ERROR_EXCERPT_LENGTH_CHARS);
  });
});

describe('readProject', () => {
  it('reads the first step of a path', () => {
    assert.equal(readProject('pedalboards-cms>vite>esbuild'), 'pedalboards-cms');
    assert.equal(readProject('.>husky'), '.');
    assert.equal(readProject('tools__nested>x'), 'tools__nested');
  });

  it('reads a path of one step, the project itself', () => {
    assert.equal(readProject('pedalboards-cms'), 'pedalboards-cms');
  });

  it('reads an empty or missing path as an empty project', () => {
    assert.equal(readProject(''), '');
    assert.equal(readProject(undefined), '');
    assert.equal(readProject(null), '');
  });
});

describe('isOutsideAllowedProject', () => {
  it(`passes a path of ${ALLOWED_PROJECT}`, () => {
    assert.equal(isOutsideAllowedProject(`${ALLOWED_PROJECT}>jsdom>ws`), false);
    assert.equal(isOutsideAllowedProject(ALLOWED_PROJECT), false);
  });

  it('flags a path of another app, of the tools or of the root', () => {
    assert.equal(isOutsideAllowedProject('pedalboards-core-service>vitest>jsdom'), true);
    assert.equal(isOutsideAllowedProject('pedalboards-frontend>vite>esbuild'), true);
    assert.equal(isOutsideAllowedProject('tools>eslint>minimatch'), true);
    assert.equal(isOutsideAllowedProject('.>husky'), true);
  });

  it('flags a project whose name only starts like the CMS', () => {
    assert.equal(isOutsideAllowedProject(`${ALLOWED_PROJECT}-next>ws`), true);
    assert.equal(isOutsideAllowedProject(`${ALLOWED_PROJECT}__nested>ws`), true);
  });

  it('flags a path that the CMS only reaches further down', () => {
    assert.equal(isOutsideAllowedProject(`pedalboards-frontend>${ALLOWED_PROJECT}>ws`), true);
  });

  it('flags an empty or missing path, which cannot prove that it starts in the CMS', () => {
    assert.equal(isOutsideAllowedProject(''), true);
    assert.equal(isOutsideAllowedProject(undefined), true);
    assert.equal(isOutsideAllowedProject(null), true);
  });
});

describe('listAuditPaths', () => {
  it('lists no path for a clean report', () => {
    assert.deepEqual(listAuditPaths(CLEAN_REPORT), []);
  });

  it('lists each path of each finding of each advisory, with its advisory', () => {
    const ws = {
      module_name: 'ws',
      severity: 'high',
      findings: [
        { version: '7.5.9', paths: ['pedalboards-cms>jsdom>ws'] },
        { version: '8.21.0', paths: ['pedalboards-core-service>wrangler>miniflare>ws'] },
      ],
    };
    const report = { advisories: { 1: ws, ...reportOf('.>minimist').advisories } };

    assert.deepEqual(
      listAuditPaths(report).map(({ path: auditPath, advisory }) => [
        auditPath,
        advisory.module_name,
      ]),
      [
        ['pedalboards-cms>jsdom>ws', 'ws'],
        ['pedalboards-core-service>wrangler>miniflare>ws', 'ws'],
        ['.>minimist', 'minimist'],
      ],
    );
  });

  it('lists no path for an advisory without findings or a finding without paths', () => {
    const report = {
      advisories: {
        1: { ...MINIMIST },
        2: { ...MINIMIST, findings: null },
        3: { ...MINIMIST, findings: [{ version: '1.2.5' }] },
        4: { ...MINIMIST, findings: [{ version: '1.2.5', paths: 'not a list' }] },
      },
    };

    assert.deepEqual(listAuditPaths(report), []);
  });

  it('leaves out an advisory, a finding or a path of an unexpected type', () => {
    const report = {
      advisories: {
        1: null,
        2: 'minimist',
        3: {
          ...MINIMIST,
          findings: [null, ['.>x'], { paths: [null, 42, { a: 1 }, '.>minimist'] }],
        },
      },
    };

    assert.deepEqual(
      listAuditPaths(report).map(({ path: auditPath }) => auditPath),
      ['.>minimist'],
    );
  });
});

describe('findPathsOutsideAllowedProject', () => {
  it('finds nothing when there is no advisory', () => {
    assert.deepEqual(findPathsOutsideAllowedProject(CLEAN_REPORT), []);
  });

  it(`finds nothing when every path is in ${ALLOWED_PROJECT}`, () => {
    const report = reportOf(`${ALLOWED_PROJECT}>minimist`, `${ALLOWED_PROJECT}>mkdirp>minimist`);

    assert.deepEqual(findPathsOutsideAllowedProject(report), []);
  });

  it('finds the paths outside the CMS, with their advisory', () => {
    const report = reportOf(
      `${ALLOWED_PROJECT}>minimist`,
      'pedalboards-core-service>vitest>minimist',
      '.>minimist',
    );

    assert.deepEqual(
      findPathsOutsideAllowedProject(report).map(({ path: auditPath, advisory }) => [
        auditPath,
        advisory.id,
      ]),
      [
        ['pedalboards-core-service>vitest>minimist', MINIMIST.id],
        ['.>minimist', MINIMIST.id],
      ],
    );
  });
});

describe('describeAdvisory', () => {
  it('gives the severity, the title and the page of an advisory', () => {
    assert.equal(
      describeAdvisory(MINIMIST),
      `critical: Prototype Pollution in minimist (${MINIMIST.url})`,
    );
  });

  it('falls back on the package when the advisory has no title', () => {
    assert.equal(describeAdvisory({ module_name: 'ws', severity: 'high' }), 'high: ws');
  });

  it('leaves out the severity and the page when they are missing', () => {
    assert.equal(describeAdvisory({ title: 'DoS in ws' }), 'DoS in ws');
    assert.equal(describeAdvisory({ title: 'DoS in ws', url: '' }), 'DoS in ws');
  });

  it('names an advisory that has no field, or no advisory', () => {
    assert.equal(describeAdvisory({}), 'unnamed advisory');
    assert.equal(describeAdvisory(undefined), 'unnamed advisory');
  });
});

describe('formatCount', () => {
  const nouns = { one: 'advisory', many: 'advisories' };

  it('writes the singular for exactly one', () => {
    assert.equal(formatCount({ count: 1, ...nouns }), '1 advisory');
  });

  it('writes the plural for none and for more than one', () => {
    assert.equal(formatCount({ count: 0, ...nouns }), '0 advisories');
    assert.equal(formatCount({ count: 2, ...nouns }), '2 advisories');
  });
});

describe('formatFailure', () => {
  it('writes the path, then the advisory', () => {
    assert.equal(
      formatFailure({ path: '.>minimist', advisory: { severity: 'critical', title: 'Pollution' } }),
      'FAIL  .>minimist: critical: Pollution',
    );
  });
});
