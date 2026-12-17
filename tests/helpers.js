import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import supertest from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Fertilizer from '../src/models/Fertilizer.js';
import { createDealerAccount } from '../src/services/dealer.service.js';
import { signToken } from '../src/utils/jwt.js';

let replSet;
let counter = 0;

export const api = supertest(app);

export async function startDb() {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
}

export async function stopDb() {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
}

export async function clearDb() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

function nextPhone(prefix) {
  counter += 1;
  return `${prefix}${String(counter).padStart(7, '0')}`;
}

export async function createAdmin() {
  const user = await User.create({
    name: 'Test Admin',
    phone: nextPhone('0170'),
    password: await bcrypt.hash('Admin@1234', 4),
    role: 'admin'
  });
  return { user, token: signToken(user) };
}

export async function createDealer(overrides = {}) {
  const phone = overrides.phone || nextPhone('0181');
  const { user, dealer } = await createDealerAccount(
    {
      name: 'Test Dealer',
      phone,
      password: 'Dealer@123',
      shopName: `Shop ${phone}`,
      licenseNumber: `LIC-${phone}`,
      shopAddress: 'Test address, Dhaka',
      ...overrides
    },
    { approvalStatus: overrides.approvalStatus || 'approved' }
  );
  return { user, dealer, token: signToken(user), phone };
}

export async function createFertilizer(adminId, overrides = {}) {
  counter += 1;
  return Fertilizer.create({
    name: `Fert ${counter}`,
    type: 'Urea',
    pricePerUnit: 27,
    createdBy: adminId,
    ...overrides
  });
}
