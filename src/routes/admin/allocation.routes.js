import { Router } from 'express';
import * as allocationController from '../../controllers/stockAllocation.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  createAllocationRules,
  listAllocationsRules
} from '../../validators/stockAllocation.validator.js';

const router = Router();

router
  .route('/')
  .get(listAllocationsRules, validate, allocationController.listAllocations)
  .post(createAllocationRules, validate, allocationController.allocateStock);

export default router;
