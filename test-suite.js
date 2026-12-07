import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const directory = new URL('./backend/tests/', import.meta.url);
const files = readdirSync(directory).filter(name => name.endsWith('.test.js')).map(name => fileURLToPath(new URL(name, directory)));
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
