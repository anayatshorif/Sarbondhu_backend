import mongoose from 'mongoose';

const UNSUPPORTED_TRANSACTION_MESSAGE =
  /transaction numbers are only allowed on a replica set|transactions are not supported|transaction support is not compiled|does not support retryable writes/i;

function isUnsupportedTransactionError(error) {
  if (!error) return false;

  const nestedErrors = [
    error,
    error.originalError,
    error.errorResponse,
    error.errorResponse?.originalError
  ].filter(Boolean);

  if (
    nestedErrors.some(
      (item) => item.code === 20 || item.codeName === 'IllegalOperation'
    )
  ) {
    return true;
  }

  const messages = nestedErrors
    .map((item) => item.message || item.errmsg || '')
    .join(' ');

  return UNSUPPORTED_TRANSACTION_MESSAGE.test(messages);
}

export async function runInTransaction(work) {
  const session = await mongoose.startSession();

  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    if (!isUnsupportedTransactionError(error)) {
      throw error;
    }

    return work(null);
  } finally {
    await session.endSession();
  }
}
