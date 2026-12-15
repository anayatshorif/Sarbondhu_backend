import Dealer from '../models/Dealer.js';
import Fertilizer from '../models/Fertilizer.js';
import DealerStock from '../models/DealerStock.js';
import Sale from '../models/Sale.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { runInTransaction } from '../utils/transaction.js';

export async function recordSale(userId, payload) {
  const result = await runInTransaction(async (session) => {
    const options = session ? { session } : {};

    const dealerQuery = Dealer.findOne({ user: userId });
    if (session) dealerQuery.session(session);
    const dealer = await dealerQuery;

    if (!dealer) {
      throw new ApiError(404, 'Dealer profile not found');
    }
    if (dealer.approvalStatus !== 'approved') {
      throw new ApiError(403, 'Only approved dealers can record sales');
    }

    const fertilizerQuery = Fertilizer.findById(payload.fertilizerId);
    if (session) fertilizerQuery.session(session);
    const fertilizer = await fertilizerQuery;

    if (!fertilizer) {
      throw new ApiError(404, 'Fertilizer not found');
    }
    if (!fertilizer.isActive) {
      throw new ApiError(400, 'Fertilizer is not active');
    }

    const stockQuery = DealerStock.findOne({
      dealer: dealer._id,
      fertilizer: fertilizer._id
    });
    if (session) stockQuery.session(session);
    const stock = await stockQuery;

    if (!stock || stock.availableQuantity < payload.quantity) {
      throw new ApiError(400, 'Insufficient available stock');
    }

    const previousQuantity = stock.availableQuantity;

    const updatedStock = await DealerStock.findOneAndUpdate(
      { _id: stock._id, availableQuantity: { $gte: payload.quantity } },
      { $inc: { availableQuantity: -payload.quantity } },
      { returnDocument: 'after', runValidators: true, ...options }
    );

    if (!updatedStock) {
      throw new ApiError(400, 'Insufficient available stock');
    }

    const unitPrice = payload.unitPrice !== undefined ? payload.unitPrice : fertilizer.pricePerUnit;
    const totalPrice = Number((unitPrice * payload.quantity).toFixed(2));

    const [sale] = await Sale.create(
      [
        {
          dealer: dealer._id,
          fertilizer: fertilizer._id,
          quantity: payload.quantity,
          unitPrice,
          totalPrice,
          buyerName: payload.buyerName ? payload.buyerName.trim() : undefined,
          buyerPhone: payload.buyerPhone ? payload.buyerPhone.trim() : undefined,
          soldAt: payload.soldAt || new Date(),
          recordedBy: userId
        }
      ],
      options
    );

    await StockMovement.create(
      [
        {
          scope: 'dealer',
          dealer: dealer._id,
          fertilizer: fertilizer._id,
          type: 'sale',
          quantityChange: -payload.quantity,
          previousQuantity,
          newQuantity: updatedStock.availableQuantity,
          referenceType: 'sale',
          referenceId: sale._id,
          performedBy: userId,
          note: payload.buyerName ? `Sale to ${payload.buyerName.trim()}` : undefined
        }
      ],
      options
    );

    return { sale, remainingStock: updatedStock.availableQuantity };
  });

  return {
    sale: result.sale.toJSON(),
    remainingStock: result.remainingStock
  };
}

export async function listDealerSales(userId, query = {}) {
  const dealer = await Dealer.findOne({ user: userId }).select('_id').lean();
  if (!dealer) {
    throw new ApiError(404, 'Dealer profile not found');
  }

  const { page, limit, skip } = getPagination(query);
  const filter = { dealer: dealer._id };

  if (query.fertilizerId) filter.fertilizer = query.fertilizerId;
  if (query.from || query.to) {
    filter.soldAt = {};
    if (query.from) filter.soldAt.$gte = query.from;
    if (query.to) filter.soldAt.$lte = query.to;
  }

  const [sales, total] = await Promise.all([
    Sale.find(filter)
      .select('-__v')
      .populate('fertilizer', 'name brand type unit')
      .sort({ soldAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Sale.countDocuments(filter)
  ]);

  return {
    sales,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}
