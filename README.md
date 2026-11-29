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

This is an instructional sample, not a production test-selection gate. Review
AI-selected coverage before using it to omit tests.
