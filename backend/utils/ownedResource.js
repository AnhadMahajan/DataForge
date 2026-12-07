import mongoose from 'mongoose';
import { inputError } from '../services/inputValidation.js';
export function ownerFilter(user) {
  if (!user?._id) throw inputError('Authentication required', 401);
  return {
    createdBy: user._id
  };
}
export function ownedId(id, user) {
  if (!mongoose.isObjectIdOrHexString(id)) throw inputError('Resource not found', 404);
  return {
    _id: id,
    ...ownerFilter(user)
  };
}
export async function ownedResource(Model, id, user, fields = '') {
  const doc = await Model.findOne(ownedId(id, user)).select(fields).lean();
  if (!doc) throw inputError('Resource not found', 404);
  return doc;
}
