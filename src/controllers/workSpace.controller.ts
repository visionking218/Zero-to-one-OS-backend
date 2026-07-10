import { Request, Response } from 'express';
import { workSpaceService } from '../services';

export class WorkSpaceController {

    async createWorkSpace(req: Request, res: Response) {
        try {
            const { message } = req.body;
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'User userId is required' });
                return;
            }
            if (!message) {
                res.status(400).json({ message: 'User can not workSpace' });
                return;
            }
            const result = await workSpaceService.createWorkSpace(message, userId);
            res.json(result);
        } catch (error: any) {
            console.log("CreateWorkSpace", error.message);
            res.status(500).json({ message: 'WorkSpace creating error', error });
        }
    }

    async getAllWorkSpaces(req: Request, res: Response) {
        try {
            const {page} = req.body;
            const workSpaces = await workSpaceService.getAllWorkSpaces(page);
            res.json(workSpaces);
        } catch (error: any) {
            console.log("getAllWorkSpaces", error.message);
            res.status(500).json({ message: 'WorkSpace getting error', error });
        }
    }

    async getWorkSpaces(req: Request, res: Response) {
        try {
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'User userId is required' });
                return;
            }
            const workSpaces = await workSpaceService.getWorkSpaces(userId);
            res.json(workSpaces);
        } catch (error) {
            res.status(500).json({ message: 'WorkSpace getting error', error });
        }
    }

    async getWorkSpaceById(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            const workSpace = await workSpaceService.getWorkSpaceById(workSpaceId);
            res.json(workSpace);
        } catch (error) {
            res.status(500).json({ message: 'WorkSpace getting error', error });
        }
    }

    // async createWhitePaper(req: Request, res: Response) {
    //     try {
    //         const { workSpaceId } = req.params;
    //         const { chatIds } = req.body
    //         console.log("req.body", req.body)
    //         const whitePaper = await workSpaceService.createWhitePaper(workSpaceId, chatIds);
    //         console.log("whitePaper", whitePaper)
    //         res.json(whitePaper);
    //     } catch (error) {
    //         res.status(500).json({ message: 'Create WhitePaper error', error });
    //     }
    // }

    // async createPitchDeck(req: Request, res: Response) {
    //     try {
    //         const { workSpaceId } = req.params;
    //         const { chatIds } = req.body
    //         const pitchDeck = await workSpaceService.createPitchDeck(workSpaceId, chatIds);
    //         console.log("createPitchDeck", pitchDeck)
    //         res.json(pitchDeck);
    //     } catch (error) {
    //         res.status(500).json({ message: 'Create WhitePaper error', error });
    //     }
    // }

    // async createMarketingStrategy(req: Request, res: Response) {
    //     try {
    //         const { workSpaceId } = req.params;
    //         const { chatIds } = req.body
    //         const marketing = await workSpaceService.createMarketing(workSpaceId, chatIds);
    //         console.log("createMarketing", marketing)
    //         res.json(marketing);
    //     } catch (error) {
    //         res.status(500).json({ message: 'Create WhitePaper error', error });
    //     }
    // }

    async createDoc(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            const { chatIds, userInstruction } = req.body
            const docContent = await workSpaceService.createDoc(workSpaceId, chatIds, userInstruction);
            res.json(docContent);
        } catch (error) {
            res.status(500).json({ message: 'Create Doc error', error });
        }
    }

    async updateDocsContent(req: Request, res: Response) {
        try {
            const { workSpaceId, docId } = req.params;
            const {userInstruction} = req.body;
            const result = await workSpaceService.updateDocContent(workSpaceId, docId, userInstruction);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ message: 'Update Docs error', error });
        }
    }

    async editSummary(req: Request, res: Response) {
        try {
            const {workSpaceId} = req.params;
            const {text} = req.body;
            const result = await workSpaceService.editSummary(workSpaceId, text);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ message: 'Update Docs error', error });
        }
    }

    async deleteDocs(req: Request, res: Response) {
        try {
            const { workSpaceId, docId } = req.params;
            if (!workSpaceId || !docId) {
                res.status(400).json({ message: 'workSpaceId and docId are required' });
                return;
            }
            await workSpaceService.deleteDocs(docId, workSpaceId);
            res.json({ message: 'Document deleted successfully' });
        } catch (error: any) {
            res.status(500).json({ message: 'Delete Docs error', error });
        }
    }

    async renameWorkSpace(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            const { name } = req.body;
            const result = await workSpaceService.renameWorkSpace(workSpaceId, name);
            res.json(result);
        } catch (error: any) {
            res.status(500).json({ message: 'Rename WorkSpace error', error });
        }
    }

    async deleteWorkSpace(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            if (!workSpaceId) {
                res.status(400).json({ message: 'workSpaceId are required' });
                return;
            }
            await workSpaceService.deleteWorkSpace(workSpaceId);
            res.json({ message: 'WorkSpace deleted successfully' });
        } catch (error: any) {
            res.status(500).json({ message: 'Delete WorkSpace error', error });
        }
    }

    // async InviteMember(req: Request, res: Response) {
    //     try {
    //         const { workSpaceId } = req.params;
    //         const { memberEmail } = req.body;
    //         const userId = req.userId;
    //         console.log("parameter", typeof(workSpaceId), typeof(memberEmail))
    //         if (!userId) {
    //             res.status(400).json({ message: 'User userId is required' });
    //             return;
    //         }
    //         const result = await workSpaceService.InviteMember(workSpaceId, memberEmail, userId);
    //         console.log("result", result);
    //         res.json(result);
    //     } catch (error: any) {
    //         console.log("InviteMember error", error.message);
    //         res.status(500).json({ error });
    //     }
    // }
    async InviteMember(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            const { memberEmail } = req.body;
            const userId = req.userId;

            if (!userId) {
                return res.status(400).json({ message: 'User userId is required' });
            }

            const result = await workSpaceService.InviteMember(workSpaceId, memberEmail, userId);
            res.status(200).json(result);
        } catch (error: any) {
            console.log("InviteMember error:", error.message);

            res.status(500).json({ error: error.message });
        }
    }

    async updateSummary(req: Request, res: Response): Promise<void> {
        try {
            const { workSpaceId, chatId } = req.params;
            const summray = await workSpaceService.updateSummary(workSpaceId, chatId);
            console.log("summary", summray)
            res.json(summray)
        } catch (error: any) {

        }
    }
}