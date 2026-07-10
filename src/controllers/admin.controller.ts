import { Request, Response } from 'express';
import { adminService, errorService, userService } from '../services';

export class AdminController {
    async getAdminUsers(req: Request, res: Response) {
        try {
            const users = await adminService.getAdminUsers();
            console.log("users", users)
            res.json(users);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error getting admin users' });
        }
    }

    async googleAuthForAdmin(req: Request, res: Response) {
        try {
            const url = await adminService.googleAuthForAdmin();
            res.json(url);
        } catch (error: any) {
            res.status(500).json({ message: 'Error getting admin users' });
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error getting admin users' });
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error getting admin users' });
        }
    }

    async googleLoginForAdmin(req: Request, res: Response) {
        try {
            const { code } = req.body;
            console.log("code", code)
            const user = await adminService.googleLoginForAdmin(code);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error logging in with Google', error });
        }
    }

    async addAdminUser(req: Request, res: Response) {
        try {
            const { email } = req.body;
            console.log("email", email)
            const user = await adminService.addAdminUser(email);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error adding admin user' });
        }
    }

    async deleteUserByAdmin(req: Request, res: Response) {
        try {
            const { userId } = req.params;
            console.log("deleteUserByAdmin", userId);
            const user = await userService.deleteUser(userId);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error deleting user' });
        }
    }

    async removeAdminUser(req: Request, res: Response) {
        try {
            const { email } = req.params;
            const user = await adminService.removeAdminUser(email);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error removing admin user' });
        }
    }
    async subscribeByAdmin(req: Request, res: Response) {
        try {
            const { userId } = req.params;
            const user = await userService.subscribeUser(userId);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error subscribing to agent', error });
        }
    }
    async unsubscribeByAdmin(req: Request, res: Response) {
        try {
            const { userId } = req.params;
            const user = await userService.unsubscribeUser(userId);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error unsubscribing from agent', error });
        }
    }

    async switchTester(req: Request, res: Response) {
        try {
            const { userAddress } = req.params;
            const { status }: { status: Boolean } = req.body
            const user = await adminService.switchTester(userAddress, status);
            res.json(user);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("admin", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error unsubscribing from agent', error });
        }
    }
}