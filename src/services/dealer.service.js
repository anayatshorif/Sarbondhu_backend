import bcrypt from 'bcryptjs';
import Dealer from '../models/Dealer.js';
import DealerStock from '../models/DealerStock.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';
import { ensureUserUnique } from './auth.service.js';
import { logActivity } from './activity.service.js';

const SALT_ROUNDS = 12;

function populateDealer(query) {
  return query.populate('user', 'name phone email isActive role');
}

export async function createDealerAccount(payload, options = {}) {
  const phone = payload.phone.trim();
  const email = payload.email ? payload.email.trim().toLowerCase() : undefined;
  const licenseNumber = payload.licenseNumber.trim();
  const approvalStatus = options.approvalStatus || 'pending';

  await ensureUserUnique({ phone, email });

  const existingLicense = await Dealer.findOne({ licenseNumber }).lean();
  if (existingLicense) {
    throw new ApiError(409, 'A dealer with this license number already exists', [
      { field: 'licenseNumber', message: 'licenseNumber already exists' }
    ]);
  }

  const hashedPassword = await bcrypt.hash(payload.password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({
      name: payload.name.trim(),
      phone,
      email,
      password: hashedPassword,
      role: 'dealer'
    });

    const dealerData = {
      user: user._id,
      shopName: payload.shopName.trim(),
      licenseNumber,
      nidNumber: payload.nidNumber ? payload.nidNumber.trim() : undefined,
      shopAddress: payload.shopAddress.trim(),
      contactPhone: payload.contactPhone ? payload.contactPhone.trim() : undefined,
      district: payload.district ? payload.district.trim() : undefined,
      upazila: payload.upazila ? payload.upazila.trim() : undefined,
      location: payload.location
        ? { type: 'Point', coordinates: payload.location.coordinates }
        : undefined,
      approvalStatus
    };

    if (approvalStatus === 'approved') {
      dealerData.approvedBy = options.approvedBy || null;
      dealerData.approvedAt = new Date();
    }

    const dealer = await Dealer.create(dealerData);

    return { user: user.toJSON(), dealer: dealer.toJSON() };
  } catch (error) {
    if (user) {
      await User.deleteOne({ _id: user._id });
    }
    throw error;
  }
}

export async function createDealerByAdmin(payload, adminId) {
  const approvalStatus = payload.approvalStatus || 'approved';
  const result = await createDealerAccount(payload, { approvalStatus, approvedBy: adminId });
  await logActivity({
    action: 'dealer_created',
    targetType: 'dealer',
    targetName: result.dealer.shopName,
    performedBy: adminId
  });
  return result;
}

export async function listDealers(query = {}) {
  const { page, limit, skip } = getPagination(query);
  const filter = {};

  if (query.approvalStatus) filter.approvalStatus = query.approvalStatus;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ shopName: regex }, { licenseNumber: regex }, { shopAddress: regex }];
  }

  const [dealers, total] = await Promise.all([
    populateDealer(Dealer.find(filter).select('-__v'))
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Dealer.countDocuments(filter)
  ]);

  return {
    dealers,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}

export async function getDealerById(id) {
  const dealer = await populateDealer(Dealer.findById(id).select('-__v')).lean();
  if (!dealer) {
    throw new ApiError(404, 'Dealer not found');
  }
  return { dealer };
}

export async function updateDealer(id, payload, adminId) {
  const dealer = await Dealer.findById(id);
  if (!dealer) {
    throw new ApiError(404, 'Dealer not found');
  }

  if (payload.phone !== undefined) {
    const taken = await User.findOne({ phone: payload.phone.trim(), _id: { $ne: dealer.user } }).lean();
    if (taken) {
      throw new ApiError(409, 'An account with this phone already exists', [
        { field: 'phone', message: 'phone already exists' }
      ]);
    }
  }

  if (payload.licenseNumber !== undefined) {
    const licenseNumber = payload.licenseNumber.trim();
    if (licenseNumber !== dealer.licenseNumber) {
      const existing = await Dealer.findOne({
        licenseNumber,
        _id: { $ne: dealer._id }
      }).lean();
      if (existing) {
        throw new ApiError(409, 'A dealer with this license number already exists', [
          { field: 'licenseNumber', message: 'licenseNumber already exists' }
        ]);
      }
    }
    dealer.licenseNumber = licenseNumber;
  }

  if (payload.shopName !== undefined) dealer.shopName = payload.shopName.trim();
  if (payload.nidNumber !== undefined) dealer.nidNumber = payload.nidNumber ? payload.nidNumber.trim() : undefined;
  if (payload.shopAddress !== undefined) dealer.shopAddress = payload.shopAddress.trim();
  if (payload.contactPhone !== undefined) dealer.contactPhone = payload.contactPhone ? payload.contactPhone.trim() : undefined;
  if (payload.district !== undefined) dealer.district = payload.district ? payload.district.trim() : undefined;
  if (payload.upazila !== undefined) dealer.upazila = payload.upazila ? payload.upazila.trim() : undefined;

  if (payload.location !== undefined) {
    dealer.location = {
      type: 'Point',
      coordinates: payload.location.coordinates
    };
  }

  await dealer.save();

  if (payload.name !== undefined || payload.phone !== undefined) {
    const userUpdate = {};
    if (payload.name !== undefined) userUpdate.name = payload.name.trim();
    if (payload.phone !== undefined) {
      userUpdate.phone = payload.phone.trim();
    }
    await User.findByIdAndUpdate(dealer.user, userUpdate, { runValidators: true });
  }

  let action = 'dealer_updated';
  if (payload.isActive !== undefined) {
    const previous = await User.findByIdAndUpdate(dealer.user, { isActive: payload.isActive });
    const otherFields = Object.keys(payload).filter((key) => key !== 'isActive');
    if (previous && previous.isActive !== payload.isActive && !otherFields.length) {
      action = payload.isActive ? 'dealer_activated' : 'dealer_deactivated';
    }
  }

  await logActivity({ action, targetType: 'dealer', targetName: dealer.shopName, performedBy: adminId });

  const populated = await populateDealer(Dealer.findById(dealer._id).select('-__v')).lean();
  return { dealer: populated };
}

