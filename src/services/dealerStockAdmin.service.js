import Dealer from '../models/Dealer.js';
import DealerStock from '../models/DealerStock.js';
import Fertilizer from '../models/Fertilizer.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { runInTransaction } from '../utils/transaction.js';
import { logActivity } from './activity.service.js';

const round = (value) => Number(value.toFixed(2));

// One row per active fertilizer for a dealer; rows without stock show quantity 0.
export async function buildStockRows(dealerId) {
  const [fertilizers, stocks] = await Promise.all([
    Fertilizer.find({ isActive: true }).select('name type unit pricePerUnit').sort({ name: 1 }).lean(),
    DealerStock.find({ dealer: dealerId }).select('fertilizer availableQuantity sellingPrice').lean()
  ]);
  const byFertilizer = new Map(stocks.map((stock) => [String(stock.fertilizer), stock]));

  return fertilizers.map((fertilizer) => {
    const stock = byFertilizer.get(String(fertilizer._id));
    return {
      fertilizer,
      quantity: stock ? stock.availableQuantity : 0,
      sellingPrice: stock?.sellingPrice ?? fertilizer.pricePerUnit,
      hasStock: Boolean(stock)
    };
  });
}

async function loadPair(dealerId, fertilizerId) {
  const [dealer, fertilizer] = await Promise.all([
    Dealer.findById(dealerId).select('shopName').lean(),
    Fertilizer.findById(fertilizerId).select('name isActive').lean()
  ]);
  if (!dealer) throw new ApiError(404, 'Dealer not found');
  if (!fertilizer || !fertilizer.isActive) throw new ApiError(404, 'Fertilizer not found');
  return { dealer, fertilizer };
}

export async function getDealerStockForAdmin(dealerId) {
  const dealer = await Dealer.findById(dealerId).select('_id').lean();
  if (!dealer) throw new ApiError(404, 'Dealer not found');
  return { stock: await buildStockRows(dealer._id) };
}

export async function setDealerStock(dealerId, fertilizerId, payload, adminId) {
  const { dealer, fertilizer } = await loadPair(dealerId, fertilizerId);
  const quantity = round(payload.quantity);

  const result = await runInTransaction(async (session) => {
    const options = session ? { session } : {};
    const existingQuery = DealerStock.findOne({ dealer: dealer._id, fertilizer: fertilizer._id });
    if (session) existingQuery.session(session);
    const existing = await existingQuery;
    const previousQuantity = existing ? existing.availableQuantity : 0;

    const update = { availableQuantity: quantity };
    if (payload.sellingPrice !== undefined) update.sellingPrice = payload.sellingPrice;

    const stock = await DealerStock.findOneAndUpdate(
      { dealer: dealer._id, fertilizer: fertilizer._id },
      { $set: update },
      { upsert: true, returnDocument: 'after', runValidators: true, ...options }
    );

    const change = round(quantity - previousQuantity);
    if (change !== 0) {
      await StockMovement.create(
        [
          {
            scope: 'dealer',
            dealer: dealer._id,
            fertilizer: fertilizer._id,
            type: 'dealer_adjust',
            quantityChange: change,
            previousQuantity,
            newQuantity: quantity,
            referenceType: 'manual',
            performedBy: adminId,
            note: 'Stock set by admin'
          }
        ],
        options
      );
    }
    return stock;
  });

  await logActivity({
    action: 'stock_set',
    targetType: 'stock',
    targetName: `${dealer.shopName} - ${fertilizer.name}`,
    details: String(quantity),
    performedBy: adminId
  });

  return {
    quantity: result.availableQuantity,
    sellingPrice: result.sellingPrice ?? null
  };
}

export async function adjustDealerStock(dealerId, fertilizerId, delta, adminId) {
  const { dealer, fertilizer } = await loadPair(dealerId, fertilizerId);
  const change = round(delta);

  const newQuantity = await runInTransaction(async (session) => {
    const options = session ? { session } : {};
    const existingQuery = DealerStock.findOne({ dealer: dealer._id, fertilizer: fertilizer._id });
    if (session) existingQuery.session(session);
    const existing = await existingQuery;
    const previousQuantity = existing ? existing.availableQuantity : 0;
    const next = round(previousQuantity + change);

    if (next < 0) {
      throw new ApiError(400, 'Stock cannot go below zero', [
        { field: 'delta', message: 'Stock cannot go below zero' }
      ]);
    }

    const updated = await DealerStock.findOneAndUpdate(
      { dealer: dealer._id, fertilizer: fertilizer._id, availableQuantity: previousQuantity },
      { $set: { availableQuantity: next } },
      { upsert: !existing, returnDocument: 'after', runValidators: true, ...options }
    );
    if (!updated) {
      throw new ApiError(409, 'Stock changed at the same time, please try again');
    }

    await StockMovement.create(
      [
        {
          scope: 'dealer',
          dealer: dealer._id,
          fertilizer: fertilizer._id,
          type: 'dealer_adjust',
          quantityChange: change,
          previousQuantity,
          newQuantity: next,
          referenceType: 'manual',
          performedBy: adminId,
          note: 'Stock adjusted by admin'
        }
      ],
      options
    );
    return next;
  });

  await logActivity({
    action: 'stock_adjusted',
    targetType: 'stock',
    targetName: `${dealer.shopName} - ${fertilizer.name}`,
    details: String(change),
    performedBy: adminId
  });

  return { quantity: newQuantity };
}
