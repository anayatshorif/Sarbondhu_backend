import { Router } from 'express';
import fertilizerRoutes from './fertilizer.routes.js';
import dealerRoutes from './dealer.routes.js';
import recommendationRoutes from './recommendation.routes.js';

const router = Router();

router.use('/fertilizers', fertilizerRoutes);
router.use('/dealers', dealerRoutes);
router.use('/recommendations', recommendationRoutes);

export default router;
