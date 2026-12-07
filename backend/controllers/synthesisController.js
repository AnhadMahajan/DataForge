import AuditLog from '../models/AuditLog.js';
import Dataset from '../models/Dataset.js';
import SynthesisJob from '../models/SynthesisJob.js';
import { executeSynthesis } from '../services/synthesisEngine.js';
import { ownedResource, ownedId, ownerFilter } from '../utils/ownedResource.js';
import { inputError, integer } from '../services/inputValidation.js';
export async function runSynthesis(req, res, next) {
  try {
    const {
      datasetId,
      algorithm = 'copula',
      params,
      parameters,
      seed = 42,
      targetCol,
      taskType
    } = req.body;
    let {
      headers,
      data,
      schema
    } = req.body;
    if (datasetId) {
      const ds = await ownedResource(Dataset, datasetId, req.user, '+dataMatrix');
      headers = ds.headers;
      data = ds.dataMatrix;
      schema = ds.columns;
    }
    const start = Date.now();
    const result = await executeSynthesis({
      headers,
      data,
      schema,
      algorithm,
      rowCount: req.body.rowCount ?? req.body.sampleCount ?? 100,
      params: params ?? parameters ?? {},
      seed,
      targetCol,
      taskType
    });
    const job = await SynthesisJob.create({
      name: req.body.name ?? 'Synthesis Job',
      datasetId,
      algorithm,
      rowCount: result.rowCount,
      headers,
      params: params ?? parameters ?? {},
      seed,
      status: 'completed',
      columnSchema: result.schema,
      targetColumn: targetCol,
      taskType,
      metrics: {
        executionTimeMs: Date.now() - start,
        generatedRows: result.rowCount,
        featureCount: headers.length
      },
      resultPreview: result.syntheticData.slice(0, 20),
      syntheticData: result.syntheticData,
      createdBy: req.user._id
    });
    await AuditLog.record({
      req,
      action: 'SYNTHESIS_RUN',
      resourceId: String(job._id),
      details: { algorithm, rowCount: result.rowCount, datasetId: datasetId || null }
    });
    res.status(201).json({
      success: true,
      data: {
        ...result,
        jobId: job._id,
        name: job.name,
        preview: job.resultPreview,
        metrics: job.metrics,
        createdAt: job.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
}
export async function getSynthesisJobs(req, res, next) {
  try {
    const page = integer(Number(req.query.page ?? 1), 'page', 1, 1000000),
      limit = integer(Number(req.query.limit ?? 20), 'limit', 1, 100);
    const query = ownerFilter(req.user);
    const [jobs, total] = await Promise.all([SynthesisJob.find(query).sort({
      createdAt: -1
    }).skip((page - 1) * limit).limit(limit), SynthesisJob.countDocuments(query)]);
    res.json({
      success: true,
      data: jobs,
      count: jobs.length,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    next(error);
  }
}
export async function getSynthesisJobById(req, res, next) {
  try {
    res.json({
      success: true,
      data: await ownedResource(SynthesisJob, req.params.id, req.user, '+syntheticData')
    });
  } catch (error) {
    next(error);
  }
}
export async function deleteSynthesisJob(req, res, next) {
  try {
    const result = await SynthesisJob.deleteOne(ownedId(req.params.id, req.user));
    if (!result.deletedCount) throw inputError('Resource not found', 404);
    res.json({
      success: true,
      message: 'Synthesis job removed'
    });
  } catch (error) {
    next(error);
  }
}
