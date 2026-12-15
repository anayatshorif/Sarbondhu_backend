import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Dealer from '../models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';
import { signToken } from '../utils/jwt.js';

const SALT_ROUNDS = 12;

async function ensureUserUnique({ phone, email }) {
  const conditions = [{ phone }];
  if (email) conditions.push({ email });

  const existing = await User.findOne({ $or: conditions }).lean();
  if (existing) {
    const field = existing.phone === phone ? 'phone' : 'email';
    throw new ApiError(409, `An account with this ${field} already exists`, [
      { field, message: `${field} already exists` }
    ]);
  }
}

export async function registerFarmer(payload) {
  const phone = payload.phone.trim();
  const email = payload.email ? payload.email.trim().toLowerCase() : undefined;

  await ensureUserUnique({ phone, email });

  const hashedPassword = await bcrypt.hash(payload.password, SALT_ROUNDS);

  const user = await User.create({
    name: payload.name.trim(),
    phone,
    email,
    password: hashedPassword,
    role: 'farmer'
  });

  return { user: user.toJSON() };
}

export async function registerDealer(payload, options = {}) {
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

export async function login(payload) {
  const query = payload.phone ? { phone: payload.phone.trim() } : { email: payload.email.trim().toLowerCase() };

  const user = await User.findOne(query).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await bcrypt.compare(payload.password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  const token = signToken(user);
  const dealer = user.role === 'dealer' ? await Dealer.findOne({ user: user._id }).lean() : null;

  return {
    token,
    user: user.toJSON(),
    dealer
  };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const dealer = user.role === 'dealer' ? await Dealer.findOne({ user: user._id }).lean() : null;

  return {
    user: user.toJSON(),
    dealer
  };
}
