import { Router } from 'express';
import { BrainStormController } from '../controllers/brainStorm.controller';
import { middleware } from '../middleware';

const router = Router();
const brainStormController = new BrainStormController();

router.post('/create/:currentWorkSpaceId', middleware.verifySignature, brainStormController.createBrainStorm);
router.post('/chatByUser/:brainStormId', middleware.verifySignature, brainStormController.brainStormChatByUser);
router.post('/chatByMentor/:brainStormId', middleware.verifySignature, brainStormController.brainStormChatByMentor);
router.get('/getBrainStormById/:brainStormId', middleware.verifySignature, brainStormController.getBrainStormByIdWithUser);
router.get('/getBrainStormListByWorkSpaceId/:workSpaceId', middleware.verifySignature, brainStormController.getBrainStormListByWorkSpaceId);
router.delete('/delete/:brainStormId', middleware.verifySignature, brainStormController.deleteBrainStorm);

router.get('/getBrainStormList', middleware.verifyAdminSignature, brainStormController.getBrainStormList);
router.get('/deleteBrainStorm/:id', middleware.verifyAdminSignature, brainStormController.deleteBrainStorm);
router.get('/getBrainStormByIdAndAdmin/:brainStormId', middleware.verifyAdminSignature, brainStormController.getBrainStormById);

export default router; 