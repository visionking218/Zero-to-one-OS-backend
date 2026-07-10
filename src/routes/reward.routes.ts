import { Router } from 'express';
import { RewardController } from '../controllers/reward.controller';
import { middleware } from '../middleware';
import { ItemController } from '../controllers/item.controller';

const router = Router();
const rewardController = new RewardController();
const itemController = new ItemController();

router.get('/reward', rewardController.getAllRewards);
router.get('/reward/item', itemController.getAllItems);
router.get('/reward/permission/:agentId/:itemName', middleware.verifySignature, rewardController.getMintPermission);
router.get('/reward/permission/skill/:agentId/:skillName/:userId', middleware.verifySignature, rewardController.getMintSkillPermission);

router.get('/reward/permission/use/:agentId/:itemName', middleware.verifySignature, rewardController.getUsePermission);
router.get('/reward/permission/skill/use/:agentId/:skillName', middleware.verifySignature, rewardController.getUseSkillPermission);

router.post('/reward/claim/:agentId/:itemName/:userId', middleware.verifySignature, rewardController.claimItemReward);
router.get('/reward/use/:agentId/:itemName/:userId', middleware.verifySignature, itemController.useItem);

export default router; 