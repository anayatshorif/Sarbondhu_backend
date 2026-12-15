import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import User from '../models/User.js';
import Dealer from '../models/Dealer.js';
import Fertilizer from '../models/Fertilizer.js';
import DealerStock from '../models/DealerStock.js';
import Sale from '../models/Sale.js';
import StockAllocation from '../models/StockAllocation.js';
import StockMovement from '../models/StockMovement.js';
import CropRecommendation from '../models/CropRecommendation.js';
import * as fertilizerService from '../services/fertilizer.service.js';
import * as dealerService from '../services/dealer.service.js';
import * as allocationService from '../services/stockAllocation.service.js';
import * as saleService from '../services/sale.service.js';

const MOCK_BRAND = 'SarBondhu Mock';
const MOCK_DEALER_PASSWORD = 'Dealer@123';
const MOCK_USER_EMAIL_DOMAIN = 'mock.sarbondu.local';

const MOCK_FERTILIZERS = [
  {
    name: 'Mock Urea',
    type: 'Urea',
    description: 'Mock nitrogen fertilizer for testing',
    nutrientComposition: { nitrogen: 46 },
    unit: 'kg',
    pricePerUnit: 27,
    centralStock: 500
  },
  {
    name: 'Mock TSP',
    type: 'TSP',
    description: 'Mock phosphorus fertilizer for testing',
    nutrientComposition: { phosphorus: 20 },
    unit: 'kg',
    pricePerUnit: 30,
    centralStock: 400
  },
  {
    name: 'Mock MOP',
    type: 'MOP',
    description: 'Mock potassium fertilizer for testing',
    nutrientComposition: { potassium: 60 },
    unit: 'kg',
    pricePerUnit: 32,
    centralStock: 350
  },
  {
    name: 'Mock DAP',
    type: 'DAP',
    description: 'Mock DAP fertilizer for testing',
    nutrientComposition: { nitrogen: 18, phosphorus: 46 },
    unit: 'kg',
    pricePerUnit: 45,
    centralStock: 300
  }
];

const MOCK_DEALERS = [
  {
    name: 'Mock Dealer Dhaka',
    phone: '01810000001',
    email: `mock.dealer1@${MOCK_USER_EMAIL_DOMAIN}`,
    shopName: 'Mock Agro Store - Mirpur',
    licenseNumber: 'MOCK-LIC-001',
    shopAddress: 'Mirpur 10, Dhaka',
    contactPhone: '01810000001',
    location: { type: 'Point', coordinates: [90.3607, 23.8223] }
  },
  {
    name: 'Mock Dealer Gazipur',
    phone: '01810000002',
    email: `mock.dealer2@${MOCK_USER_EMAIL_DOMAIN}`,
    shopName: 'Mock Agro Store - Tongi',
    licenseNumber: 'MOCK-LIC-002',
    shopAddress: 'Tongi, Gazipur',
    contactPhone: '01810000002',
    location: { type: 'Point', coordinates: [90.4023, 23.8926] }
  },
  {
    name: 'Mock Dealer Narayanganj',
    phone: '01810000003',
    email: `mock.dealer3@${MOCK_USER_EMAIL_DOMAIN}`,
    shopName: 'Mock Fertilizer Center - Narayanganj',
    licenseNumber: 'MOCK-LIC-003',
    shopAddress: 'Narayanganj Sadar, Narayanganj',
    contactPhone: '01810000003',
    location: { type: 'Point', coordinates: [90.5, 23.6238] }
  }
];

const MOCK_ALLOCATIONS = [
  { dealerKey: '01810000001', items: [['Mock Urea', 150], ['Mock TSP', 100], ['Mock MOP', 80], ['Mock DAP', 60]] },
  { dealerKey: '01810000002', items: [['Mock Urea', 100], ['Mock TSP', 60], ['Mock MOP', 50]] },
  { dealerKey: '01810000003', items: [['Mock Urea', 80], ['Mock DAP', 40]] }
];

