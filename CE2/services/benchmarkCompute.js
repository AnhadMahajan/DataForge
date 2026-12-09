import { Worker } from 'node:worker_threads';
import { inputError } from './inputValidation.js';

export function computeBenchmark(input, response, operation = 'benchmark') {
  return new Promise((resolve,reject) => {
    if (response.destroyed) return reject(inputError('Request closed', 499));
    const worker = new Worker(new URL('./benchmarkWorker.js', import.meta.url), { workerData:{ input,operation } });
    function cancel() {
      worker.terminate().catch(() => {});
      reject(inputError('Request closed', 499));
    }
    response.once('close', cancel);
    worker.once('error', reject);
    worker.once('message', message => {
      if (message.error) reject(inputError(message.error.message, message.error.status));
      else resolve(message.result);
    });
    worker.once('exit', () => {
      response.off('close', cancel);
      reject(new Error('Benchmark worker exited before returning a result'));
    });
  });
}
