import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { jwtSecret } from './config/security.js';
import { protect } from './middlewares/authMiddleware.js';
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import datasetRoutes from './routes/datasetRoutes.js';
import synthesisRoutes from './routes/synthesisRoutes.js';
import evaluationRoutes from './routes/evaluationRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import { runSynthesis } from './controllers/synthesisController.js';
import { runFidelityAudit, runTstrBenchmark } from './controllers/evaluationController.js';

// App construction has no database/listener side effects, allowing isolated route tests.
export function createApp({
  connect = async () => true
} = {}) {
  const app = express();
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? (process.env.VERCEL ? 1 : 0));
  if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops);
  app.use(helmet());
  app.use(cors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use(rateLimit({
    windowMs: 60000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests; retry shortly' }
  }));
  app.use(express.json({
    limit: '10mb'
  }));
  app.use(express.urlencoded({
    extended: false,
    limit: '10mb'
  }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
  app.get(['/', '/api'], (_req, res) => res.json({
    name: 'DataForge API Engine',
    version: '2.1.0',
    status: 'active'
  }));
  const database = async (req, res, next) => {
    try {
      if (!(await connect())) return res.status(503).json({
        message: 'Database unavailable'
      });
      next();
    } catch (error) {
      next(error);
    }
  };
  const requireJwtConfig = (_req, _res, next) => {
    try {
      jwtSecret();
      next();
    } catch (error) {
      next(error);
    }
  };
  const authenticatedDatabase = (req, res, next) => {
    // Reject anonymous calls before opening a database connection.
    if (!req.headers.authorization?.startsWith('Bearer ')) return protect(req, res, next);
    return database(req, res, error => error ? next(error) : protect(req, res, next));
  };
  app.use('/api/health', database, healthRoutes);
  app.use(['/api/auth/login','/api/auth/register'], rateLimit({
    windowMs: 60000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests; retry shortly' }
  }));
  app.use('/api/auth', requireJwtConfig, database, authRoutes);
  const computeLimiter = rateLimit({
    windowMs: 60000,
    limit: 15,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many requests; retry shortly' }
  });
  let active = 0;
  const capacity = (req, res, next) => {
    if (active >= 2) return res.status(503).json({
      message: 'Compute capacity is busy; retry shortly'
    });
    active++;
    let released = false;
    const release = () => {
      if (!released) {
        released = true;
        active--;
      }
    };
    res.once('finish', release);
    res.once('close', release);
    next();
  };
  const computePaths = ['/api/synthesis', '/api/evaluation', '/api/synthesize', '/api/audit', '/api/benchmark/tstr'];
  app.use(computePaths, authenticatedDatabase);
  app.post(['/api/synthesis/run','/api/synthesis/preview','/api/evaluation/audit','/api/evaluation/tstr','/api/synthesize','/api/audit','/api/benchmark/tstr'], computeLimiter, capacity);
  app.use('/api/datasets', authenticatedDatabase, datasetRoutes);
  app.use('/api/synthesis', synthesisRoutes);
  app.use('/api/evaluation', evaluationRoutes);
  app.use('/api/export', authenticatedDatabase, exportRoutes);
  app.post('/api/synthesize', runSynthesis);
  app.post('/api/audit', runFidelityAudit);
  app.post('/api/benchmark/tstr', runTstrBenchmark);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
