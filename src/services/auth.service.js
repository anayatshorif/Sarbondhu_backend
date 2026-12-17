import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Dealer from '../models/Dealer.js';
import { ApiError } from '../utils/ApiError.js';
import { signToken } from '../utils/jwt.js';
import { logActivity } from './activity.service.js';

const SALT_ROUNDS = 12;

export async function ensureUserUnique({ phone, email }) {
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

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const matches = await bcrypt.compare(currentPassword, user.password);
  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' }
    ]);
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();

  if (user.role === 'dealer') {
    const dealer = await Dealer.findOne({ user: user._id }).select('shopName').lean();
    await logActivity({
      action: 'dealer_password_changed',
      targetType: 'user',
      targetName: dealer ? dealer.shopName : user.name,
      performedBy: user._id
    });
  }

  return {};
}
