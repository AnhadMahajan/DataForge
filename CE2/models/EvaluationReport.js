/**
 * DataForge — EvaluationReport Model
 * Architecture: MVC Model Layer (Assigned to: Person 1 / Lead Architect)
 */

import mongoose from 'mongoose';

const evaluationReportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    datasetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dataset',
      default: null,
    },
    synthesisJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SynthesisJob',
      default: null,
    },
    targetColumn: {
      type: String,
      required: [true, 'Target column for TSTR benchmark is required'],
    },
    modelType: {
      type: String,
      enum: ['knn','decision_tree'],
      default: 'knn',
    },
    fidelity: mongoose.Schema.Types.Mixed,
    tstrBenchmark: mongoose.Schema.Types.Mixed,
    provenance: mongoose.Schema.Types.Mixed,
    referenceReportId: { type: mongoose.Schema.Types.ObjectId, ref:'EvaluationReport' },
    runs: {
      type: Number,
      default: 1,
    },
    trainTestSplit: {
      type: Number,
      default: 0.8,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

evaluationReportSchema.index({ createdAt: -1 });
evaluationReportSchema.index({ createdBy: 1, createdAt: -1, _id: -1 });
evaluationReportSchema.index({ datasetId: 1 });
evaluationReportSchema.index({ 'tstrBenchmark.verdict': 1 });

const EvaluationReport = mongoose.model('EvaluationReport', evaluationReportSchema);

export default EvaluationReport;
