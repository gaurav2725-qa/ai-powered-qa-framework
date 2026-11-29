const DEFAULT_OLLAMA_URL = 'http://127.0.0.1:11434';

function validateTestCases(testCases) {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new Error('At least one test case is required');
  }

  const ids = new Set();
  for (const testCase of testCases) {
    if (!testCase || typeof testCase.id !== 'string' || !testCase.id.trim()) {
      throw new Error('Every test case must have a non-empty id');
    }
    if (ids.has(testCase.id)) {
      throw new Error(`Duplicate test case id: ${testCase.id}`);
    }
    ids.add(testCase.id);
  }
}

function buildPrompt(changeSummary, testCases) {
  if (typeof changeSummary !== 'string' || !changeSummary.trim()) {
    throw new Error('A change summary is required');
  }
  validateTestCases(testCases);

  return [
    'Select the regression tests most relevant to this change.',
    'Return only JSON in the form {"selectedTestIds":["id"]}.',
    JSON.stringify({ changeSummary, testCases }),
  ].join('\n');
}

function parseSelection(response, testCases) {
  let result;
  try {
    result = JSON.parse(response);
  } catch {
    throw new Error('The model response was not valid JSON');
  }

  if (!result || !Array.isArray(result.selectedTestIds) || result.selectedTestIds.length === 0) {
    throw new Error('The model response must select at least one test');
  }

  const knownIds = new Set(testCases.map((testCase) => testCase.id));
  const selectedIds = new Set();
  for (const id of result.selectedTestIds) {
    if (typeof id !== 'string' || !knownIds.has(id)) {
      throw new Error('The model selected an unknown test id');
    }
    if (selectedIds.has(id)) {
      throw new Error('The model selected a test more than once');
    }
    selectedIds.add(id);
  }

  return testCases.filter((testCase) => selectedIds.has(testCase.id));
}

async function selectTests({ provider, changeSummary, testCases }) {
  if (!provider || typeof provider.complete !== 'function') {
    throw new Error('A model provider with a complete method is required');
  }

  const prompt = buildPrompt(changeSummary, testCases);
  const response = await provider.complete(prompt);
  if (typeof response !== 'string') {
    throw new Error('The model provider must return a string');
  }

  return parseSelection(response, testCases);
}

class FixtureProvider {
  async complete() {
    return JSON.stringify({ selectedTestIds: ['login-smoke', 'session-expiry'] });
  }
}

class OllamaProvider {
  constructor({
    baseUrl = process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_URL,
    model = process.env.OLLAMA_MODEL || 'llama3.2',
    fetchImpl = globalThis.fetch,
  } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('A fetch implementation is required');
    }
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
    this.fetchImpl = fetchImpl;
  }

  async complete(prompt) {
    const response = await this.fetchImpl(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.model, prompt, format: 'json', stream: false }),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed with HTTP ${response.status}`);
    }

    const payload = await response.json();
    if (!payload || typeof payload.response !== 'string' || !payload.response.trim()) {
      throw new Error('Ollama returned an empty response');
    }
    return payload.response;
  }
}

module.exports = {
  FixtureProvider,
  OllamaProvider,
  buildPrompt,
  selectTests,
};
