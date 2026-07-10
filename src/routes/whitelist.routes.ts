import { Router } from 'express';
import { middleware } from '../middleware';
import { WhitelistController } from '../controllers/whitelist.controller';

const router = Router();
const whitelistController = new WhitelistController();

router.get('/whiteList', whitelistController.getWhitelist);
router.post('/whiteList/add/:userId', middleware.verifyAdminSignature, whitelistController.addWhitelist);
router.delete('/whiteList/remove/:userId', middleware.verifyAdminSignature, whitelistController.removeWhitelist);

export default router;