export async function updateDealerApproval(id, payload, adminId) {
  const dealer = await Dealer.findById(id);
  if (!dealer) {
    throw new ApiError(404, 'Dealer not found');
  }

  if (payload.approvalStatus === 'approved') {
    dealer.approvalStatus = 'approved';
    dealer.approvedBy = adminId;
    dealer.approvedAt = new Date();
    dealer.rejectionReason = undefined;
  } else {
    dealer.approvalStatus = 'rejected';
    dealer.approvedBy = adminId;
    dealer.approvedAt = null;
    dealer.rejectionReason = payload.rejectionReason.trim();
  }

  await dealer.save();

  const populated = await populateDealer(Dealer.findById(dealer._id).select('-__v')).lean();
  return { dealer: populated };
}

export async function getDealerProfile(userId) {
  const dealer = await populateDealer(Dealer.findOne({ user: userId }).select('-__v')).lean();
  if (!dealer) {
    throw new ApiError(404, 'Dealer profile not found');
  }
  return { dealer };
}

export async function updateDealerProfile(userId, payload) {
  const dealer = await Dealer.findOne({ user: userId });
  if (!dealer) {
    throw new ApiError(404, 'Dealer profile not found');
  }

  if (payload.shopName !== undefined) dealer.shopName = payload.shopName.trim();
  if (payload.shopAddress !== undefined) dealer.shopAddress = payload.shopAddress.trim();
  if (payload.contactPhone !== undefined) {
    dealer.contactPhone = payload.contactPhone ? payload.contactPhone.trim() : undefined;
  }
  if (payload.district !== undefined) dealer.district = payload.district ? payload.district.trim() : undefined;
  if (payload.upazila !== undefined) dealer.upazila = payload.upazila ? payload.upazila.trim() : undefined;
  if (payload.location !== undefined) {
    dealer.location = {
      type: 'Point',
      coordinates: payload.location.coordinates
    };
  }

  await dealer.save();

  const populated = await populateDealer(Dealer.findById(dealer._id).select('-__v')).lean();
  return { dealer: populated };
}

export async function getDealerStock(userId, query = {}) {
  const dealer = await Dealer.findOne({ user: userId }).select('shopName approvalStatus').lean();
  if (!dealer) {
    throw new ApiError(404, 'Dealer profile not found');
  }

  const { page, limit, skip } = getPagination(query);
  const filter = { dealer: dealer._id };
  if (query.fertilizerId) filter.fertilizer = query.fertilizerId;

  const [stock, total] = await Promise.all([
    DealerStock.find(filter)
      .select('-__v')
      .populate('fertilizer', 'name brand type unit pricePerUnit description nutrientComposition image isActive')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    DealerStock.countDocuments(filter)
  ]);

  return {
    dealer: {
      _id: dealer._id,
      shopName: dealer.shopName,
      approvalStatus: dealer.approvalStatus
    },
    stock,
    pagination: buildPaginationMeta({ total, page, limit })
  };
}

export async function resetDealerPassword(id, newPassword, adminId) {
  const dealer = await Dealer.findById(id).select('user shopName').lean();
  if (!dealer) {
    throw new ApiError(404, 'Dealer not found');
  }

  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await User.findByIdAndUpdate(dealer.user, { password: hashedPassword });

  await logActivity({
    action: 'dealer_password_reset',
    targetType: 'dealer',
    targetName: dealer.shopName,
    performedBy: adminId
  });

  return {};
}
