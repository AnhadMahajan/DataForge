/**
 * DataForge — Dataset Management Routes
 * Architecture: MVC Route Layer (Assigned to: Person 3 / Dataset Ingestion & Profiling)
 */

import express from 'express';
import upload, { handleUploadErrors } from '../middlewares/uploadMiddleware.js';
import {
  uploadDataset,
  importSampleDataset,
  getDatasets,
  getDatasetById,
  updateDataset,
  deleteDataset,
} from '../controllers/datasetController.js';

const router = express.Router();

// Upload CSV / JSON dataset and perform automated schema profiling
router.post('/upload', upload.single('file'), handleUploadErrors, uploadDataset);
router.post('/sample', importSampleDataset);

// Paginated dataset listing (metadata & profile summaries)
router.route('/')
  .get(getDatasets);

// Single dataset inspection (metadata + sample row preview), metadata update, and deletion
router.route('/:id')
  .get(getDatasetById)
  .patch(updateDataset)
  .delete(deleteDataset);

export default router;
