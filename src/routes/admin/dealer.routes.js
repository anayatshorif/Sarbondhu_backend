import { Router } from 'express';
import * as dealerController from '../../controllers/dealer.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  adminCreateDealerRules,
  listDealersRules,
  dealerIdRules,
  updateDealerRules,
  updateDealerApprovalRules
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

export default router;
