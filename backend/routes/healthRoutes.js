import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();
router.get('/', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'online' : 'unavailable',
    database: { status: ready ? 'connected' : 'disconnected' }
  });
});
export default router;
