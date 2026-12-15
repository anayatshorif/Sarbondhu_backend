import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import fertilizerRoutes from './fertilizer.routes.js';
import dealerRoutes from './dealer.routes.js';
import allocationRoutes from './allocation.routes.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.use('/fertilizers', fertilizerRoutes);
router.use('/dealers', dealerRoutes);
router.use('/allocations', allocationRoutes);

export default router;
