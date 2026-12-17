import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import profileRoutes from './profile.routes.js';
import stockRoutes from './stock.routes.js';
import saleRoutes from './sale.routes.js';
import invoiceRoutes from './invoice.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

router.use(authenticate, authorize('dealer'));

router.use('/profile', profileRoutes);
router.use('/stock', stockRoutes);
router.use('/sales', saleRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