const MOCK_RECOMMENDATIONS = [
  {
    cropName: 'Rice',
    season: 'Boro',
    soilType: 'Clay',
    notes: 'Mock recommendation for Boro rice',
    items: [
      { fertilizerName: 'Mock Urea', recommendedQuantityPerAcre: 50, unit: 'kg', applicationStage: 'Basal' },
      { fertilizerName: 'Mock TSP', recommendedQuantityPerAcre: 10, unit: 'kg', applicationStage: 'Basal' },
      { fertilizerName: 'Mock MOP', recommendedQuantityPerAcre: 15, unit: 'kg', applicationStage: 'Basal' }
    ]
  },
  {
    cropName: 'Wheat',
    season: 'Rabi',
    soilType: 'Loam',
    notes: 'Mock recommendation for Rabi wheat',
    items: [
      { fertilizerName: 'Mock Urea', recommendedQuantityPerAcre: 40, unit: 'kg', applicationStage: 'Top dressing' },
      { fertilizerName: 'Mock TSP', recommendedQuantityPerAcre: 15, unit: 'kg', applicationStage: 'Basal' },
      { fertilizerName: 'Mock MOP', recommendedQuantityPerAcre: 10, unit: 'kg', applicationStage: 'Basal' }
    ]
  },
  {
    cropName: 'Maize',
    season: 'Rabi',
    soilType: 'Sandy Loam',
    notes: 'Mock recommendation for Rabi maize',
    items: [
      { fertilizerName: 'Mock Urea', recommendedQuantityPerAcre: 60, unit: 'kg', applicationStage: 'Split' },
      { fertilizerName: 'Mock DAP', recommendedQuantityPerAcre: 20, unit: 'kg', applicationStage: 'Basal' },
      { fertilizerName: 'Mock MOP', recommendedQuantityPerAcre: 15, unit: 'kg', applicationStage: 'Basal' }
    ]
  },
  {
    cropName: 'Potato',
    season: 'Rabi',
    soilType: 'Loam',
    notes: 'Mock recommendation for Rabi potato',
    items: [
      { fertilizerName: 'Mock Urea', recommendedQuantityPerAcre: 45, unit: 'kg', applicationStage: 'Top dressing' },
      { fertilizerName: 'Mock TSP', recommendedQuantityPerAcre: 20, unit: 'kg', applicationStage: 'Basal' },
      { fertilizerName: 'Mock MOP', recommendedQuantityPerAcre: 20, unit: 'kg', applicationStage: 'Basal' }
    ]
  }
];

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function cleanupMockData() {
  const mockPhones = MOCK_DEALERS.map((dealer) => dealer.phone);
  const mockEmails = MOCK_DEALERS.map((dealer) => dealer.email);

  const mockUsers = await User.find({
    $or: [{ phone: { $in: mockPhones } }, { email: { $in: mockEmails } }]
  }).select('_id');
  const mockUserIds = mockUsers.map((user) => user._id);

  const mockDealers = await Dealer.find({
    $or: [{ user: { $in: mockUserIds } }, { licenseNumber: { $regex: '^MOCK-LIC-' } }]
  }).select('_id');
  const mockDealerIds = mockDealers.map((dealer) => dealer._id);

  const mockFertilizers = await Fertilizer.find({ brand: MOCK_BRAND }).select('_id');
  const mockFertilizerIds = mockFertilizers.map((fertilizer) => fertilizer._id);

  const dealerOrFertilizer = [];
  if (mockDealerIds.length) dealerOrFertilizer.push({ dealer: { $in: mockDealerIds } });
  if (mockFertilizerIds.length) dealerOrFertilizer.push({ fertilizer: { $in: mockFertilizerIds } });

  if (dealerOrFertilizer.length) {
    const filter = { $or: dealerOrFertilizer };
    await Promise.all([
      Sale.deleteMany(filter),
      StockAllocation.deleteMany(filter),
      StockMovement.deleteMany(filter),
      DealerStock.deleteMany(filter)
    ]);
  }

  if (mockDealerIds.length) await Dealer.deleteMany({ _id: { $in: mockDealerIds } });
  if (mockUserIds.length) await User.deleteMany({ _id: { $in: mockUserIds } });
  if (mockFertilizerIds.length) await Fertilizer.deleteMany({ _id: { $in: mockFertilizerIds } });
}

