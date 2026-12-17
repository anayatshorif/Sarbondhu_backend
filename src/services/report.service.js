import mongoose from 'mongoose';
import User from '../models/User.js';
import Dealer from '../models/Dealer.js';
import Fertilizer from '../models/Fertilizer.js';
import DealerStock from '../models/DealerStock.js';
import Sale from '../models/Sale.js';

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildDateMatch(field, from, to) {
  const range = {};
  const fromDate = toDate(from);
  const toDateValue = toDate(to);
  if (fromDate) range.$gte = fromDate;
  if (toDateValue) range.$lte = toDateValue;
  return Object.keys(range).length ? { [field]: range } : {};
}

function toObjectId(value) {
  return new mongoose.Types.ObjectId(value);
}

const LOW_STOCK_THRESHOLD = 100;

export async function getDashboard(query = {}) {
  const dateMatch = buildDateMatch('soldAt', query.from, query.to);

  const [
    totalFertilizers,
    totalDealers,
    approvedDealers,
    pendingDealers,
    totalFarmers,
    activeDealerAgg,
    lowStockRows,
    centralStockAgg,
    dealerStockAgg,
    salesAgg
  ] = await Promise.all([
    Fertilizer.countDocuments({ isActive: true }),
    Dealer.countDocuments(),
    Dealer.countDocuments({ approvalStatus: 'approved' }),
    Dealer.countDocuments({ approvalStatus: 'pending' }),
    User.countDocuments({ role: 'farmer', isActive: true }),
    Dealer.aggregate([
      { $match: { approvalStatus: 'approved' } },
      { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $match: { 'user.isActive': true } },
      { $count: 'count' }
    ]),
    DealerStock.aggregate([
      { $match: { availableQuantity: { $lt: LOW_STOCK_THRESHOLD } } },
      { $lookup: { from: 'fertilizers', localField: 'fertilizer', foreignField: '_id', as: 'fertilizer' } },
      { $unwind: '$fertilizer' },
      { $match: { 'fertilizer.isActive': true } },
      { $lookup: { from: 'dealers', localField: 'dealer', foreignField: '_id', as: 'dealer' } },
      { $unwind: '$dealer' },
      { $sort: { availableQuantity: 1 } },
      { $limit: 20 },
      {
        $project: {
          _id: 0,
          quantity: '$availableQuantity',
          dealer: { _id: '$dealer._id', shopName: '$dealer.shopName' },
          fertilizer: { _id: '$fertilizer._id', name: '$fertilizer.name', unit: '$fertilizer.unit' }
        }
      }
    ]),
    Fertilizer.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, totalCentralStock: { $sum: '$centralStock' } } }
    ]),
    DealerStock.aggregate([
      { $group: { _id: null, totalDealerStock: { $sum: '$availableQuantity' } } }
    ]),
    Sale.aggregate([
      ...(Object.keys(dateMatch).length ? [{ $match: dateMatch }] : []),
      {
        $group: {
          _id: null,
          totalSalesCount: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalPrice' }
        }
      }
    ])
  ]);

  const centralStock = centralStockAgg[0]?.totalCentralStock || 0;
  const dealerStock = dealerStockAgg[0]?.totalDealerStock || 0;
  const sales = salesAgg[0] || { totalSalesCount: 0, totalQuantity: 0, totalRevenue: 0 };

  return {
    counts: {
      activeFertilizers: totalFertilizers,
      dealers: totalDealers,
      approvedDealers,
      pendingDealers,
      farmers: totalFarmers,
      activeDealers: activeDealerAgg[0]?.count || 0
    },
    lowStock: lowStockRows,
    stock: {
      totalCentralStock: centralStock,
      totalDealerStock: dealerStock
    },
    sales: {
      totalSalesCount: sales.totalSalesCount,
      totalQuantity: sales.totalQuantity,
      totalRevenue: sales.totalRevenue,
      averageSaleValue:
        sales.totalSalesCount > 0
          ? Number((sales.totalRevenue / sales.totalSalesCount).toFixed(2))
          : 0
    }
  };
}

