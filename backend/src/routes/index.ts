import { Router } from 'express';
import adminRouter from './admin/index.js';
import authRouter from './auth.routes.js';
import ordersRouter from './orders.routes.js';
import storefrontRouter from './storefront.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/orders', ordersRouter);
router.use('/admin', adminRouter);
router.use('/', storefrontRouter);

export default router;
