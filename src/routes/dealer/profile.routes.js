import { Router } from 'express';
import * as dealerPortalController from '../../controllers/dealerPortal.controller.js';
import { validate } from '../../middleware/validate.js';
import { updateDealerProfileRules } from '../../validators/dealer.validator.js';

const router = Router();

router
  .route('/')
  .get(dealerPortalController.getProfile)
  .patch(updateDealerProfileRules, validate, dealerPortalController.updateProfile);

export default router;
