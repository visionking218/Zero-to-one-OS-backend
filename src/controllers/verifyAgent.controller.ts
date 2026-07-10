import { Request, Response } from 'express';
import { verifyAgentService, adminService, errorService } from '../services';

export class VerifyAgentController {
    async createAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await verifyAgentService.createVerifyAgent(req.body);
            res.status(201).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error creating agent', error });
        }
    }

    async getAllVerifyAgents(req: Request, res: Response): Promise<void> {
        try {
            let agents: any
                agents = await verifyAgentService.getUserVerifyAgents();
            res.status(200).json(agents);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agents', error });
        }
    }

    async getAllVerifyAgentsWithAdmin(req: Request, res: Response): Promise<void> {
        try {
            const agents = await verifyAgentService.getAllVerifyAgentsWithAdmin();
            res.status(200).json(agents);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agents', error });
        }
    }

    async getVerifyAgentById(req: Request, res: Response): Promise<void> {
        try {
            const agent = await verifyAgentService.getVerifyAgentById(req.params.id);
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
            const agent = await verifyAgentService.getVerifyAgentByIdWithAdmin(req.params.id);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agent', error });
        }
    }

    async updateVerifyAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await verifyAgentService.updateVerifyAgent(req.params.id, req.body);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error updating agent', error });
        }
    }

    async deleteVerifyAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await verifyAgentService.deleteVerifyAgent(req.params.id);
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
            const agent = await verifyAgentService.incrementLike(req.params.id, req.body.userId);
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
            const agent = await verifyAgentService.switchVerifyAgentStatus(req.params.id, req.body.status);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error switching agent status', error });
        }
    }
}
