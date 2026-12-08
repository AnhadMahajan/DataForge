import { parentPort, workerData } from 'node:worker_threads';
import { executeTstrBenchmark } from './tstrEngine.js';
import { auditDatasetFidelity } from './fidelityEngine.js';
import { executeSynthesis } from './synthesisEngine.js';

async function compute({ input, operation }) {
  if (operation === 'synthesis') {
    const generated = await executeSynthesis(input);
    const fidelity = input.audit ? await auditDatasetFidelity({ headers:input.headers,realData:input.data,
      syntheticData:generated.syntheticData,schema:generated.schema }) : undefined;
    return { generated, fidelity };
  }
  const { generated, trainRows, ...tstr } = await executeTstrBenchmark(input);
  const fidelity = await auditDatasetFidelity({
    headers: input.headers, realData: trainRows,
    syntheticData: generated.syntheticData, schema: generated.schema
  });
  return { generated,fidelity,tstr };
}
try {
  parentPort.postMessage({ result:await compute(workerData) });
} catch (error) {
  parentPort.postMessage({ error: { message: error.message, status: error.status ?? 500 } });
}
