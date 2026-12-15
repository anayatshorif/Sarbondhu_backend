import { Router } from 'express';
import * as reportController from '../../controllers/report.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  dashboardRules,
  salesReportRules,
  stockReportRules,
  dealerActivityRules
} from '../../validators/report.validator.js';

const router = Router();

router.get('/dashboard', dashboardRules, validate, reportController.getDashboard);
router.get('/sales', salesReportRules, validate, reportController.getSalesReport);
router.get('/stock', stockReportRules, validate, reportController.getStockReport);
router.get('/dealers', dealerActivityRules, validate, reportController.getDealerActivityReport);

export default router;