export async function getSalesReport(query = {}) {
  const match = { ...buildDateMatch('soldAt', query.from, query.to) };

  if (query.dealerId) match.dealer = toObjectId(query.dealerId);
  if (query.fertilizerId) match.fertilizer = toObjectId(query.fertilizerId);

  const hasMatch = Object.keys(match).length > 0;
  const matchStages = hasMatch ? [{ $match: match }] : [];

  const [summaryAgg, byFertilizer, byDealer, dailyTrend] = await Promise.all([
    Sale.aggregate([
      ...matchStages,
      {
        $group: {
          _id: null,
          totalSalesCount: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalPrice' }
        }
      }
    ]),
    Sale.aggregate([
      ...matchStages,
      {
        $group: {
          _id: '$fertilizer',
          salesCount: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalPrice' }
        }
      },
      {
        $lookup: {
          from: 'fertilizers',
          localField: '_id',
          foreignField: '_id',
          as: 'fertilizer'
        }
      },
      { $unwind: { path: '$fertilizer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          fertilizerId: '$_id',
          name: '$fertilizer.name',
          brand: '$fertilizer.brand',
          type: '$fertilizer.type',
          unit: '$fertilizer.unit',
          salesCount: 1,
          totalQuantity: 1,
          totalRevenue: 1
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]),
    Sale.aggregate([
      ...matchStages,
      {
        $group: {
          _id: '$dealer',
          salesCount: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalPrice' }
        }
      },
      {
        $lookup: {
          from: 'dealers',
          localField: '_id',
          foreignField: '_id',
          as: 'dealer'
        }
      },
      { $unwind: { path: '$dealer', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'dealer.user',
          foreignField: '_id',
          as: 'dealerUser'
        }
      },
      { $unwind: { path: '$dealerUser', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          dealerId: '$_id',
          shopName: '$dealer.shopName',
          ownerName: '$dealerUser.name',
          phone: '$dealerUser.phone',
          salesCount: 1,
          totalQuantity: 1,
          totalRevenue: 1
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]),
    Sale.aggregate([
      ...matchStages,
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$soldAt' } },
          salesCount: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalPrice' }
        }
      },
      {
        $project: {
          _id: 0,
          date: '$_id',
          salesCount: 1,
          totalQuantity: 1,
          totalRevenue: 1
        }
      },
      { $sort: { date: 1 } }
    ])
  ]);

  const summaryAggResult = summaryAgg[0] || {
    totalSalesCount: 0,
    totalQuantity: 0,
    totalRevenue: 0
  };

  return {
    summary: {
      totalSalesCount: summaryAggResult.totalSalesCount,
      totalQuantity: summaryAggResult.totalQuantity,
      totalRevenue: summaryAggResult.totalRevenue,
      averageSaleValue:
        summaryAggResult.totalSalesCount > 0
          ? Number((summaryAggResult.totalRevenue / summaryAggResult.totalSalesCount).toFixed(2))
          : 0
    },
    byFertilizer,
    byDealer,
    dailyTrend
  };
}

export async function getStockReport(query = {}) {
  const centralFilter = {};
  const dealerStockFilter = {};

  if (query.fertilizerId) {
    centralFilter._id = query.fertilizerId;
    dealerStockFilter.fertilizer = query.fertilizerId;
  }
  if (query.dealerId) {
    dealerStockFilter.dealer = query.dealerId;
  }

  const [centralStock, dealerStock] = await Promise.all([
    Fertilizer.find(centralFilter)
      .select('name brand type unit pricePerUnit centralStock isActive')
      .sort({ name: 1 })
      .lean(),
    DealerStock.find(dealerStockFilter)
      .select('dealer fertilizer availableQuantity')
      .populate('dealer', 'shopName approvalStatus')
      .populate('fertilizer', 'name brand type unit')
      .sort({ availableQuantity: -1 })
      .lean()
  ]);

  const totalCentralStock = centralStock.reduce((sum, item) => sum + item.centralStock, 0);
  const totalDealerStock = dealerStock.reduce((sum, item) => sum + item.availableQuantity, 0);

  return {
    summary: {
      totalCentralStock,
      totalDealerStock,
      activeFertilizers: centralStock.filter((item) => item.isActive).length
    },
    centralStock,
    dealerStock
  };
}

export async function getDealerActivityReport(query = {}) {
  const dealerFilter = {};
  if (query.approvalStatus) dealerFilter.approvalStatus = query.approvalStatus;
  if (query.dealerId) dealerFilter._id = query.dealerId;

  const dealers = await Dealer.find(dealerFilter)
    .select('shopName approvalStatus user')
    .populate('user', 'name phone email')
    .lean();

  const dealerIds = dealers.map((dealer) => dealer._id);
  const dateMatch = buildDateMatch('soldAt', query.from, query.to);

  let salesStats = [];
  let stockStats = [];

  if (dealerIds.length) {
    [salesStats, stockStats] = await Promise.all([
      Sale.aggregate([
        {
          $match: {
            dealer: { $in: dealerIds },
            ...dateMatch
          }
        },
        {
          $group: {
            _id: '$dealer',
            totalSales: { $sum: 1 },
            totalQuantitySold: { $sum: '$quantity' },
            totalRevenue: { $sum: '$totalPrice' },
            lastSaleAt: { $max: '$soldAt' }
          }
        }
      ]),
      DealerStock.aggregate([
        { $match: { dealer: { $in: dealerIds } } },
        {
          $group: {
            _id: '$dealer',
            currentStock: { $sum: '$availableQuantity' }
          }
        }
      ])
    ]);
  }

  const salesMap = new Map(salesStats.map((item) => [String(item._id), item]));
  const stockMap = new Map(stockStats.map((item) => [String(item._id), item.currentStock]));

  const rows = dealers
    .map((dealer) => {
      const key = String(dealer._id);
      const sales = salesMap.get(key);
      return {
        dealerId: dealer._id,
        shopName: dealer.shopName,
        ownerName: dealer.user?.name,
        phone: dealer.user?.phone,
        email: dealer.user?.email,
        approvalStatus: dealer.approvalStatus,
        totalSales: sales?.totalSales || 0,
        totalQuantitySold: sales?.totalQuantitySold || 0,
        totalRevenue: sales?.totalRevenue || 0,
        currentStock: stockMap.get(key) || 0,
        lastSaleAt: sales?.lastSaleAt || null
      };
    })
    .sort((a, b) => b.totalRevenue - a.totalRevenue);

  return {
    summary: {
      totalDealers: rows.length,
      totalSales: rows.reduce((sum, row) => sum + row.totalSales, 0),
      totalQuantitySold: rows.reduce((sum, row) => sum + row.totalQuantitySold, 0),
      totalRevenue: rows.reduce((sum, row) => sum + row.totalRevenue, 0)
    },
    dealers: rows
  };
}
