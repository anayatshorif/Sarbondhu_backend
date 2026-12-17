import Fertilizer from '../models/Fertilizer.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';
import { runInTransaction } from '../utils/transaction.js';
import { logActivity } from './activity.service.js';

const nutrientFields = ['nitrogen', 'phosphorus', 'potassium', 'sulfur', 'zinc'];

function buildFertilizerFields(payload) {
  const fields = {};

  if (payload.name !== undefined) fields.name = payload.name.trim();
  if (payload.brand !== undefined) fields.brand = payload.brand.trim();
  if (payload.type !== undefined) fields.type = payload.type;
  if (payload.description !== undefined) fields.description = payload.description.trim();
  if (payload.category !== undefined) fields.category = payload.category ? payload.category.trim() : '';
  if (payload.npkRatio !== undefined) fields.npkRatio = payload.npkRatio ? payload.npkRatio.trim() : '';
  if (payload.usage !== undefined) fields.usage = payload.usage ? payload.usage.trim() : '';
  if (payload.recommendedCrops !== undefined) {
    fields.recommendedCrops = (payload.recommendedCrops || []).map((crop) => crop.trim()).filter(Boolean);
  }
  if (payload.unit !== undefined) fields.unit = payload.unit;
  if (payload.pricePerUnit !== undefined) fields.pricePerUnit = payload.pricePerUnit;
  if (payload.isActive !== undefined) fields.isActive = payload.isActive;

  if (payload.nutrientComposition !== undefined) {
    const composition = {};
    for (const field of nutrientFields) {
      if (payload.nutrientComposition[field] !== undefined) {
        composition[field] = payload.nutrientComposition[field];
      }
    }
    fields.nutrientComposition = composition;
  }

  return fields;
}

export async function createFertilizer(payload, adminId) {
  const fields = buildFertilizerFields(payload);
  const initialStock = payload.centralStock !== undefined ? payload.centralStock : 0;

  const fertilizer = await runInTransaction(async (session) => {
    const options = session ? { session } : {};
    const [created] = await Fertilizer.create(
      [{ ...fields, centralStock: initialStock, createdBy: adminId }],
      options
    );

    if (initialStock > 0) {
      await StockMovement.create(
        [
          {
            scope: 'central',
            fertilizer: created._id,
            type: 'central_add',
            quantityChange: initialStock,
            previousQuantity: 0,
            newQuantity: initialStock,
            referenceType: 'manual',
            performedBy: adminId,
            note: 'Initial central stock'
          }
        ],
        options
      );
    }

    return created;
  });

  await logActivity({
    action: 'fertilizer_created',
    targetType: 'fertilizer',
    targetName: fertilizer.name,
    performedBy: adminId
  });

  return { fertilizer: fertilizer.toJSON() };
}

export async function listFertilizers(query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { brand: regex }];
  }
  if (query.type) filter.type = query.type;
  if (query.isActive !== undefined) filter.isActive = Boolean(query.isActive);

  const [fertilizers, total] = await Promise.all([
    Fertilizer.find(filter).select('-__v').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Fertilizer.countDocuments(filter)
  ]);

  return {
    fertilizers,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}

export async function getFertilizerById(id) {
  const fertilizer = await Fertilizer.findById(id).select('-__v').lean();
  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }
  return { fertilizer };
}

export async function updateFertilizer(id, payload, adminId) {
  const fertilizer = await Fertilizer.findById(id);
  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }

  const fields = buildFertilizerFields(payload);
  delete fields.nutrientComposition;
  Object.assign(fertilizer, fields);

  if (payload.nutrientComposition !== undefined) {
    for (const field of nutrientFields) {
      if (payload.nutrientComposition[field] !== undefined) {
        fertilizer.nutrientComposition[field] = payload.nutrientComposition[field];
      }
    }
    fertilizer.markModified('nutrientComposition');
  }

  fertilizer.updatedBy = adminId;
  await fertilizer.save();

  await logActivity({
    action: 'fertilizer_updated',
    targetType: 'fertilizer',
    targetName: fertilizer.name,
    performedBy: adminId
  });

  return { fertilizer: fertilizer.toJSON() };
}

export async function deactivateFertilizer(id, adminId) {
  const fertilizer = await Fertilizer.findByIdAndUpdate(
    id,
    { isActive: false, updatedBy: adminId },
    { returnDocument: 'after', runValidators: true }
  );

  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }

  await logActivity({
    action: 'fertilizer_deactivated',
    targetType: 'fertilizer',
    targetName: fertilizer.name,
    performedBy: adminId
  });

  return { fertilizer: fertilizer.toJSON() };
}

export async function adjustCentralStock(id, payload, adminId) {
  const delta = payload.action === 'add' ? payload.quantity : -payload.quantity;

  const result = await runInTransaction(async (session) => {
    const options = session ? { session } : {};

    const fertilizerQuery = Fertilizer.findById(id);
    if (session) fertilizerQuery.session(session);
    const fertilizer = await fertilizerQuery;

    if (!fertilizer) {
      throw new ApiError(404, 'Fertilizer not found');
    }

    const previousQuantity = fertilizer.centralStock;
    const newQuantity = previousQuantity + delta;

    if (newQuantity < 0) {
      throw new ApiError(400, 'Insufficient central stock');
    }

    const updated = await Fertilizer.findOneAndUpdate(
      { _id: fertilizer._id, centralStock: previousQuantity },
      { $inc: { centralStock: delta }, updatedBy: adminId },
      { returnDocument: 'after', runValidators: true, ...options }
    );

    if (!updated) {
      throw new ApiError(409, 'Central stock changed concurrently, please retry');
    }

    const [movement] = await StockMovement.create(
      [
        {
          scope: 'central',
          fertilizer: fertilizer._id,
          type: payload.action === 'add' ? 'central_add' : 'central_adjust',
          quantityChange: delta,
          previousQuantity,
          newQuantity: updated.centralStock,
          referenceType: 'manual',
          performedBy: adminId,
          note: payload.note
        }
      ],
      options
    );

    return { fertilizer: updated, movement };
  });

  return {
    fertilizer: result.fertilizer.toJSON(),
    movement: result.movement.toJSON()
  };
}
