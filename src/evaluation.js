const { PROMPT_VERSION, selectTests } = require('./qa-planner');

function validateIds(ids, label, allowEmpty = false) {
  if (!Array.isArray(ids) || (!allowEmpty && ids.length === 0)) {
    throw new Error(`${label} must contain ${allowEmpty ? 'an array' : 'at least one id'}`);
  }

  const uniqueIds = new Set();
  for (const id of ids) {
    if (typeof id !== 'string' || !id.trim()) {
      throw new Error(`${label} must contain non-empty string ids`);
    }
    if (uniqueIds.has(id)) {
      throw new Error(`${label} contains a duplicate id: ${id}`);
    }
    uniqueIds.add(id);
  }
  return uniqueIds;
}

function calculateSelectionMetrics({ allTestIds, selectedTestIds, relevantTestIds }) {
  const allIds = validateIds(allTestIds, 'All test ids');
  const selectedIds = validateIds(selectedTestIds, 'Selected test ids', true);
  const relevantIds = validateIds(relevantTestIds, 'Relevant test ids');

  for (const id of [...selectedIds, ...relevantIds]) {
    if (!allIds.has(id)) {
      throw new Error(`Evaluation references an unknown test id: ${id}`);
    }
  }

  const truePositiveIds = [...selectedIds].filter((id) => relevantIds.has(id));
  const falsePositiveIds = [...selectedIds].filter((id) => !relevantIds.has(id));
  const falseNegativeIds = [...relevantIds].filter((id) => !selectedIds.has(id));

  return {
    truePositiveCount: truePositiveIds.length,
    falsePositiveCount: falsePositiveIds.length,
    falseNegativeCount: falseNegativeIds.length,
    falseNegativeTestIds: falseNegativeIds,
    precision: selectedIds.size === 0
      ? 0
      : truePositiveIds.length / selectedIds.size,
    recall: truePositiveIds.length / relevantIds.size,
    testReduction: 1 - selectedIds.size / allIds.size,
  };
}

async function evaluateBenchmark({ provider, benchmark, minimumRecall = 1 }) {
  if (!benchmark || typeof benchmark.version !== 'string'
      || !benchmark.version.trim()
      || !Array.isArray(benchmark.cases)
      || benchmark.cases.length === 0) {
    throw new Error('The benchmark must contain at least one case');
  }
  if (!Number.isFinite(minimumRecall) || minimumRecall < 0 || minimumRecall > 1) {
    throw new Error('Minimum recall must be between 0 and 1');
  }

  const results = [];
  let truePositiveCount = 0;
  let falsePositiveCount = 0;
  let falseNegativeCount = 0;
  let totalTestCount = 0;
  let selectedTestCount = 0;
  const latencySamples = [];
  let promptTokenCount = 0;
  let generatedTokenCount = 0;
  let hasPromptTokenCount = false;
  let hasGeneratedTokenCount = false;

  for (const benchmarkCase of benchmark.cases) {
    if (!benchmarkCase || typeof benchmarkCase.id !== 'string'
        || !Array.isArray(benchmarkCase.testCases)
        || !Array.isArray(benchmarkCase.mandatoryTestIds)) {
      throw new Error('Each benchmark case must define an id, test cases, and mandatory ids');
    }

    const testCases = benchmarkCase.testCases;
    const allTestIds = [...validateIds(
      testCases.map((testCase) => testCase.id),
      `Test ids for ${benchmarkCase.id}`,
    )];
    const relevantIds = validateIds(
      benchmarkCase.relevantTestIds,
      `Relevant test ids for ${benchmarkCase.id}`,
    );
    const mandatoryIds = validateIds(
      benchmarkCase.mandatoryTestIds,
      `Mandatory test ids for ${benchmarkCase.id}`,
      true,
    );
    for (const id of [...relevantIds, ...mandatoryIds]) {
      if (!allTestIds.includes(id)) {
        throw new Error(`Benchmark case ${benchmarkCase.id} references unknown test id: ${id}`);
      }
    }
    const selectedTestCases = await selectTests({
      provider,
      changeSummary: benchmarkCase.changeSummary,
      testCases,
    });
    const requestMetrics = provider.lastRequestMetrics;
    if (requestMetrics && Number.isFinite(requestMetrics.durationMs)) {
      latencySamples.push(requestMetrics.durationMs);
    }
    if (requestMetrics && Number.isInteger(requestMetrics.promptTokenCount)) {
      promptTokenCount += requestMetrics.promptTokenCount;
      hasPromptTokenCount = true;
    }
    if (requestMetrics && Number.isInteger(requestMetrics.generatedTokenCount)) {
      generatedTokenCount += requestMetrics.generatedTokenCount;
      hasGeneratedTokenCount = true;
    }
    const selectedTestIds = selectedTestCases.map((testCase) => testCase.id);
    const metrics = calculateSelectionMetrics({
      allTestIds,
      selectedTestIds,
      relevantTestIds: [...relevantIds],
    });

    truePositiveCount += metrics.truePositiveCount;
    falsePositiveCount += metrics.falsePositiveCount;
    falseNegativeCount += metrics.falseNegativeCount;
    totalTestCount += allTestIds.length;
    selectedTestCount += selectedTestIds.length;
    results.push({
      caseId: benchmarkCase.id,
      selectedTestIds,
      mandatoryTestIdsOmittedByModel: [...mandatoryIds]
        .filter((id) => !selectedTestIds.includes(id)),
      ...metrics,
    });
  }

  const relevantCount = truePositiveCount + falseNegativeCount;
  const precisionDenominator = truePositiveCount + falsePositiveCount;
  const recall = truePositiveCount / relevantCount;
  const sortedLatencies = [...latencySamples].sort((a, b) => a - b);
  const p95Index = Math.ceil(sortedLatencies.length * 0.95) - 1;
  const report = {
    datasetVersion: benchmark.version,
    promptVersion: PROMPT_VERSION,
    model: provider.model || 'fixture',
    minimumRecall,
    metrics: {
      truePositiveCount,
      falsePositiveCount,
      falseNegativeCount,
      precision: precisionDenominator === 0
        ? 0
        : truePositiveCount / precisionDenominator,
      recall,
      testReduction: 1 - selectedTestCount / totalTestCount,
    },
    operations: {
      averageLatencyMs: sortedLatencies.length
        ? sortedLatencies.reduce((total, value) => total + value, 0) / sortedLatencies.length
        : null,
      p95LatencyMs: p95Index >= 0 ? sortedLatencies[p95Index] : null,
      promptTokenCount: hasPromptTokenCount ? promptTokenCount : null,
      generatedTokenCount: hasGeneratedTokenCount ? generatedTokenCount : null,
      monetaryCost: null,
      costNote: 'Not calculated: no provider pricing configuration is supplied.',
    },
    passed: recall >= minimumRecall,
    cases: results,
  };

  return report;
}

module.exports = {
  calculateSelectionMetrics,
  evaluateBenchmark,
};
