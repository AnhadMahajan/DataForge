/**
 * DataForge — Synthesis Routes
 * Architecture: MVC Route Layer (Assigned to: Person 1 / Lead Architect)
 */

import express from 'express';
import {
  runSynthesis,
  previewSynthesis,
  getSynthesisJobs,
  getSynthesisJobById,
  deleteSynthesisJob,
  setJobStar,
} from '../controllers/synthesisController.js';

const router = express.Router();

router.route('/run').post(runSynthesis);
router.post('/preview', previewSynthesis);
router.route('/jobs').get(getSynthesisJobs);
router.route('/jobs/:id').get(getSynthesisJobById).patch(setJobStar).delete(deleteSynthesisJob);

export default router;
