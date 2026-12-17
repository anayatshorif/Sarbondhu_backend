import { Router } from 'express';
import * as dealerController from '../../controllers/dealer.controller.js';
import { validate } from '../../middleware/validate.js';
import { uploadSingleImage } from '../../middleware/upload.js';
import {
  adminCreateDealerRules,
  listDealersRules,
  dealerIdRules,
  updateDealerRules,
  updateDealerApprovalRules,
  resetDealerPasswordRules
} from '../../validators/dealer.validator.js';
import {
  dealerStockListRules,
  setDealerStockRules,
  adjustDealerStockRules
} from '../../validators/dealerStockAdmin.validator.js';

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

router
  .route('/:id/photo')
  .post(dealerIdRules, validate, uploadSingleImage('profilePicture'), dealerController.uploadDealerPhoto)
  .delete(dealerIdRules, validate, dealerController.deleteDealerPhoto);

router.get('/:id/stock', dealerStockListRules, validate, dealerController.getDealerStock);
router.put('/:id/stock/:fertilizerId', setDealerStockRules, validate, dealerController.setDealerStock);
router.post(
  '/:id/stock/:fertilizerId/adjust',
  adjustDealerStockRules,
  validate,
  dealerController.adjustDealerStock
);

export default router;
