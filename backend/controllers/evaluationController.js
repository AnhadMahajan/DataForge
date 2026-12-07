import AuditLog from '../models/AuditLog.js';
import Dataset from '../models/Dataset.js';
import SynthesisJob from '../models/SynthesisJob.js';
import EvaluationReport from '../models/EvaluationReport.js';
import { auditDatasetFidelity } from '../services/fidelityEngine.js';
import { executeTstrBenchmark } from '../services/tstrEngine.js';
import { ownedId, ownedResource, ownerFilter } from '../utils/ownedResource.js';
import { inputError } from '../services/inputValidation.js';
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
    if (req.body.synthesisJobId || req.body.syntheticJobId || req.body.syntheticData !== undefined) throw inputError('Benchmark generates a new job from a held-out split; existing synthetic jobs cannot be benchmarked');
    let {
      headers,
      realData
    } = req.body;
    if (req.body.datasetId) {
      const ds = await ownedResource(Dataset, req.body.datasetId, req.user, '+dataMatrix');
      headers = ds.headers;
      realData = ds.dataMatrix;
    }
    // Infer transformations and schema from the training partition, never dataset-wide profiles.
    const {
      generated,
      trainRows,
      ...tstr
    } = await executeTstrBenchmark({
      ...req.body,
      headers,
      realData
    });
    const fidelity = await auditDatasetFidelity({
      headers,
      realData: trainRows,
      syntheticData: generated.syntheticData,
      schema: generated.schema
    });
    const job = await SynthesisJob.create({
      name: req.body.title ?? 'Holdout synthesis',
      datasetId: req.body.datasetId,
      algorithm: generated.algorithm,
      headers,
      rowCount: generated.rowCount,
      params: req.body.params ?? {},
      seed: generated.seed,
      columnSchema: generated.schema,
      targetColumn: req.body.targetCol,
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
        title: req.body.title ?? 'Exploratory holdout benchmark',
        datasetId: req.body.datasetId,
        synthesisJobId: job._id,
        targetColumn: req.body.targetCol,
        modelType: 'knn',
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
    const reports = await EvaluationReport.find(ownerFilter(req.user)).sort({
      createdAt: -1
    }).limit(50);
    res.json({
      success: true,
      count: reports.length,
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