export async function seedMockData() {
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    throw new Error('No admin account found. Run "npm run seed:admin" first.');
  }

  await cleanupMockData();

  const fertilizerByName = new Map();
  for (const fertilizer of MOCK_FERTILIZERS) {
    const result = await fertilizerService.createFertilizer(
      { ...fertilizer, brand: MOCK_BRAND },
      admin._id
    );
    fertilizerByName.set(fertilizer.name, result.fertilizer);
  }

  const dealerByPhone = new Map();
  const dealerUserByPhone = new Map();
  for (const dealer of MOCK_DEALERS) {
    const result = await dealerService.createDealerByAdmin(
      {
        ...dealer,
        password: MOCK_DEALER_PASSWORD,
        approvalStatus: 'approved'
      },
      admin._id
    );
    dealerByPhone.set(dealer.phone, result.dealer);
    dealerUserByPhone.set(dealer.phone, result.user);
  }

  let allocationCount = 0;
  for (const allocation of MOCK_ALLOCATIONS) {
    const dealer = dealerByPhone.get(allocation.dealerKey);
    for (const [fertilizerName, quantity] of allocation.items) {
      const fertilizer = fertilizerByName.get(fertilizerName);
      await allocationService.allocateStock(
        {
          dealerId: dealer._id,
          fertilizerId: fertilizer._id,
          quantity,
          note: 'Mock seed allocation'
        },
        admin._id
      );
      allocationCount += 1;
    }
  }

  const salesPlan = [
    { dealerPhone: '01810000001', fertilizerName: 'Mock Urea', quantity: 20, buyerName: 'Rahim Uddin', buyerPhone: '01711000101', daysAgo: 0 },
    { dealerPhone: '01810000001', fertilizerName: 'Mock TSP', quantity: 10, buyerName: 'Karim Mia', buyerPhone: '01711000102', daysAgo: 1 },
    { dealerPhone: '01810000001', fertilizerName: 'Mock MOP', quantity: 5, buyerName: 'Jamal Hossain', buyerPhone: '01711000103', daysAgo: 2 },
    { dealerPhone: '01810000001', fertilizerName: 'Mock Urea', quantity: 15, buyerName: 'Salam Khan', buyerPhone: '01711000104', daysAgo: 3 },
    { dealerPhone: '01810000002', fertilizerName: 'Mock Urea', quantity: 12, buyerName: 'Rashid Ahmed', buyerPhone: '01711000201', daysAgo: 1 },
    { dealerPhone: '01810000002', fertilizerName: 'Mock TSP', quantity: 8, buyerName: 'Nurul Islam', buyerPhone: '01711000202', daysAgo: 1 },
    { dealerPhone: '01810000002', fertilizerName: 'Mock MOP', quantity: 6, buyerName: 'Habib Rahman', buyerPhone: '01711000203', daysAgo: 2 },
    { dealerPhone: '01810000003', fertilizerName: 'Mock Urea', quantity: 10, buyerName: 'Mizanur Rahman', buyerPhone: '01711000301', daysAgo: 0 },
    { dealerPhone: '01810000003', fertilizerName: 'Mock DAP', quantity: 5, buyerName: 'Shahidul Alam', buyerPhone: '01711000302', daysAgo: 2 }
  ];

  let saleCount = 0;
  for (const sale of salesPlan) {
    const user = dealerUserByPhone.get(sale.dealerPhone);
    const fertilizer = fertilizerByName.get(sale.fertilizerName);
    await saleService.recordSale(user._id, {
      fertilizerId: fertilizer._id,
      quantity: sale.quantity,
      buyerName: sale.buyerName,
      buyerPhone: sale.buyerPhone,
      soldAt: daysAgo(sale.daysAgo)
    });
    saleCount += 1;
  }

  for (const recommendation of MOCK_RECOMMENDATIONS) {
    const items = recommendation.items.map((item) => ({
      fertilizer: fertilizerByName.get(item.fertilizerName)._id,
      recommendedQuantityPerAcre: item.recommendedQuantityPerAcre,
      unit: item.unit,
      applicationStage: item.applicationStage
    }));

    await CropRecommendation.findOneAndUpdate(
      {
        cropName: recommendation.cropName,
        season: recommendation.season,
        soilType: recommendation.soilType
      },
      {
        $set: {
          items,
          notes: recommendation.notes,
          isActive: true,
          createdBy: admin._id
        }
      },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );
  }

  return {
    fertilizers: fertilizerByName.size,
    dealers: dealerByPhone.size,
    allocations: allocationCount,
    sales: saleCount,
    recommendations: MOCK_RECOMMENDATIONS.length,
    dealerPassword: MOCK_DEALER_PASSWORD
  };
}

async function main() {
  await connectDatabase();
  try {
    const summary = await seedMockData();
    console.log('Mock data seeded successfully:');
    console.log(`  Fertilisers: ${summary.fertilizers}`);
    console.log(`  Dealers: ${summary.dealers}`);
    console.log(`  Allocations: ${summary.allocations}`);
    console.log(`  Sales: ${summary.sales}`);
    console.log(`  Recommendations: ${summary.recommendations}`);
    console.log('Dealer login phones: 01810000001, 01810000002, 01810000003');
    console.log(`Dealer password: ${summary.dealerPassword}`);
  } finally {
    await disconnectDatabase();
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((error) => {
    console.error('Mock data seed failed:', error.message);
    process.exitCode = 1;
  });
}
