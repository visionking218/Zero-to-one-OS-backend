import { Router } from 'express';
import { ChatController } from '../controllers/chat.controller';
import { middleware } from '../middleware';

const router = Router();
const chatController = new ChatController();

router.post('/create', middleware.verifySignature, chatController.createChat);
router.get('/get', middleware.verifySignature, chatController.getChatByUSerId);
router.get('/:chatId', middleware.verifySignature, chatController.getChatByIdWithUser);
router.get('/admin/:chatId', middleware.verifyAdminSignature, chatController.getChatById)
router.get('/:agentId/:userId/:workSpaceId', middleware.verifySignature, chatController.getChatByWorkSpaceId);
router.put('/:agentId/:userId/:workSpaceId/:chatId', middleware.verifySignature, chatController.chat);
router.post('/:agentId/:userId/:workSpaceId/restart', middleware.verifySignature, chatController.restartChat);
router.get('/reasonMessage/:chatId', middleware.verifySignature, chatController.getReasonMessage);
router.get('/revealState/:chatId', middleware.verifySignature, chatController.getRevealState);
router.get('/chat_share/:sharedId', chatController.getSharedChat);
router.post('/getAllChat', middleware.verifyAdminSignature, chatController.getAllChatsWithAdmin)
router.post('/sharedChat/:chatId', middleware.verifySignature, chatController.createSharedChat);
router.delete('/delete/:chatId', middleware.verifySignature, chatController.deleteChat);
router.post('/editChat/:userId/:chatId/:contentId', middleware.verifySignature, chatController.editChat)
router.get('/chatList/:workSpaceId', middleware.verifySignature, chatController.getChatListByWorkSpaceId);

//audioChat

router.post('/get-hume-token', middleware.verifySignature, chatController.getAccesssTokenForEVI);
router.post('/completions', middleware.verifySignature, chatController.audioChat)

export default router; 