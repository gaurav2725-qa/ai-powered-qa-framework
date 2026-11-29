const assert = require('node:assert/strict');
const test = require('node:test');
const { OllamaProvider, selectTests } = require('../src/qa-planner');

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
          return { response: '{"selectedTestIds":["login-smoke"]}' };
        },
      };
    },
  });

  const result = await provider.complete('Choose tests');

  assert.equal(request.url, 'http://localhost:11434/api/generate');
  assert.equal(JSON.parse(request.options.body).model, 'test-model');
  assert.equal(result, '{"selectedTestIds":["login-smoke"]}');
});
