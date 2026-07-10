import { Router } from 'express';
import { middleware } from '../middleware';
import { VerifyAgentController } from '../controllers/verifyAgent.controller';
import { DiscussionAgentController } from '../controllers/discussionAgent.controller';
import { BrainstormAgentController } from '../controllers/brainstormAgent.controlloer';


const router = Router();
const verifyAgentController = new VerifyAgentController();
const discussionAgentController = new DiscussionAgentController();
const brainstormAgentController = new BrainstormAgentController();

// Discussion Agent Routes
router.post('/discussion',  discussionAgentController.createAgent);
router.get('/discussion/get', discussionAgentController.getAllDiscussionAgents);
router.get('/discussion/:id',  discussionAgentController.getDiscussionAgentById);
router.get('/admin/discussion/:id', middleware.verifyAdminSignature, discussionAgentController.getAgentByIdWithAdmin);
router.put('/discussion/:id',  discussionAgentController.updateDiscussionAgent);
router.delete('/discussion/:id',  discussionAgentController.deleteDiscussionAgent);
router.put('/discussion/status/:id',  discussionAgentController.switchAgentStatus);

//brainstorm agent routes
router.post('/brainstorm',  brainstormAgentController.createAgent);
router.get('/brainstorm/get', brainstormAgentController.getAllBrainstormAgents);
router.get('/brainstorm/:id',  brainstormAgentController.getBrainstormAgentById);
router.get('/admin/brainstorm/:id', middleware.verifyAdminSignature, brainstormAgentController.getAgentByIdWithAdmin);
router.put('/brainstorm/:id',  brainstormAgentController.updateBrainstormAgent);
router.delete('/brainstorm/:id',  brainstormAgentController.deleteBrainstormAgent);
router.put('/brainstorm/status/:id',  brainstormAgentController.switchAgentStatus);
// Verify Agent Routes
router.post('/verify',  verifyAgentController.createAgent);
router.get('/verify/get', verifyAgentController.getAllVerifyAgents);
router.get('/verify/:id',  verifyAgentController.getVerifyAgentById);
router.get('/admin/verify/:id', middleware.verifyAdminSignature, verifyAgentController.getAgentByIdWithAdmin);
router.put('/verify/:id',  verifyAgentController.updateVerifyAgent);
router.delete('/verify/:id',  verifyAgentController.deleteVerifyAgent);
router.put('/verify/status/:id',  verifyAgentController.switchAgentStatus);

export default router; 