/**
 * DataForge — Evaluation & Benchmark Routes
 * Architecture: MVC Route Layer (Assigned to: Person 1 / Lead Architect)
 */

import express from 'express';
import ExperimentRecipe from '../models/ExperimentRecipe.js';
import EvaluationReport from '../models/EvaluationReport.js';
import Dataset from '../models/Dataset.js';
import { ownedResource, ownerFilter } from '../utils/ownedResource.js';
import { settingsFromReport, schemaIssues } from '../services/experimentSettings.js';
import { integer } from '../services/inputValidation.js';
import {
  runFidelityAudit,
  runTstrBenchmark,
  getEvaluationReports,
  getEvaluationReportById,
  deleteEvaluationReport,
} from '../controllers/evaluationController.js';

const router = express.Router();

router.post('/recipes', async (req,res,next) => {
  try {
    const report = await ownedResource(EvaluationReport, req.body.reportId, req.user);
    const settings = settingsFromReport(report);
    const source = await ownedResource(Dataset, report.datasetId, req.user,'columns.name columns.dataType');
    const key = { ...ownerFilter(req.user), sourceReportId:report._id };
    const recipe = await ExperimentRecipe.findOneAndUpdate(key, { $setOnInsert:{
      name:report.title, settings, columns:source.columns
    } }, { upsert:true,new:true,runValidators:true }).lean();
    res.json({success:true,data:recipe});
  } catch(error) { next(error); }
});
router.get('/recipes', async (req,res,next) => {
  try {
    const page = integer(Number(req.query.page ?? 1),'page',1,1000000), limit = 12;
    const owner = ownerFilter(req.user);
    const [data,total] = await Promise.all([ExperimentRecipe.find(owner).select('-columns').sort({createdAt:-1,_id:-1})
      .skip((page-1)*limit).limit(limit).lean(), ExperimentRecipe.countDocuments(owner)]);
    res.json({success:true,data,page,pages:Math.ceil(total/limit)});
  } catch(error) { next(error); }
});
router.get('/recipes/:id/check/:datasetId', async (req,res,next) => {
  try {
    const [recipe,ds] = await Promise.all([
      ownedResource(ExperimentRecipe,req.params.id,req.user,'columns name settings'),
      ownedResource(Dataset,req.params.datasetId,req.user,'columns.name columns.dataType name')]);
    res.json({success:true,data:{ recipe:recipe.name, dataset:ds.name, settings:recipe.settings, issues:schemaIssues(recipe.columns,ds.columns) }});
  } catch(error) { next(error); }
});

router.route('/audit').post(runFidelityAudit);
router.route('/tstr').post(runTstrBenchmark);
router.route('/reports').get(getEvaluationReports);
router.route('/reports/:id').get(getEvaluationReportById).delete(deleteEvaluationReport);

export default router;
