import { Router } from 'express';
import { ErrorController } from '../controllers/error.controller';
import { middleware } from '../middleware';

const router = Router();
const errorController = new ErrorController();

router.get('/getAllErrors', middleware.verifyAdminSignature, errorController.getErrors);

export default router; 