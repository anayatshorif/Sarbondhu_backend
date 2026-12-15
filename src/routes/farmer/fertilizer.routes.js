import { Router } from 'express';
import * as farmerController from '../../controllers/farmer.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  farmerListFertilizersRules,
  farmerFertilizerIdRules,
  farmerFertilizerDealersRules
} from '../../validators/farmer.validator.js';

const router = Router();

router.get('/', farmerListFertilizersRules, validate, farmerController.listFertilizers);
router.get('/:id', farmerFertilizerIdRules, validate, farmerController.getFertilizerById);
router.get(
  '/:id/dealers',
  farmerFertilizerDealersRules,
  validate,
  farmerController.getFertilizerDealers
);

export default router;
