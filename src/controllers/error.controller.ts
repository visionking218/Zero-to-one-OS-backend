import { Request, Response } from 'express';
import { errorService } from '../services';

export class ErrorController {

    async createError(req: Request, res: Response) {
        try {
            const { type, description } = req.body;
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'User userId is required' });
                return;
            }
            const error = await errorService.createError(type, description, userId);
            res.json(error);
        } catch (error) {
            res.status(500).json({ message: 'Error creating error', error });
        }
    }

    async getErrors(req: Request, res: Response) {
        try {
            const errors = await errorService.getErrors();  
            res.json(errors);
        } catch (error) {
            res.status(500).json({ message: 'Error getting errors', error });
        }
    }
}