// import { Request, Response } from 'express';
// import { chatService, ruleService, errorService, userService } from '../services';
// import { blockchain } from '../blockchain';

// export class RewardController {
//     async createReward(req: Request, res: Response) {
//         try {
//             const reward = await rewardService.createReward(req.body);
//             res.json(reward);
//         } catch (error: any) {
//             console.log("createReward", error.message);
//             if (req.userId) {
//                 await errorService.createError("reward", error.message, req.userId || "unknown");
//             }
//             res.status(500).json({ message: 'Error creating reward' });
//         }
//     }

//     async getAllRewards(req: Request, res: Response) {
//         try {
//             const rewards = await rewardService.getRewards();
//             res.json(rewards);
//         } catch (error: any) {
//             if (req.userId) {
//                 await errorService.createError("reward", error.message, req.userId || "unknown");
//             }
//             res.status(500).json({ message: 'Error fetching rewards', error });
//         }
//     }

//     async getRewardById(req: Request, res: Response) {
//         try {
//             const reward = await rewardService.getRewardById(req.params.id);
//             if (!reward) {
//                 return res.status(404).json({ message: 'Reward not found' });
//             }
//             res.json(reward);
//         } catch (error: any) {
//             if (req.userId) {
//                 await errorService.createError("reward", error.message, req.userId || "unknown");
//             }
//             res.status(500).json({ message: 'Error fetching reward', error });
//         }
//     }

//     async removeReward(req: Request, res: Response) {
//         try {
//             const reward = await rewardService.removeReward(req.params.id);
//             if (!reward) {
//                 return res.status(404).json({ message: 'Reward not found' });
//             }
//             res.json({ message: 'Reward deleted successfully' });
//         } catch (error: any) {
//             if (req.userId) {
//                 await errorService.createError("reward", error.message, req.userId || "unknown");
//             }
//             res.status(500).json({ message: 'Error deleting reward', error });
//         }
//     }

//     async getMintPermission(req: Request, res: Response) {
//         try {
//             const userAddress = req.userAddress as string;
//             const { agentId, itemName } = req.params;

//             const cards = ruleService.getCards();
//             // const itemId = Object.keys(cards).find(key => cards[key as keyof typeof cards] === itemName);
//             const itemId: any = Object.entries(cards).find(([_, value]) => value === itemName)?.[0];
//             if (!itemId) {
//                 return res.status(400).json({ message: 'Invalid item name' });
//             }

//             const isMintable = await rewardService.checkItem(agentId, userAddress, itemId);

//             if (!isMintable) {
//                 return res.status(401).json({ message: "User doesn't have item" });
//             }

//             const signature = await blockchain.getAdminSignature(agentId, userAddress);
//             return res.status(200).json({ signature, itemId });
//         } catch (error: any) {
//             if (req.userAddress) {
//                 await errorService.createError("reward", error.message, req.userAddress || "unknown");
//             }
//             res.status(500).json({ message: error.message });
//         }
//     }

//     async getUsePermission(req: Request, res: Response) {
//         try {
//             const userAddress = req.userAddress as string;
//             const { agentId, itemName } = req.params;

//             const cards = ruleService.getCards();
//             // const itemId = Object.keys(cards).find(key => cards[key as keyof typeof cards] === itemName);
//             const itemId: any = Object.entries(cards).find(([_, value]) => value === itemName)?.[0];
//             if (!itemId) {
//                 return res.status(400).json({ message: 'Invalid item name' });
//             }

//             const signature = await blockchain.getAdminSignature(agentId, userAddress);
//             console.log("signature", signature);
//             return res.status(200).json({ signature, itemId });
//         } catch (error: any) {
//             if (req.userAddress) {
//                 await errorService.createError("reward", error.message, req.userAddress || "unknown");
//             }
//             res.status(500).json({ message: error.message });
//         }
//     }

//     async getMintSkillPermission(req: Request, res: Response) {
//         try {
//             const userAddress = req.userAddress as string;
//             const { agentId, skillName, userId } = req.params;

//             const isMintable = await rewardService.checkSkillItem(agentId, userId, skillName);
//             if (!isMintable) {
//                 return res.status(401).json({ message: "User doesn't have item" });
//             }
//             const permissionSignature = await blockchain.getAdminSkillSignature(agentId, userAddress, skillName);
//             return res.status(200).json(permissionSignature);
//         } catch (error: any) {
//             if (req.userAddress) {
//                 await errorService.createError("reward", error.message, req.userAddress || "unknown");
//             }
//             res.status(500).json({ message: error.message });
//         }
//     }

//     async getUseSkillPermission(req: Request, res: Response) {
//         try {
//             const userAddress = req.userAddress as string;
//             const { agentId, skillName } = req.params;

//             const permissionSignature = await blockchain.getAdminSkillSignature(agentId, userAddress, skillName);
//             return res.status(200).json(permissionSignature);
//         } catch (error: any) {
//             if (req.userAddress) {
//                 await errorService.createError("reward", error.message, req.userAddress || "unknown");
//             }
//             res.status(500).json({ message: error.message });
//         }
//     }

//     async claimItemReward(req: Request, res: Response) {
//         try {
//             const { agentId, itemName, userId } = req.params;

//             const user = await userService.isAccountType(userId);
//             if (!user) throw new Error('You need to buy premium account to claim NFT');

//             if (user.lastSubscribeDate < new Date().getTime()) {
//                 await userService.changeAccountType(userId, 'free');
//                 throw new Error('Your account has expired, please buy premium account to claim NFT');
//             }

//             const cards = ruleService.getCards();
//             let itemId: any = Object.entries(cards).find(([_, value]) => value === itemName)?.[0];
//             if (!itemId) {
//                 return res.status(400).json({ message: 'Invalid item name' });
//             }
//             itemId = Number(itemId);

//             const mintedReward = await rewardService.claimItemReward(agentId, userId, itemId);
//             return res.status(200).json(mintedReward);
//         } catch (error: any) {
//             if (req.userId) {
//                 await errorService.createError("reward", error.message, req.userId || "unknown");
//             }
//             res.status(500).json({ message: error.message });
//         }
//     }

// }