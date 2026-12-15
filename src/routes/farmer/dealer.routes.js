import { Router } from 'express';
import * as farmerController from '../../controllers/farmer.controller.js';
import { validate } from '../../middleware/validate.js';
import { farmerNearbyDealersRules } from '../../validators/farmer.validator.js';

const router = Router();

router.get('/nearby', farmerNearbyDealersRules, validate, farmerController.getNearbyDealers);

export default router;
