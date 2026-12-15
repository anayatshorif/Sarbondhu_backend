import { Router } from 'express';
import * as saleController from '../../controllers/sale.controller.js';
import { validate } from '../../middleware/validate.js';
import { createSaleRules, listSalesRules } from '../../validators/dealer.validator.js';

const router = Router();

router
  .route('/')
  .get(listSalesRules, validate, saleController.listSales)
  .post(createSaleRules, validate, saleController.createSale);

export default router;
