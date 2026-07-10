import { Request, Response } from 'express';
import { brainStormService, errorService } from '../services';

export class BrainStormController {

    async createBrainStorm(req: Request, res: Response) {
        try {
            const { currentWorkSpaceId } = req.params;
            const { name, mentors } = req.body;
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'User userId is required' });
                return;
            }
            const brainStorm = await brainStormService.createBrainStorm(name, mentors, currentWorkSpaceId, userId);
            res.json(brainStorm);
        } catch (error) {
            res.status(500).json({ message: error, error });
        }
    }

    async brainStormChatByUser(req: Request, res: Response) {
        try {
            const { brainStormId } = req.params;
            const { message, mentor } = req.body;
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'User userId is required' });
                return;
            }
            if (!mentor) {
                res.status(400).json({ message: 'Mentor is required' });
                return;
            }
            const brainStorm = await brainStormService.brainStormChatByUser(brainStormId, message, userId, mentor);
            res.json(brainStorm);
        } catch (error: any) {
            console.log("brainStormChatByUser", error.message);
            if (req.userId) {
                await errorService.createError("brainStormChatByUser", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }

    async brainStormChatByMentor(req: Request, res: Response) {
        try {
            const { brainStormId } = req.params;
            const { mentor } = req.body;
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'User userId is required' });
                return;
            }
            if (!mentor) {
                res.status(400).json({ message: 'Mentor is required' });
                return;
            }
            const brainStorm = await brainStormService.brainStormChatByMentor(brainStormId, userId, mentor);
            res.json(brainStorm);
        } catch (error: any) {
            console.log("brainStormChatByMentor", error.message);
            if (req.userId) {
                await errorService.createError("brainStormChatByMentor", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }

    async getBrainStormById(req: Request, res: Response) {
        try {
            const { brainStormId } = req.params;
            const brainStorm = await brainStormService.getBrainStormById(brainStormId);
            res.json(brainStorm);
        }
        catch (error: any) {
            console.log("getBrainStormById", error.message);
            if (req.userId) {
                await errorService.createError("getBrainStormById", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }

    async getBrainStormByIdWithUser(req: Request, res: Response) {
        try {
            const userId = req.userId;
            const { brainStormId } = req.params;
            if(!brainStormId || !userId) {
                res.status(400).json({message: 'chat not find chatId' });
                return;
            }
            const brainStorm = await brainStormService.getBrainStormByIdWithUser(brainStormId, userId);
            res.json(brainStorm);
        }
        catch (error: any) {
            console.log("getBrainStormById", error.message);
            if (req.userId) {
                await errorService.createError("getBrainStormById", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }

    async getBrainStormListByWorkSpaceId(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            const brainStormList = await brainStormService.getBrainStormListByWorkSpaceId(workSpaceId);
            res.json(brainStormList);
        }
        catch (error: any) {
            console.log("getBrainStormListByWorkSpaceId", error.message);
            if (req.userId) {
                await errorService.createError("getBrainStormListByWorkSpaceId", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }

    async deleteBrainStorm(req: Request, res: Response) {
        try {
            const { brainStormId } = req.params;
            await brainStormService.deleteBrainStorm(brainStormId);
            res.json({ message: 'Brain system deleted successfully' });
        }
        catch (error: any) {
            console.log("deleteBrainStorm", error.message);
            if (req.userId) {
                await errorService.createError("deleteBrainStorm", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }

    async getBrainStormList(req: Request, res: Response) {
        try {
            const brainStormList = await brainStormService.getAllBrainStormList();
            res.json(brainStormList);
        }
        catch (error: any) {
            console.log("getBrainStormList", error.message);
            if (req.userId) {
                await errorService.createError("getBrainStormList", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error, error });
        }
    }
}
export default BrainStormController;