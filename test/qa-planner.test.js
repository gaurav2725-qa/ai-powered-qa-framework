const assert = require('node:assert/strict');
const test = require('node:test');
const {
  OllamaProvider,
  selectTests,
  selectTestsForExecution,
} = require('../src/qa-planner');
const {
  calculateSelectionMetrics,
  evaluateBenchmark,
} = require('../src/evaluation');

const testCases = [
  { id: 'login-smoke', title: 'User can sign in' },
  { id: 'session-expiry', title: 'Expired sessions require sign-in' },
];

test('selects only known regression tests from a provider response', async () => {
  const provider = {
    async complete() {
      return JSON.stringify({ selectedTestIds: ['session-expiry'] });
    },
  };

  const selected = await selectTests({
    provider,
    changeSummary: 'Refresh expired sessions',
    testCases,
  });

  assert.deepEqual(selected, [testCases[1]]);
});

test('fails closed when the provider selects an unknown or empty test set', async (t) => {
  for (const response of [
    JSON.stringify({ selectedTestIds: ['not-a-test'] }),
    JSON.stringify({ selectedTestIds: [] }),
  ]) {
    await t.test(response, async () => {
      await assert.rejects(
        selectTests({
          provider: { async complete() { return response; } },
          changeSummary: 'A change',
          testCases,
        }),
        /model selected|must select/,
      );
    });
  }
});

test('Ollama provider sends a JSON-mode request and returns its response', async () => {
  let request;
  const provider = new OllamaProvider({
    baseUrl: 'http://localhost:11434/',
    model: 'test-model',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        async json() {
          return {
            response: '{"selectedTestIds":["login-smoke"]}',
            total_duration: 12000000,
            prompt_eval_count: 21,
            eval_count: 4,
          };
        },
      };
    },
  });

  const result = await provider.complete('Choose tests');

  assert.equal(request.url, 'http://localhost:11434/api/generate');
  assert.equal(JSON.parse(request.options.body).model, 'test-model');
  assert.equal(result, '{"selectedTestIds":["login-smoke"]}');
  assert.deepEqual(provider.lastRequestMetrics, {
    durationMs: 12,
    promptTokenCount: 21,
    generatedTokenCount: 4,
  });
});

test('execution policy adds mandatory tests and falls back to the full suite on invalid output', async () => {
  const result = await selectTestsForExecution({
    provider: {
      async complete() {
        return '{"selectedTestIds":["not-a-test"]}';
      },
    },
    changeSummary: 'A change',
    testCases,
    mandatoryTestIds: ['login-smoke'],
  });

  assert.equal(result.usedFullSuiteFallback, true);
  assert.match(result.fallbackReason, /unknown test id/);
  assert.deepEqual(result.selectedTestCases, testCases);
});

test('execution policy always includes mandatory tests after a valid model response', async () => {
  const result = await selectTestsForExecution({
    provider: {
      async complete() {
        return JSON.stringify({ selectedTestIds: ['session-expiry'] });
      },
    },
    changeSummary: 'Refresh sessions',
    testCases,
    mandatoryTestIds: ['login-smoke'],
  });

  assert.equal(result.usedFullSuiteFallback, false);
  assert.deepEqual(
    result.selectedTestCases.map((testCase) => testCase.id),
    ['login-smoke', 'session-expiry'],
  );
});

test('execution policy falls back to the full suite when the provider fails', async () => {
  const result = await selectTestsForExecution({
    provider: {
      async complete() {
        throw new Error('provider unavailable');
      },
    },
    changeSummary: 'Refresh sessions',
    testCases,
    mandatoryTestIds: ['login-smoke'],
  });

  assert.equal(result.usedFullSuiteFallback, true);
  assert.equal(result.fallbackReason, 'provider unavailable');
  assert.deepEqual(result.selectedTestCases, testCases);
});

test('execution policy rejects unknown mandatory test ids', async () => {
  await assert.rejects(
    selectTestsForExecution({
      provider: { async complete() { throw new Error('must not be called'); } },
      changeSummary: 'Refresh sessions',
      testCases,
      mandatoryTestIds: ['not-a-test'],
    }),
    /mandatory test id is unknown/,
  );
});

test('execution policy rejects invalid input instead of masking it with a fallback', async () => {
  await assert.rejects(
    selectTestsForExecution({
      provider: { async complete() { throw new Error('must not be called'); } },
      changeSummary: ' ',
      testCases,
    }),
    /change summary is required/,
  );
});

test('selection metrics report false negatives explicitly', () => {
  const metrics = calculateSelectionMetrics({
    allTestIds: ['login-smoke', 'session-expiry', 'billing'],
    selectedTestIds: ['login-smoke', 'billing'],
    relevantTestIds: ['login-smoke', 'session-expiry'],
  });

  assert.equal(metrics.precision, 0.5);
  assert.equal(metrics.recall, 0.5);
  assert.deepEqual(metrics.falseNegativeTestIds, ['session-expiry']);
});

test('selection metrics handle an empty selection as zero recall', () => {
  const metrics = calculateSelectionMetrics({
    allTestIds: ['login-smoke', 'session-expiry'],
    selectedTestIds: [],
    relevantTestIds: ['login-smoke'],
  });

  assert.equal(metrics.precision, 0);
  assert.equal(metrics.recall, 0);
  assert.deepEqual(metrics.falseNegativeTestIds, ['login-smoke']);
});

test('benchmark evaluation reports recall and mandatory tests omitted by the model', async () => {
  const benchmark = {
    version: 'test',
    cases: [{
      id: 'case-1',
      changeSummary: 'Refresh sessions',
      testCases,
      relevantTestIds: ['login-smoke', 'session-expiry'],
      mandatoryTestIds: ['login-smoke'],
    }],
  };
  const report = await evaluateBenchmark({
    provider: {
      model: 'test-model',
      async complete() {
        this.lastRequestMetrics = {
          durationMs: 100,
          promptTokenCount: 30,
          generatedTokenCount: 5,
        };
        return JSON.stringify({ selectedTestIds: ['session-expiry'] });
      },
    },
    benchmark,
    minimumRecall: 1,
  });

  assert.equal(report.passed, false);
  assert.equal(report.metrics.recall, 0.5);
  assert.equal(report.operations.averageLatencyMs, 100);
  assert.equal(report.operations.promptTokenCount, 30);
  assert.deepEqual(report.cases[0].mandatoryTestIdsOmittedByModel, ['login-smoke']);
});

test('benchmark evaluation rejects unknown relevant test ids', async () => {
  await assert.rejects(
    evaluateBenchmark({
      provider: { async complete() { return '{"selectedTestIds":["login-smoke"]}'; } },
      benchmark: {
        version: 'test',
        cases: [{
          id: 'case-1',
          changeSummary: 'Refresh sessions',
          testCases,
          relevantTestIds: ['missing-test'],
          mandatoryTestIds: [],
        }],
      },
    }),
    /references unknown test id/,
  );
});
