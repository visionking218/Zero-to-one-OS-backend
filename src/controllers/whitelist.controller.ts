import { Request, Response } from 'express';
import {  errorService, whitelistService } from '../services';

export class WhitelistController {
    async getWhitelist(req: Request, res: Response) {
        try {
            const users = await whitelistService.getWhitelist();
            res.json(users);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("whitelist", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error getting whitelist' });
        }
    }

    async addWhitelist(req: Request, res: Response) {
        try {
            const { userId } = req.params;
            const user = await whitelistService.addWhitelist(userId);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("whitelist", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error adding whitelist' });
        }
    }

    async removeWhitelist(req: Request, res: Response) {
        try {
            const { userId } = req.params;
            const user = await whitelistService.removeWhitelist(userId);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("whitelist", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error removing whitelist' });
        }
    }




}