import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import fertilizerRoutes from './fertilizer.routes.js';
import dealerRoutes from './dealer.routes.js';
import recommendationRoutes from './recommendation.routes.js';

const router = Router();

router.use(authenticate, authorize('farmer'));

router.use('/fertilizers', fertilizerRoutes);
router.use('/dealers', dealerRoutes);
router.use('/recommendations', recommendationRoutes);

export default router;
