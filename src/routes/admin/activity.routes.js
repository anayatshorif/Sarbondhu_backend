import { Router } from 'express';
import { query } from 'express-validator';
import * as activityController from '../../controllers/activity.controller.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

router.get(
  '/',
  [query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')],
  validate,
  activityController.listActivities
);

export default router;
