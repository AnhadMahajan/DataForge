import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema({
  createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
  sourceReportId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  settings: { type: mongoose.Schema.Types.Mixed, required: true },
  columns: [{ _id:false, name:String, dataType:String }]
}, { timestamps:true });
recipeSchema.index({ createdBy:1, sourceReportId:1 }, { unique:true });
export default mongoose.model('ExperimentRecipe', recipeSchema);
