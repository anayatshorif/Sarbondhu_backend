import { Router } from 'express';
import * as dealerPortalController from '../../controllers/dealerPortal.controller.js';
import { validate } from '../../middleware/validate.js';
import { uploadSingleImage, uploadMultipleImages } from '../../middleware/upload.js';
import { updateDealerProfileRules } from '../../validators/dealer.validator.js';
import { deleteVerificationDocumentRules } from '../../validators/media.validator.js';

const router = Router();

router
  .route('/')
  .get(dealerPortalController.getProfile)
  .patch(updateDealerProfileRules, validate, dealerPortalController.updateProfile);

router.post(
  '/picture',
  uploadSingleImage('profilePicture'),
  dealerPortalController.uploadProfilePicture
);
router.delete('/picture', dealerPortalController.deleteProfilePicture);

router.post(
  '/documents',
  uploadMultipleImages('documents'),
  dealerPortalController.uploadVerificationDocuments
);
router.delete(
  '/documents',
  deleteVerificationDocumentRules,
  validate,
  dealerPortalController.deleteVerificationDocument
);

export default router;
