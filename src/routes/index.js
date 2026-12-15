import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin/index.js';
import dealerRoutes from './dealer/index.js';
import farmerRoutes from './farmer/index.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/dealer', dealerRoutes);
router.use('/farmer', farmerRoutes);

export default router;
