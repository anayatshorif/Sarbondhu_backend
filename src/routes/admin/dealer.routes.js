import { Router } from 'express';
import * as dealerController from '../../controllers/dealer.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  adminCreateDealerRules,
  listDealersRules,
  dealerIdRules,
  updateDealerRules,
  updateDealerApprovalRules,
  resetDealerPasswordRules
} from '../../validators/dealer.validator.js';

const router = Router();

router
  .route('/')
  .get(listDealersRules, validate, dealerController.listDealers)
  .post(adminCreateDealerRules, validate, dealerController.createDealer);

router
  .route('/:id')
  .get(dealerIdRules, validate, dealerController.getDealerById)
  .patch(updateDealerRules, validate, dealerController.updateDealer);

router.patch(
  '/:id/approval',
  updateDealerApprovalRules,
  validate,
  dealerController.updateDealerApproval
);

router.patch(
  '/:id/password',
  resetDealerPasswordRules,
  validate,
  dealerController.resetDealerPassword
);

export default router;
