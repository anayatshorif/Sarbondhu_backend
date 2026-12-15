import { Router } from 'express';
import * as farmerController from '../../controllers/farmer.controller.js';
import { validate } from '../../middleware/validate.js';
import { farmerRecommendationsRules } from '../../validators/farmer.validator.js';

const router = Router();

router.get('/', farmerRecommendationsRules, validate, farmerController.listRecommendations);

export default router;
