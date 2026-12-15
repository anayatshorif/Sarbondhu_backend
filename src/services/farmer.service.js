import Dealer from '../models/Dealer.js';
import DealerStock from '../models/DealerStock.js';
import Fertilizer from '../models/Fertilizer.js';
import CropRecommendation from '../models/CropRecommendation.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';
import { haversineDistanceKm } from '../utils/geo.js';

const FERTILIZER_PUBLIC_FIELDS =
  'name brand type description nutrientComposition unit pricePerUnit image isActive';

export async function listFertilizers(query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = { isActive: true };

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { description: regex }];
  }
  if (query.type) filter.type = query.type;
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.pricePerUnit = {};
    if (query.minPrice !== undefined) filter.pricePerUnit.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.pricePerUnit.$lte = query.maxPrice;
  }

  const [fertilizers, total] = await Promise.all([
    Fertilizer.find(filter)
      .select(FERTILIZER_PUBLIC_FIELDS)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Fertilizer.countDocuments(filter)
  ]);

  return {
    fertilizers,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}

export async function getFertilizerById(id) {
  const fertilizer = await Fertilizer.findOne({ _id: id, isActive: true })
    .select(FERTILIZER_PUBLIC_FIELDS)
    .lean();

  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }

  return { fertilizer };
}

function roundDistance(distanceKm) {
  return Number(distanceKm.toFixed(2));
}

export async function getNearbyDealers(query) {
  const { page, limit, skip } = getPagination(query);
  const lat = Number(query.lat);
  const lng = Number(query.lng);
  const radiusKm = query.radius !== undefined ? Number(query.radius) : 10;

  const nearbyFilter = {
    approvalStatus: 'approved',
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: radiusKm * 1000
      }
    }
  };

  const countFilter = {
    approvalStatus: 'approved',
    location: {
      $geoWithin: {
        $centerSphere: [[lng, lat], radiusKm / 6378.1]
      }
    }
  };

  const [dealers, total] = await Promise.all([
    Dealer.find(nearbyFilter)
      .select('shopName shopAddress contactPhone location profilePicture approvalStatus user')
      .populate('user', 'name phone')
      .skip(skip)
      .limit(limit)
      .lean(),
    Dealer.countDocuments(countFilter)
  ]);

  const dealerIds = dealers.map((dealer) => dealer._id);
  const stockByDealer = new Map();

  if (dealerIds.length) {
    const stocks = await DealerStock.find({
      dealer: { $in: dealerIds },
      availableQuantity: { $gt: 0 }
    })
      .select('dealer fertilizer availableQuantity')
      .populate({
        path: 'fertilizer',
        select: FERTILIZER_PUBLIC_FIELDS,
        match: { isActive: true }
      })
      .lean();

    for (const stock of stocks) {
      if (!stock.fertilizer) continue;
      const key = String(stock.dealer);
      if (!stockByDealer.has(key)) stockByDealer.set(key, []);
      stockByDealer.get(key).push({
        fertilizer: stock.fertilizer,
        availableQuantity: stock.availableQuantity
      });
    }
  }

  const result = dealers.map((dealer) => {
    const coordinates = dealer.location?.coordinates;
    const distanceKm =
      coordinates && coordinates.length === 2
        ? roundDistance(haversineDistanceKm(lat, lng, coordinates[1], coordinates[0]))
        : null;

    return {
      ...dealer,
      distanceKm,
      stock: stockByDealer.get(String(dealer._id)) || []
    };
  });

  return {
    dealers: result,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}

export async function getFertilizerDealers(fertilizerId, query = {}) {
  const fertilizer = await Fertilizer.findOne({ _id: fertilizerId, isActive: true })
    .select(FERTILIZER_PUBLIC_FIELDS)
    .lean();

  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }

  const { page, limit, skip } = getPagination(query);
  const hasCoords = query.lat !== undefined && query.lng !== undefined;
  const lat = hasCoords ? Number(query.lat) : null;
  const lng = hasCoords ? Number(query.lng) : null;
  const radiusKm = query.radius !== undefined ? Number(query.radius) : null;

  const stocks = await DealerStock.find({
    fertilizer: fertilizer._id,
    availableQuantity: { $gt: 0 }
  })
    .select('dealer availableQuantity')
    .populate({
      path: 'dealer',
      match: { approvalStatus: 'approved' },
      select: 'shopName shopAddress contactPhone location profilePicture user',
      populate: { path: 'user', select: 'name phone' }
    })
    .lean();

  let dealers = stocks
    .filter((stock) => stock.dealer)
    .map((stock) => {
      const dealer = stock.dealer;
      const coordinates = dealer.location?.coordinates;
      let distanceKm = null;

      if (hasCoords && coordinates && coordinates.length === 2) {
        distanceKm = roundDistance(
          haversineDistanceKm(lat, lng, coordinates[1], coordinates[0])
        );
      }

      return {
        dealer: {
          _id: dealer._id,
          shopName: dealer.shopName,
          shopAddress: dealer.shopAddress,
          contactPhone: dealer.contactPhone,
          location: dealer.location,
          profilePicture: dealer.profilePicture,
          user: dealer.user
        },
        availableQuantity: stock.availableQuantity,
        pricePerUnit: fertilizer.pricePerUnit,
        unit: fertilizer.unit,
        distanceKm
      };
    });

  if (hasCoords && radiusKm !== null) {
    dealers = dealers.filter(
      (item) => item.distanceKm !== null && item.distanceKm <= radiusKm
    );
  }

  if (hasCoords) {
    dealers.sort((a, b) => {
      const aDist = a.distanceKm === null ? Number.POSITIVE_INFINITY : a.distanceKm;
      const bDist = b.distanceKm === null ? Number.POSITIVE_INFINITY : b.distanceKm;
      return aDist - bDist;
    });
  } else {
    dealers.sort((a, b) => b.availableQuantity - a.availableQuantity);
  }

  const total = dealers.length;
  const paged = dealers.slice(skip, skip + limit);

  return {
    fertilizer: {
      _id: fertilizer._id,
      name: fertilizer.name,
      brand: fertilizer.brand,
      type: fertilizer.type,
      unit: fertilizer.unit,
      pricePerUnit: fertilizer.pricePerUnit
    },
    dealers: paged,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}

export async function listCropRecommendations(query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = { isActive: true };

  if (query.crop) {
    filter.cropName = new RegExp(escapeRegex(query.crop.trim()), 'i');
  }
  if (query.season) {
    filter.season = new RegExp(`^${escapeRegex(query.season.trim())}$`, 'i');
  }
  if (query.soilType) {
    filter.soilType = new RegExp(`^${escapeRegex(query.soilType.trim())}$`, 'i');
  }

  const [recommendations, total] = await Promise.all([
    CropRecommendation.find(filter)
      .select('-__v -createdBy')
      .populate('items.fertilizer', FERTILIZER_PUBLIC_FIELDS)
      .sort({ cropName: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CropRecommendation.countDocuments(filter)
  ]);

  return {
    recommendations,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}
