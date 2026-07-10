import { Request, Response } from 'express';
import {brainstormAgentService, errorService } from '../services';

export class BrainstormAgentController {
    async createAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.createBrainstormAgent(req.body);
            res.status(201).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error creating agent', error });
        }
    }

    async getAllBrainstormAgents(req: Request, res: Response): Promise<void> {
        try {
            let agents: any
                agents = await brainstormAgentService.getUserBrainstormAgents();
            res.status(200).json(agents);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agents', error });
        }
    }

    async getAllBrainstormAgentsWithAdmin(req: Request, res: Response): Promise<void> {
        try {
            const agents = await brainstormAgentService.getAllBrainstormAgentsWithAdmin();
            console.log("brainstorm", agents)
            res.status(200).json(agents);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agents', error });
        }
    }

    async getBrainstormAgentById(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.getBrainstormAgentById(req.params.id);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agent', error });
        }
    }

    async getAgentByIdWithAdmin(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.getBrainstormAgentByIdWithAdmin(req.params.id);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agent', error });
        }
    }

    async updateBrainstormAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.updateBrainstormAgent(req.params.id, req.body);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error updating agent', error });
        }
    }

    async deleteBrainstormAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.deleteBrainstormAgent(req.params.id);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error deleting agent', error });
        }
    }

    async incrementLike(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.incrementLike(req.params.id, req.body.userId);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error incrementing like', error });
        }
        }

        async switchAgentStatus(req: Request, res: Response): Promise<void> {
        try {
            const agent = await brainstormAgentService.switchBrainstormAgentStatus(req.params.id, req.body.status);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error switching agent status', error });
        }
    }
}
