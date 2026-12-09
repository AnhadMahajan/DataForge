import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
const directory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({
  path: path.join(directory, '.env')
});
dotenv.config({
  path: path.resolve(directory, '../.env')
});
dotenv.config();
const app = createApp({
  connect: connectDB
});
let server = null;
if (!process.env.VERCEL) server = app.listen(process.env.PORT || 5000, () => console.log('DataForge API listening'));
export { app, server };
export default app;
