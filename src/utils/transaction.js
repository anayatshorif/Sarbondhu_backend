import mongoose from 'mongoose';

const UNSUPPORTED_TRANSACTION_MESSAGE = /transaction numbers are only allowed on a replica set|transactions are not supported|Transaction support is not compiled/i;

export async function runInTransaction(work) {
  const session = await mongoose.startSession();

  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const unsupported =
      error?.code === 20 ||
      error?.codeName === 'IllegalOperation' ||
      UNSUPPORTED_TRANSACTION_MESSAGE.test(error?.message || '');

    if (!unsupported) {
      throw error;
    }

    return work(null);
  } finally {
    await session.endSession();
  }
}
