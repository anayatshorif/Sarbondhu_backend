import mongoose from 'mongoose';
import Counter from '../models/Counter.js';
import Dealer from '../models/Dealer.js';
import DealerStock from '../models/DealerStock.js';
import Fertilizer from '../models/Fertilizer.js';
import Sale from '../models/Sale.js';
import StockMovement from '../models/StockMovement.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { runInTransaction } from '../utils/transaction.js';
import { logActivity } from './activity.service.js';
import { buildStockRows } from './dealerStockAdmin.service.js';

const round = (value) => Number(value.toFixed(2));

export async function nextInvoiceNo(session) {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'invoice' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', ...(session ? { session } : {}) }
  );
  return `SB-${String(counter.seq).padStart(4, '0')}`;
}

export async function findApprovedDealer(userId) {
  const dealer = await Dealer.findOne({ user: userId }).select('shopName approvalStatus').lean();
  if (!dealer) throw new ApiError(404, 'Dealer profile not found');
  return dealer;
}

function insufficient(index) {
  return new ApiError(400, 'Insufficient available stock', [
    { field: `items[${index}].quantity`, message: 'Insufficient available stock' }
  ]);
}

export async function createInvoice(userId, payload) {
  const dealer = await findApprovedDealer(userId);
  if (dealer.approvalStatus !== 'approved') {
    throw new ApiError(403, 'Only approved dealers can record sales');
  }

  const items = payload.items.map((item) => ({
    fertilizerId: String(item.fertilizerId),
    quantity: round(Number(item.quantity))
  }));

  // Check every line before writing anything.
  const fertilizerIds = items.map((item) => item.fertilizerId);
  const [fertilizers, stocks] = await Promise.all([
    Fertilizer.find({ _id: { $in: fertilizerIds } }).select('name unit pricePerUnit isActive').lean(),
    DealerStock.find({ dealer: dealer._id, fertilizer: { $in: fertilizerIds } }).lean()
  ]);
  const fertilizerById = new Map(fertilizers.map((f) => [String(f._id), f]));
  const stockByFertilizer = new Map(stocks.map((s) => [String(s.fertilizer), s]));

  const lines = items.map((item, index) => {
    const fertilizer = fertilizerById.get(item.fertilizerId);
    if (!fertilizer || !fertilizer.isActive) {
      throw new ApiError(404, 'Fertilizer not found', [
        { field: `items[${index}].fertilizerId`, message: 'Fertilizer not found' }
      ]);
    }
    const stock = stockByFertilizer.get(item.fertilizerId);
    if (!stock || stock.availableQuantity < item.quantity) throw insufficient(index);
    const unitPrice = stock.sellingPrice ?? fertilizer.pricePerUnit;
    return {
      index,
      fertilizer,
      quantity: item.quantity,
      unitPrice,
      totalPrice: round(unitPrice * item.quantity)
    };
  });

  const soldAt = new Date();
  const buyerName = payload.buyerName ? payload.buyerName.trim() : undefined;
  const buyerPhone = payload.buyerPhone ? payload.buyerPhone.trim() : undefined;

  const invoiceNo = await runInTransaction(async (session) => {
    const options = session ? { session } : {};
    const applied = [];

    try {
      const number = await nextInvoiceNo(session);

      for (const line of lines) {
        const updated = await DealerStock.findOneAndUpdate(
          { dealer: dealer._id, fertilizer: line.fertilizer._id, availableQuantity: { $gte: line.quantity } },
          { $inc: { availableQuantity: -line.quantity } },
          { returnDocument: 'after', runValidators: true, ...options }
        );
        if (!updated) throw insufficient(line.index);
        applied.push(line);
        line.previousQuantity = round(updated.availableQuantity + line.quantity);
        line.newQuantity = updated.availableQuantity;
      }

      const sales = await Sale.create(
        lines.map((line) => ({
          dealer: dealer._id,
          fertilizer: line.fertilizer._id,
          invoiceNo: number,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          totalPrice: line.totalPrice,
          buyerName,
          buyerPhone,
          soldAt,
          recordedBy: userId
        })),
        { ordered: true, ...options }
      );

      await StockMovement.create(
        lines.map((line, i) => ({
          scope: 'dealer',
          dealer: dealer._id,
          fertilizer: line.fertilizer._id,
          type: 'sale',
          quantityChange: -line.quantity,
          previousQuantity: line.previousQuantity,
          newQuantity: line.newQuantity,
          referenceType: 'sale',
          referenceId: sales[i]._id,
          performedBy: userId,
          note: `Invoice ${number}`
        })),
        { ordered: true, ...options }
      );

      return number;
    } catch (error) {
      // Without transactions, put back any stock already taken.
      if (!session) {
        for (const line of applied) {
          await DealerStock.updateOne(
            { dealer: dealer._id, fertilizer: line.fertilizer._id },
            { $inc: { availableQuantity: line.quantity } }
          );
        }
      }
      throw error;
    }
  });

  await logActivity({
    action: 'sale_created',
    targetType: 'sale',
    targetName: invoiceNo,
    details: dealer.shopName,
    performedBy: userId
  });

  return {
    invoice: {
      invoiceNo,
      buyerName: buyerName || null,
      buyerPhone: buyerPhone || null,
      soldAt,
      total: round(lines.reduce((sum, line) => sum + line.totalPrice, 0)),
      items: lines.map((line) => ({
        fertilizer: { _id: line.fertilizer._id, name: line.fertilizer.name, unit: line.fertilizer.unit },
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        totalPrice: line.totalPrice
      }))
    }
  };
}

