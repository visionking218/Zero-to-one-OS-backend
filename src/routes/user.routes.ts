import { Router } from 'express';
import multer from "multer";
import path from "path";

import { UserController } from '../controllers/user.controller';
import { middleware } from '../middleware';

const router = Router();
const storage = multer.diskStorage({
    destination: (req: Express.Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
        cb(null, "./src/assets"); // Save files in 'uploads' folder
    },
    filename: (req: Express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
        const nameWithoutExtension = path.parse(file.originalname).name;
        cb(null, nameWithoutExtension);
    },
});

const userController = new UserController();

const upload = multer({ storage });

router.get('/get', middleware.verifyAdminSignature, userController.getAllUsers);
router.put('/:userId', middleware.verifySignature, userController.updateUsername);
router.post("/changeAvatar/:userId", upload.single("avatar"), middleware.verifySignature, userController.changeAvatar);
router.put("/changeUsername/:userId", middleware.verifySignature, userController.changeUsername);
router.post("/changeBio/:userId", middleware.verifySignature, userController.changeBio);
router.post("/getUserInfo", middleware.verifySignature, userController.getUserInfo);
router.post("/email/signup", userController.emailSignup);
router.post("/email/verify", userController.emailVerify);
router.post("/email/resend-verification", userController.resendVerificationCode);
router.post("/email/login", userController.emailLogin);
router.post("/googlelogin", userController.googleLogin)
router.get("/googleAuth", userController.googleAuth);
router.post("/forgot/password", userController.forgotPassword);
router.post("/reset/password", userController.resetPassword);

export default router; 