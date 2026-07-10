import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { middleware } from '../middleware';
import { WhitelistController } from '../controllers/whitelist.controller';
import { UserController } from '../controllers/user.controller';
import { VerifyAgentController } from '../controllers/verifyAgent.controller';
import { DiscussionAgentController } from '../controllers/discussionAgent.controller';
import { WorkSpaceController } from '../controllers/workSpace.controller';
import { BrainstormAgentController } from '../controllers/brainstormAgent.controlloer';

const router = Router();
const adminController = new AdminController();
const whitelistController = new WhitelistController();
const userController = new UserController();
const verifyAgentController = new VerifyAgentController();
const discussionAgentController = new DiscussionAgentController();
const brainstormAgentController = new BrainstormAgentController();
const workSpaceController = new WorkSpaceController()

router.get('/getAllAdmin',  adminController.getAdminUsers);
router.get('/googleAuth', adminController.googleAuthForAdmin)
router.post('/google/login',  adminController.googleLoginForAdmin)
router.post('', middleware.verifyAdminSignature,  adminController.addAdminUser);
router.delete('/:email', middleware.verifyAdminSignature, adminController.removeAdminUser);
router.post('/subscribe/:userId', middleware.verifyAdminSignature, adminController.subscribeByAdmin);
router.post('/unsubscribe/:userId', middleware.verifyAdminSignature, adminController.unsubscribeByAdmin);
router.delete('/user/:userId', middleware.verifyAdminSignature, adminController.deleteUserByAdmin);
router.put('/switchTester/:userId', middleware.verifyAdminSignature, adminController.switchTester);
router.get('/verify/get', middleware.verifyAdminSignature, verifyAgentController.getAllVerifyAgentsWithAdmin);
router.get('/discussion/get', middleware.verifyAdminSignature, discussionAgentController.getAllDiscussionAgentsWithAdmin);
router.get('/brainstorm/get', middleware.verifyAdminSignature, brainstormAgentController.getAllBrainstormAgentsWithAdmin);
router.get('/workspacesById/:workSpaceId', middleware.verifyAdminSignature, workSpaceController.getWorkSpaceById);

router.get('/whiteList', middleware.verifyAdminSignature, whitelistController.getWhitelist);
router.post('/whiteList/add/:userId', middleware.verifyAdminSignature, whitelistController.addWhitelist);
router.delete('/whiteList/remove/:userId', middleware.verifyAdminSignature, whitelistController.removeWhitelist);


export default router;