// Sales of one dealer grouped by invoice number, newest first.
export async function findInvoices(dealerId, { skip = 0, limit = 20 } = {}) {
  const [result] = await Sale.aggregate([
    { $match: { dealer: new mongoose.Types.ObjectId(String(dealerId)), invoiceNo: { $type: 'string' } } },
    { $sort: { soldAt: -1, _id: 1 } },
    {
      $group: {
        _id: '$invoiceNo',
        soldAt: { $first: '$soldAt' },
        buyerName: { $first: '$buyerName' },
        buyerPhone: { $first: '$buyerPhone' },
        total: { $sum: '$totalPrice' },
        items: {
          $push: {
            fertilizer: '$fertilizer',
            quantity: '$quantity',
            unitPrice: '$unitPrice',
            totalPrice: '$totalPrice'
          }
        }
      }
    },
    { $sort: { soldAt: -1, _id: -1 } },
    { $facet: { rows: [{ $skip: skip }, { $limit: limit }], count: [{ $count: 'total' }] } }
  ]);

  const rows = result.rows;
  const ids = [...new Set(rows.flatMap((row) => row.items.map((item) => String(item.fertilizer))))];
  const fertilizers = await Fertilizer.find({ _id: { $in: ids } }).select('name unit').lean();
  const byId = new Map(fertilizers.map((f) => [String(f._id), f]));

  const invoices = rows.map((row) => ({
    invoiceNo: row._id,
    buyerName: row.buyerName || null,
    buyerPhone: row.buyerPhone || null,
    soldAt: row.soldAt,
    total: round(row.total),
    items: row.items.map((item) => {
      const fertilizer = byId.get(String(item.fertilizer));
      return {
        fertilizer: {
          _id: item.fertilizer,
          name: fertilizer ? fertilizer.name : null,
          unit: fertilizer ? fertilizer.unit : null
        },
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      };
    })
  }));

  return { invoices, total: result.count[0]?.total || 0 };
}

export async function listInvoices(userId, query = {}) {
  const dealer = await findApprovedDealer(userId);
  const { page, limit, skip } = getPagination(query);
  const { invoices, total } = await findInvoices(dealer._id, { skip, limit });
  return { invoices, pagination: buildPaginationMeta({ total, page, limit }) };
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000; // Bangladesh is UTC+6 all year

function dhakaStartOf(unit, now = new Date()) {
  const local = new Date(now.getTime() + DHAKA_OFFSET_MS);
  const start = unit === 'month'
    ? Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1)
    : Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return new Date(start - DHAKA_OFFSET_MS);
}

// An invoice counts once; an old single-line sale without invoiceNo counts on its own.
async function salesSummary(dealerId, since) {
  const [row] = await Sale.aggregate([
    { $match: { dealer: dealerId, soldAt: { $gte: since } } },
    {
      $group: {
        _id: { $ifNull: ['$invoiceNo', { $toString: '$_id' }] },
        total: { $sum: '$totalPrice' }
      }
    },
    { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } } }
  ]);
  return { count: row?.count || 0, revenue: round(row?.revenue || 0) };
}

export async function getDealerDashboard(userId) {
  const dealer = await findApprovedDealer(userId);
  const [today, month, stock, recent] = await Promise.all([
    salesSummary(dealer._id, dhakaStartOf('day')),
    salesSummary(dealer._id, dhakaStartOf('month')),
    buildStockRows(dealer._id),
    findInvoices(dealer._id, { skip: 0, limit: 5 })
  ]);
  return { today, month, stock, recentInvoices: recent.invoices };
}
