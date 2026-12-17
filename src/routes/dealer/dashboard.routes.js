import { Router } from 'express';
import * as invoiceController from '../../controllers/invoice.controller.js';

const router = Router();

router.get('/', invoiceController.getDealerDashboard);

export default router;
