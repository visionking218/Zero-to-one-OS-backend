import { Router } from 'express';
import multer from "multer";
import path from "path";
import { middleware } from '../middleware';
import { ImageController } from '../controllers/image.controller';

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

const imageController = new ImageController();
const upload = multer({ storage });

router.post('/create', middleware.verifyAdminSignature, imageController.createImage);
router.post("/changeImage", upload.single("AgentImage"), middleware.verifyAdminSignature, imageController.changeImage);

export default router; 