/**
 * DataForge — Dataset Management Routes
 * Architecture: MVC Route Layer (Assigned to: Person 3 / Dataset Ingestion & Profiling)
 */

import express from 'express';
import Dataset from '../models/Dataset.js';
import { ownedResource } from '../utils/ownedResource.js';
import { inspectDataset } from '../services/datasetInspection.js';
import { inputError } from '../services/inputValidation.js';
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

router.get('/:id/inspection', async (req, res, next) => {
  try {
    const { baseline } = req.query;
    if (baseline && String(baseline).toLowerCase() === req.params.id.toLowerCase()) throw inputError('Select a different baseline dataset');
    const fields = 'name rowCount targetColumn headers columns.name columns.dataType columns.nullCount columns.missingPct columns.uniqueCount columns.mean';
    const [dataset, original] = await Promise.all([
      ownedResource(Dataset, req.params.id, req.user, fields),
      baseline === undefined ? null : ownedResource(Dataset, baseline, req.user, fields),
    ]);
    res.json({ success:true, data:inspectDataset(dataset,original) });
  } catch (error) { next(error); }
});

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
