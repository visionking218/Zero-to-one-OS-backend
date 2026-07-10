import { Request, Response } from 'express';
import { discussionAgentService, adminService, errorService } from '../services';

export class DiscussionAgentController {
    async createAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await discussionAgentService.createDiscussionAgent(req.body);
            res.status(201).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error creating agent', error });
        }
    }

    async getAllDiscussionAgents(req: Request, res: Response): Promise<void> {
        try {
            let agents: any
                agents = await discussionAgentService.getUserDiscussionAgents();
            res.status(200).json(agents);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agents', error });
        }
    }

    async getAllDiscussionAgentsWithAdmin(req: Request, res: Response): Promise<void> {
        try {
            const agents = await discussionAgentService.getAllDiscussionAgentsWithAdmin();
            res.status(200).json(agents);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agents', error });
        }
    }

    async getDiscussionAgentById(req: Request, res: Response): Promise<void> {
        try {
            const agent = await discussionAgentService.getDiscussionAgentById(req.params.id);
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
            const agent = await discussionAgentService.getDiscussionAgentByIdWithAdmin(req.params.id);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching agent', error });
        }
    }

    async updateDiscussionAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await discussionAgentService.updateDiscussionAgent(req.params.id, req.body);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error updating agent', error });
        }
    }

    async deleteDiscussionAgent(req: Request, res: Response): Promise<void> {
        try {
            const agent = await discussionAgentService.deleteDiscussionAgent(req.params.id);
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
            const agent = await discussionAgentService.incrementLike(req.params.id, req.body.userId);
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
            const agent = await discussionAgentService.switchDiscussionAgentStatus(req.params.id, req.body.status);
            res.status(200).json(agent);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("agent", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error switching agent status', error });
        }
    }
}
