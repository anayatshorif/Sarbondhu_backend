import { Router } from 'express';
import * as dealerPortalController from '../../controllers/dealerPortal.controller.js';
import { validate } from '../../middleware/validate.js';
import { dealerStockQueryRules } from '../../validators/dealer.validator.js';

const router = Router();

router.get('/', dealerStockQueryRules, validate, dealerPortalController.getStock);

export default router;
