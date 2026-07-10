import { Router } from 'express';
import { WorkSpaceController } from '../controllers/workSpace.controller';
import { middleware } from '../middleware';

const router = Router();
const workSpaceController = new WorkSpaceController();

router.get('/get', middleware.verifySignature, workSpaceController.getWorkSpaces);
router.post('/getAllWorkSpaces', middleware.verifyAdminSignature, workSpaceController.getAllWorkSpaces)
router.post('/createWorkSpace', middleware.verifySignature, workSpaceController.createWorkSpace);
router.post('/createDoc/:workSpaceId', middleware.verifySignature, workSpaceController.createDoc);
// router.put('/updateDocsContent/:workSpaceId', middleware.verifySignature, workSpaceController.updateDocsContent)
router.delete('/deleteDocsContent/:workSpaceId/:docId', middleware.verifySignature, workSpaceController.deleteDocs)
router.delete('/deleteWorkSpace/:workSpaceId', middleware.verifySignature, workSpaceController.deleteWorkSpace);
router.put('/renameWorkSpace/:workSpaceId', middleware.verifySignature, workSpaceController.renameWorkSpace);
router.post('/invite/:workSpaceId', middleware.verifySignature, workSpaceController.InviteMember);
router.post('/updateSummary/:workSpaceId/:chatId', middleware.verifySignature, workSpaceController.updateSummary);
router.post('/updateDoc/:workSpaceId/:docId', middleware.verifySignature, workSpaceController.updateDocsContent)
router.get('/currentWorkSpace/:workSpaceId', middleware.verifySignature, workSpaceController.getWorkSpaceById)

router.post('/editSummary/:workSpaceId', middleware.verifySignature, workSpaceController.editSummary)

export default router; 