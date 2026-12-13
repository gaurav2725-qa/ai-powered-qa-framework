const fs = require('node:fs');
const path = require('node:path');
const {
  OllamaProvider,
} = require('../src/qa-planner');
const { evaluateBenchmark } = require('../src/evaluation');

const benchmarkPath = path.join(__dirname, '..', 'evaluation', 'benchmark.json');
const benchmark = JSON.parse(fs.readFileSync(benchmarkPath, 'utf8'));
const useOllama = process.argv.includes('--ollama');
const minimumRecall = Number(process.env.MINIMUM_RECALL || '0.9');

if (!Number.isFinite(minimumRecall) || minimumRecall < 0 || minimumRecall > 1) {
  throw new Error('MINIMUM_RECALL must be a number between 0 and 1');
}

const fixtureProvider = {
  model: 'benchmark-fixture',
  async complete(prompt) {
    const input = JSON.parse(prompt.split('\n').at(-1));
    const benchmarkCase = benchmark.cases.find(
      (candidate) => candidate.changeSummary === input.changeSummary,
    );
    if (!benchmarkCase) {
      throw new Error('No benchmark case matches the requested change summary');
    }
    return JSON.stringify({ selectedTestIds: benchmarkCase.relevantTestIds });
  },
};

const provider = useOllama ? new OllamaProvider() : fixtureProvider;

evaluateBenchmark({ provider, benchmark, minimumRecall })
  .then((report) => {
    console.log(JSON.stringify(report, null, 2));
    if (!report.passed) {
      process.exitCode = 1;
    }
  })
  .catch((error) => {
    console.error(`Evaluation failed: ${error.message}`);
    process.exitCode = 1;
  });
