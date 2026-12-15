import { Router } from 'express';
import * as stockMovementController from '../../controllers/stockMovement.controller.js';
import { validate } from '../../middleware/validate.js';
import { listStockMovementsRules } from '../../validators/stockMovement.validator.js';

const router = Router();

router.get('/', listStockMovementsRules, validate, stockMovementController.listStockMovements);

export default router;
