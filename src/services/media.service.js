import Dealer from '../models/Dealer.js';
import Fertilizer from '../models/Fertilizer.js';
import { ApiError } from '../utils/ApiError.js';
import { uploadImageBuffer, deleteImage } from './upload.service.js';

function requireFile(file, field) {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'Image file is required', [
      { field, message: 'Image file is required' }
    ]);
  }
}

function toMedia(media) {
  if (!media) return null;
  return {
    publicId: media.publicId,
    secureUrl: media.secureUrl
  };
}

async function getDealerForUser(userId) {
  const dealer = await Dealer.findOne({ user: userId });
  if (!dealer) {
    throw new ApiError(404, 'Dealer profile not found');
  }
  return dealer;
}

async function removeOldMedia(publicId) {
  if (!publicId) return;
  try {
    await deleteImage(publicId);
  } catch (error) {
    console.warn(`Failed to delete old image ${publicId}: ${error.message}`);
  }
}

export async function uploadFertilizerImage(fertilizerId, file) {
  requireFile(file, 'image');

  const fertilizer = await Fertilizer.findById(fertilizerId);
  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }

  const previousPublicId = fertilizer.image?.publicId || null;
  const uploaded = await uploadImageBuffer(file.buffer, {
    folder: `fertilizers/${fertilizer._id}`
  });

  fertilizer.image = uploaded;
  try {
    await fertilizer.save();
  } catch (error) {
    await deleteImage(uploaded.publicId).catch(() => {});
    throw error;
  }

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await removeOldMedia(previousPublicId);
  }

  return { fertilizer: fertilizer.toJSON() };
}

export async function deleteFertilizerImage(fertilizerId) {
  const fertilizer = await Fertilizer.findById(fertilizerId);
  if (!fertilizer) {
    throw new ApiError(404, 'Fertilizer not found');
  }

  const publicId = fertilizer.image?.publicId;
  if (!publicId) {
    throw new ApiError(404, 'Fertilizer image not found');
  }

  await deleteImage(publicId);
  fertilizer.image = null;
  await fertilizer.save();

  return { fertilizer: fertilizer.toJSON() };
}

async function setDealerPhoto(dealer, file) {
  requireFile(file, 'profilePicture');
  const previousPublicId = dealer.profilePicture?.publicId || null;

  const uploaded = await uploadImageBuffer(file.buffer, {
    folder: `dealers/${dealer._id}/profile`
  });

  dealer.profilePicture = uploaded;
  try {
    await dealer.save();
  } catch (error) {
    await deleteImage(uploaded.publicId).catch(() => {});
    throw error;
  }

  if (previousPublicId && previousPublicId !== uploaded.publicId) {
    await removeOldMedia(previousPublicId);
  }

  return { profilePicture: toMedia(dealer.profilePicture) };
}

async function removeDealerPhoto(dealer) {
  const publicId = dealer.profilePicture?.publicId;
  dealer.profilePicture = null;
  await dealer.save();
  await removeOldMedia(publicId);
  return { profilePicture: null };
}

async function getDealerById(dealerId) {
  const dealer = await Dealer.findById(dealerId);
  if (!dealer) {
    throw new ApiError(404, 'Dealer not found');
  }
  return dealer;
}

export async function uploadDealerProfilePicture(userId, file) {
  return setDealerPhoto(await getDealerForUser(userId), file);
}

export async function deleteDealerProfilePicture(userId) {
  const dealer = await getDealerForUser(userId);
  if (!dealer.profilePicture?.publicId) {
    throw new ApiError(404, 'Profile picture not found');
  }
  return removeDealerPhoto(dealer);
}

/** Admin sets a dealer's photo by dealer id. */
export async function uploadDealerPhotoById(dealerId, file) {
  return setDealerPhoto(await getDealerById(dealerId), file);
}

/** Admin removes a dealer's photo by dealer id; nothing to remove is fine. */
export async function deleteDealerPhotoById(dealerId) {
  return removeDealerPhoto(await getDealerById(dealerId));
}

export async function uploadDealerVerificationDocuments(userId, files) {
  const dealer = await getDealerForUser(userId);

  if (!Array.isArray(files) || files.length === 0) {
    throw new ApiError(400, 'At least one document image is required', [
      { field: 'documents', message: 'At least one document image is required' }
    ]);
  }

  const uploaded = [];

  try {
    for (const file of files) {
      const media = await uploadImageBuffer(file.buffer, {
        folder: `dealers/${dealer._id}/documents`
      });
      uploaded.push(media);
    }

    dealer.verificationDocuments.push(...uploaded);
    await dealer.save();
  } catch (error) {
    for (const media of uploaded) {
      await deleteImage(media.publicId).catch(() => {});
    }
    throw error;
  }

  return {
    verificationDocuments: dealer.verificationDocuments.map(toMedia)
  };
}

export async function deleteDealerVerificationDocument(userId, publicId) {
  const dealer = await getDealerForUser(userId);
  const index = dealer.verificationDocuments.findIndex(
    (document) => document.publicId === publicId
  );

  if (index === -1) {
    throw new ApiError(404, 'Verification document not found');
  }

  await deleteImage(publicId);
  dealer.verificationDocuments.splice(index, 1);
  await dealer.save();

  return {
    verificationDocuments: dealer.verificationDocuments.map(toMedia)
  };
}
