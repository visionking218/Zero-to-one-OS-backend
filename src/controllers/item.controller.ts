import { Request, Response } from 'express';
import { adminService, ruleService, itemService, errorService } from '../services';
import { blockchain } from '../blockchain';


export class ItemController {

    async getAllItems(req: Request, res: Response) {
        try {
            const items = await itemService.getAllItems();
            return res.status(200).json(items);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("item", error.message, req.userId || "unknown");
            }
            return res.status(500).json({ message: error.message });
        }
    }

    // async useItem(req: Request, res: Response) {
    //     try {
    //         const {itemName, agentId } = req.body;
    //         const userId = req.userId as string;

    //         const cards = ruleService.getCards();
    //         const itemId: any = Object.entries(cards).find(([_, value]) => value === itemName)?.[0];
    //         if (!itemId) {
    //             return res.status(400).json({ message: 'Invalid item name' });
    //         }

    //         const result = await itemService.checkItem(userId, itemId);

    //         if(!result) res.status(400).json({message:`User don't have ${itemName}`})

    //         const permissionSignature = await blockchain.getAdminSignature(agentId, userId);
    //         return res.status(200).json({permissionSignature,itemId});

    //     } catch (error: any) {
    //         if (req.userId) {
    //             await errorService.createError("item", error.message, req.userId || "unknown");
    //         }
    //         return res.status(500).json({ message: error.message });
    //     }
    // }

    async useItem(req: Request, res: Response) {
        try {
            const { itemName, agentId, userId } = req.params;

            const cards = ruleService.getCards();
            let itemId: any = Object.entries(cards).find(([_, value]) => value === itemName)?.[0];
            if (!itemId) {
                return res.status(400).json({ message: 'Invalid item name' });
            }
            itemId = Number(itemId);

            const result = await itemService.checkItem(userId, itemId);

            if (!result) return res.status(400).json({ message: `User don't have ${itemName}` })

            const response = await itemService.useItemRole(itemId, agentId, userId);

            return res.status(200).json({ message: "Item used successfully" });

        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("item", error.message, req.userId || "unknown");
            }
            return res.status(500).json({ message: error.message });
        }
    }
}