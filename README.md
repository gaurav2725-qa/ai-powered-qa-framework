# AI-Powered QA Framework

A small, runnable example of AI-assisted regression-test selection. It validates
the model's structured output against the available test IDs and fails closed
if the response is invalid or selects no tests.

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm test
npm run demo
npm run evaluate:fixture
```

The default demo uses a deterministic fixture provider and makes no network
requests. To use a locally running Ollama instance instead:

```sh
OLLAMA_MODEL=llama3.2 npm run demo:ollama
```

In PowerShell:

```powershell
$env:OLLAMA_MODEL = 'llama3.2'
npm run demo:ollama
```

Ollama must be installed and running locally. Optionally set
`OLLAMA_BASE_URL` to use a different local endpoint. No hosted model or API
credential is required.

## Evaluate test selection

The versioned dataset in `evaluation/benchmark.json` contains expected relevant
tests and mandatory tests for each change. The evaluator reports precision,
recall, false negatives, test reduction, dataset and prompt versions, and
provider latency/token counts when available. Monetary cost is not calculated.
The default fixture evaluation checks the evaluator and CI wiring; it does not
measure an AI model's quality.

To evaluate the local Ollama model:

```powershell
$env:OLLAMA_MODEL = 'llama3.2'
$env:MINIMUM_RECALL = '0.9'
npm run evaluate:ollama
```

The command exits unsuccessfully if the configured recall threshold is missed.
Review the report and benchmark cases before changing a prompt or model.

The `selectTestsForExecution` helper always includes mandatory tests. Invalid
output or provider errors select the full suite and return an explicit
fallback reason. The demo does not execute selected tests; AI-selected
coverage must not be the only release gate. Keep a full regression run for
release validation and review the model's false negatives before adopting any
selection policy.
