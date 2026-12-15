import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import User from '../models/User.js';

async function seedAdmin() {
  const name = process.env.ADMIN_NAME || 'SarBondhu Admin';
  const phone = process.env.ADMIN_PHONE;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!phone || !password) {
    throw new Error('ADMIN_PHONE and ADMIN_PASSWORD must be set in .env');
  }

  await connectDatabase();

  const conditions = [{ phone }];
  if (email) conditions.push({ email });

  const existing = await User.findOne({ $or: conditions });

  if (existing) {
    console.log(`Admin seed skipped: account already exists for ${existing.phone}`);
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const admin = await User.create({
    name,
    phone,
    email: email || undefined,
    password: hashedPassword,
    role: 'admin'
  });

  console.log(`Admin account created: ${admin.phone}`);
}

seedAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
