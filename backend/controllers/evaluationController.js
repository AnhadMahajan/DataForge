import ExperimentRecipe from '../models/ExperimentRecipe.js';
import { settingsFromReport, schemaIssues, checkMatch } from '../services/experimentSettings.js';
import AuditLog from '../models/AuditLog.js';
import Dataset from '../models/Dataset.js';
import SynthesisJob from '../models/SynthesisJob.js';
import EvaluationReport from '../models/EvaluationReport.js';
import { auditDatasetFidelity } from '../services/fidelityEngine.js';
import { computeBenchmark } from '../services/benchmarkCompute.js';
import { ownedId, ownedResource, ownerFilter } from '../utils/ownedResource.js';
import { inputError, integer } from '../services/inputValidation.js';
export async function resolveEvaluationInputs(body, user) {
  let {
    headers,
    realData,
    syntheticData,
    schema
  } = body;
  if (body.datasetId) {
    const ds = await ownedResource(Dataset, body.datasetId, user, '+dataMatrix');
    headers = ds.headers;
    realData = ds.dataMatrix;
    schema = ds.columns;
  }
  const id = body.synthesisJobId ?? body.syntheticJobId;
  if (id) {
    const job = await ownedResource(SynthesisJob, id, user, '+syntheticData');
    if (body.datasetId && String(job.datasetId) !== String(body.datasetId)) throw inputError('Job does not belong to this dataset');
    if (headers && JSON.stringify(headers) !== JSON.stringify(job.headers)) throw inputError('Job schema does not match dataset');
    headers ??= job.headers;
    syntheticData = job.syntheticData;
    schema ??= job.columnSchema;
  }
  return {
    headers,
    realData,
    syntheticData,
    schema
  };
}
export async function runFidelityAudit(req, res, next) {
  try {
    const audit = await auditDatasetFidelity(await resolveEvaluationInputs(req.body, req.user));
    await AuditLog.record({
      req,
      action: 'EVALUATION_AUDIT',
      resourceId: req.body.synthesisJobId ?? req.body.syntheticJobId ?? req.body.datasetId ?? 'inline',
      details: { ksEvaluatedColumns: audit.ksEvaluatedColumns, exactDuplicateCount: audit.exactDuplicateCount }
    });
    res.json({
      success: true,
      data: audit
    });
  } catch (error) {
    next(error);
  }
}
export async function runTstrBenchmark(req, res, next) {
  try {
    let settings = req.body;
    let reference, recipe;
    if (settings.referenceReportId && settings.recipeId) throw inputError('Choose either a reference report or a recipe');
    if (settings.referenceReportId) {
      reference = await ownedResource(EvaluationReport, settings.referenceReportId, req.user);
      const original = settingsFromReport(reference);
      if (!['kde','copula','gaussian_jitter','smote'].includes(settings.algorithm) || settings.algorithm === original.algorithm)
        throw inputError('Choose a different supported generator');
      settings = { ...original, algorithm:settings.algorithm, params:{}, datasetId:reference.datasetId,
        title:(original.algorithm + ' vs ' + settings.algorithm + ' · ' + reference.title).slice(0,100) };
    } else if (settings.recipeId) {
      recipe = await ownedResource(ExperimentRecipe,settings.recipeId,req.user);
      if (!settings.datasetId) throw inputError('Select a dataset for the recipe');
      settings = { ...recipe.settings, datasetId:settings.datasetId, title:recipe.name.slice(0,100) };
    }
    if (settings.synthesisJobId || settings.syntheticJobId || settings.syntheticData !== undefined) throw inputError('Benchmark generates a new job from a held-out split; existing synthetic jobs cannot be benchmarked');
    let {
      headers,
      realData
    } = settings;
    if (settings.datasetId) {
      const ds = await ownedResource(Dataset, settings.datasetId, req.user, '+dataMatrix');
      if (recipe) {
        const issues = schemaIssues(recipe.columns,ds.columns);
        if (issues.length) throw inputError(issues.join('; '),422);
      }
      headers = ds.headers;
      realData = ds.dataMatrix;
    }
    // Infer transformations and schema from the training partition, never dataset-wide profiles.
    const { generated, fidelity, tstr } = await computeBenchmark({
      ...settings,
      headers,
      realData,
      schema: undefined
    }, res);
    if (reference) checkMatch(reference,tstr);
    const job = await SynthesisJob.create({
      name: settings.title ?? 'Holdout synthesis',
      datasetId: settings.datasetId,
      algorithm: generated.algorithm,
      headers,
      rowCount: generated.rowCount,
      params: settings.params ?? {},
      seed: generated.seed,
      columnSchema: generated.schema,
      targetColumn: settings.targetCol,
      taskType: tstr.taskType,
      provenance: tstr.provenance,
      status: 'completed',
      syntheticData: generated.syntheticData,
      resultPreview: generated.syntheticData.slice(0, 20),
      createdBy: req.user._id
    });
    let report;
    try {
      report = await EvaluationReport.create({
        title: settings.title ?? 'Exploratory holdout benchmark',
        datasetId: settings.datasetId,
        synthesisJobId: job._id,
        referenceReportId: reference?._id,
        targetColumn: settings.targetCol,
        modelType: tstr.modelType,
        fidelity,
        tstrBenchmark: tstr,
        runs: tstr.runs,
        trainTestSplit: 1 - tstr.actualTestFraction,
        provenance: tstr.provenance,
        createdBy: req.user._id
      });
    } catch (reportErr) {
      await SynthesisJob.deleteOne({ _id: job._id, createdBy: req.user._id }).catch(() => {});
      throw reportErr;
    }
    await AuditLog.record({
      req,
      action: 'TSTR_BENCHMARK',
      resourceId: String(report._id),
      details: { jobId: String(job._id), algorithm: generated.algorithm, benchmarkMode: tstr.benchmarkMode }
    });
    if (reference || recipe) return res.json({success:true,data:{reportId:report._id,jobId:job._id}});
    res.json({
      success: true,
      data: {
        reportId: report._id,
        job: {
          jobId: job._id,
          headers,
          rowCount: job.rowCount,
          preview: job.resultPreview,
          syntheticData: generated.syntheticData
        },
        fidelity,
        tstrBenchmark: tstr,
        ...tstr
      }
    });
  } catch (error) {
    next(error);
  }
}
export function reportWithValidity(report) {
  const value = typeof report.toObject === 'function' ? report.toObject() : report;
  return { ...value, scientificValidity: value.provenance?.version === 2 ? 'EXPLORATORY_HOLDOUT' : 'LEGACY_UNVERIFIED' };
}
export async function getEvaluationReports(req, res, next) {
  try {
    const page = integer(Number(req.query.page ?? 1), 'page', 1, 1000000);
    const limit = integer(Number(req.query.limit ?? 50), 'limit', 1, 100);
    const filter = ownerFilter(req.user);
    const query = EvaluationReport.find(filter).sort({ createdAt: -1, _id: -1 });
    if (req.query.view === 'summary') query.select('title datasetId synthesisJobId targetColumn modelType createdAt runs trainTestSplit provenance.version tstrBenchmark.taskType tstrBenchmark.summaryStats.metric tstrBenchmark.summaryStats.baselineMean tstrBenchmark.summaryStats.syntheticMean');
    const [reports,total] = await Promise.all([query.skip((page-1)*limit).limit(limit).lean(), EvaluationReport.countDocuments(filter)]);
    res.json({
      success: true,
      count: reports.length,
      page, total, pages: Math.ceil(total / limit),
      data: reports.map(reportWithValidity)
    });
  } catch (error) {
    next(error);
  }
}
export async function getEvaluationReportById(req, res, next) {
  try {
    res.json({
      success: true,
      data: reportWithValidity(await ownedResource(EvaluationReport, req.params.id, req.user))
    });
  } catch (error) {
    next(error);
  }
}
export async function deleteEvaluationReport(req, res, next) {
  try {
    const result = await EvaluationReport.deleteOne(ownedId(req.params.id, req.user));
    if (!result.deletedCount) throw inputError('Resource not found', 404);
    res.json({
      success: true,
      message: 'Evaluation report removed'
    });
  } catch (error) {
    next(error);
  }
}
