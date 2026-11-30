async function checkDependencies() {
  const { cruise, format } = await import('dependency-cruiser');
  const { default: extractDepcruiseOptions } = await import('dependency-cruiser/config-utl/extract-depcruise-options');

  const options = await extractDepcruiseOptions('./.dependency-cruiser.js');
  const { output: result } = await cruise(['src'], options);
  const { output } = await format(result, { outputType: 'err-long' });

  process.stdout.write(output);
  process.exitCode = result.summary.error === 0 ? 0 : 1;
}

checkDependencies().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
