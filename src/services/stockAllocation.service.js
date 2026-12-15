import Dealer from '../models/Dealer.js';
import Fertilizer from '../models/Fertilizer.js';
import DealerStock from '../models/DealerStock.js';
import StockAllocation from '../models/StockAllocation.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { runInTransaction } from '../utils/transaction.js';

export async function allocateStock(payload, adminId) {
  const { dealerId, fertilizerId, quantity, note } = payload;

  const result = await runInTransaction(async (session) => {
    const options = session ? { session } : {};

    const dealerQuery = Dealer.findById(dealerId);
    if (session) dealerQuery.session(session);
    const dealer = await dealerQuery;

    if (!dealer) {
      throw new ApiError(404, 'Dealer not found');
    }
    if (dealer.approvalStatus !== 'approved') {
      throw new ApiError(400, 'Only approved dealers can receive stock allocation');
    }

    const fertilizerQuery = Fertilizer.findById(fertilizerId);
    if (session) fertilizerQuery.session(session);
    const fertilizer = await fertilizerQuery;

    if (!fertilizer) {
      throw new ApiError(404, 'Fertilizer not found');
    }
    if (!fertilizer.isActive) {
      throw new ApiError(400, 'Fertilizer is not active');
    }
    if (fertilizer.centralStock < quantity) {
      throw new ApiError(400, 'Insufficient central stock');
    }

    const previousCentralStock = fertilizer.centralStock;
    const updatedFertilizer = await Fertilizer.findOneAndUpdate(
      { _id: fertilizer._id, centralStock: { $gte: quantity } },
      { $inc: { centralStock: -quantity }, updatedBy: adminId },
      { returnDocument: 'after', runValidators: true, ...options }
    );

    if (!updatedFertilizer) {
      throw new ApiError(400, 'Insufficient central stock');
    }

    const stockQuery = DealerStock.findOne({
      dealer: dealer._id,
      fertilizer: fertilizer._id
    });
    if (session) stockQuery.session(session);
    const existingStock = await stockQuery;
    const previousDealerStock = existingStock ? existingStock.availableQuantity : 0;

    const updatedStock = await DealerStock.findOneAndUpdate(
      { dealer: dealer._id, fertilizer: fertilizer._id },
      { $inc: { availableQuantity: quantity } },
      { returnDocument: 'after', upsert: true, runValidators: true, ...options }
    );

    const [allocation] = await StockAllocation.create(
      [
        {
          dealer: dealer._id,
          fertilizer: fertilizer._id,
          quantity,
          allocatedBy: adminId,
          note
        }
      ],
      options
    );

    await StockMovement.create(
      [
        {
          scope: 'central',
          fertilizer: fertilizer._id,
          type: 'allocation',
          quantityChange: -quantity,
          previousQuantity: previousCentralStock,
          newQuantity: updatedFertilizer.centralStock,
          referenceType: 'stock_allocation',
          referenceId: allocation._id,
          performedBy: adminId,
          note
        },
        {
          scope: 'dealer',
          dealer: dealer._id,
          fertilizer: fertilizer._id,
          type: 'allocation',
          quantityChange: quantity,
          previousQuantity: previousDealerStock,
          newQuantity: updatedStock.availableQuantity,
          referenceType: 'stock_allocation',
          referenceId: allocation._id,
          performedBy: adminId,
          note
        }
      ],
      { ...options, ordered: true }
    );

    return {
      allocation,
      centralStock: updatedFertilizer.centralStock,
      dealerStock: updatedStock.availableQuantity
    };
  });

  return {
    allocation: result.allocation.toJSON(),
    centralStock: result.centralStock,
    dealerStock: result.dealerStock
  };
}

export async function listAllocations(query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.dealerId) filter.dealer = query.dealerId;
  if (query.fertilizerId) filter.fertilizer = query.fertilizerId;

  const [allocations, total] = await Promise.all([
    StockAllocation.find(filter)
      .select('-__v')
      .populate({
        path: 'dealer',
        select: 'shopName approvalStatus',
        populate: { path: 'user', select: 'name phone' }
      })
      .populate('fertilizer', 'name type unit')
      .populate('allocatedBy', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockAllocation.countDocuments(filter)
  ]);

  return {
    allocations,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}
