import StockMovement from '../models/StockMovement.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function listStockMovements(query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.scope) filter.scope = query.scope;
  if (query.type) filter.type = query.type;
  if (query.dealerId) filter.dealer = query.dealerId;
  if (query.fertilizerId) filter.fertilizer = query.fertilizerId;

  if (query.from || query.to) {
    filter.createdAt = {};
    const from = toDate(query.from);
    const to = toDate(query.to);
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lte = to;
  }

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .select('-__v')
      .populate({
        path: 'dealer',
        select: 'shopName',
        populate: { path: 'user', select: 'name phone' }
      })
      .populate('fertilizer', 'name brand type unit')
      .populate('performedBy', 'name phone role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockMovement.countDocuments(filter)
  ]);

  return {
    movements,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}
