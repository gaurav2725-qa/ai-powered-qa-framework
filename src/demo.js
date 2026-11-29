const { FixtureProvider, OllamaProvider, selectTests } = require('./qa-planner');

const testCases = [
  { id: 'login-smoke', title: 'User can sign in' },
  { id: 'session-expiry', title: 'Expired sessions require sign-in' },
  { id: 'catalog-search', title: 'Catalog search returns matching products' },
];

async function main() {
  const useOllama = process.argv.includes('--ollama');
  const provider = useOllama ? new OllamaProvider() : new FixtureProvider();
  const selected = await selectTests({
    provider,
    changeSummary: 'The authentication flow now refreshes expired sessions.',
    testCases,
  });

  console.log('Selected regression tests:');
  for (const testCase of selected) {
    console.log(`- ${testCase.id}: ${testCase.title}`);
  }
  if (!useOllama) {
    console.log('Using the deterministic fixture provider; no model service was called.');
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
