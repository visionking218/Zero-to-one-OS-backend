import { ruleService } from '.';
import { Item, Chat, User, Reward } from '../models';

export class ItemService {
    async createItem(userId: string) {
        const existingItem = await Item.findOne({ userId });
        if (!!existingItem) {
            return existingItem;
        }

        const item = new Item({
            userId,
            revealableCount: 1,
        });
        return await item.save();
    }

    async getAllItems() {
        const items = await Item.find();
        return items;
    }

    async inceaseItem(userId: string, itemId: number) {
        console.log("userId", userId);
        console.log("itemId", itemId);
        const item = await Item.findOne({ userId });
        console.log("item", item);
        if (!item) throw new Error('Item not found');
        itemId = Number(itemId);

        const update: {
            revealableCount?: number;
            extraMessageCount?: number;
            extraAttemptCount?: number;
            tokenReceivableCount?: number;
            specialCount?: number;
            skillCards?: number;
        } = {};
        switch (itemId) {
            case 1:
                update['revealableCount'] = item.revealableCount + 1;
                console.log("increase revealableCount", update);
                break;
            case 2:
                update['extraMessageCount'] = item.extraMessageCount + 1;
                console.log("increase extraMessageCount", update);
                break;
            case 3:
                update['extraAttemptCount'] = item.extraAttemptCount + 1;
                console.log("increase extraAttemptCount", update);
                break;
            // case 4:
            //     update['tokenReceivableCount'] = item.tokenReceivableCount + 1;
            //     console.log("increase tokenReceivableCount", update);
            //     break;
            // case 5:
            //     update['specialCount'] = item.specialCount + 1;
            //     console.log("increase specialCount", update);
            //     break;
            // case 6:
            //     update['skillCards'] = (item.skillCards as unknown as number) + 1;
            //     break;
        }

        return await Item.findOneAndUpdate(
            { userId },
            { $set: update },
            { new: true }
        );
    }

    async decreaseItem(userId: string, itemId: number) {
        const item = await Item.findOne({ userId });
        if (!item) throw new Error('Item not found');
        itemId = Number(itemId);

        const update: {
            revealableCount?: number;
            extraMessageCount?: number;
            extraAttemptCount?: number;
            tokenReceivableCount?: number;
            specialCount?: number;
            skillCards?: number;
        } = {};
        switch (itemId) {
            case 1:
                if (item.revealableCount > 0) {
                    update['revealableCount'] = item.revealableCount - 1;
                }
                break;
            case 2:
                if (item.extraMessageCount > 0) {
                    update['extraMessageCount'] = item.extraMessageCount - 1;
                }
                break;
            case 3:
                if (item.extraAttemptCount > 0) {
                    update['extraAttemptCount'] = item.extraAttemptCount - 1;
                }
                break;
            case 4:
                if (item.tokenReceivableCount > 0) {
                    update['tokenReceivableCount'] = item.tokenReceivableCount - 1;
                }
                break;
            case 5:
                if (item.specialCount > 0) {
                    update['specialCount'] = item.specialCount - 1;
                }
                break;
            // case 6:
            //     update['skillCards'] = (item.skillCards as unknown as number) - 1;
            //     break;
        }

        return await Item.findOneAndUpdate(
            { userId },
            { $set: update },
            { new: true }
        );
    }

    async addSkillItem(userId: string, skillName: string) {
        const item = await Item.findOne({ userId });
        if (!item) throw new Error('Item not found');
console.log("item", item);
        item.skillCards.push(skillName);
        return await Item.findOneAndUpdate({ userId }, item, { new: true })
    }

    async checkItem(userId: string, itemId: number) {

        const data: any = await this.getValueFromId(itemId, userId);
        console.log("data", data);
        if (data > 0) return true;
        return false
    }

    async useItemRole(itemId: number, agentId: string, owner: string) {

        switch (itemId) {
            case 1: this.revealCardRole(agentId, owner, itemId); break;
            case 2: this.extraMessageCardRole(agentId, owner, itemId); break;
            case 3: this.extraAttemptCardRole(owner, itemId); break;
            case 4: this.tokenReceivableCardRole(owner, itemId); break;
            // case 5: this.specialCardRole(agentId, owner);
            // case 6: this.skillCardRole(agentId, owner);
        }
    }

    async getValueFromId(itemId: Number, userId: string) {
        const item: any = await Item.findOne({ userId });

        switch (itemId) {
            case 1: {
                return item.revealableCount;
            }
            case 2: {
                return item.extraMessageCount;
            }
            case 3: {
                return item.extraAttemptCount;
            }
            case 4: {
                return item.tokenReceivableCount;
            }
            case 5: {
                return item.specialCount;
            }
            // case 6: {
            //     return item?.skillCards;
            // }
        }
    }

    async revealCardRole(agentId: string, userId: string, itemId: number) {
        const userChat = await Chat.find({ userId, agentId });
        if (!userChat) throw new Error("User didn't create chat");

        const filteredChat = await userChat.filter((chat:any) => chat.progress.state === "chatting");
        // const id = filteredChat[0].id;

        // const result = await Chat.findOneAndUpdate(
        //     { id: id },
        //     { $set: { 'progress.isRevealable': true } },
        //     { new: true }
        // );
        await this.decreaseItem(userId, itemId)
        // return result;
        return filteredChat;
    }

    async extraMessageCardRole(agentId: string, userId: string, itemId: number) {
        const userChat = await Chat.findOne({ userId, agentId });
        console.log("userChat", userChat);
        if (!userChat) throw new Error("User didn't create chat");
        const result = await Chat.findOneAndUpdate(
            { userId, agentId },
            {
                $inc: { maxChatCount: 5 },
                $set: { 'progress.state': 'chatting' }
            },
            { new: true }
        );

        await this.decreaseItem(userId, itemId)
        return result;
    }

    async extraAttemptCardRole(userId: string, itemId: number) {
        const userMission = await User.findOne({ userId: userId });
        if (!userMission) throw new Error("User didn't create account");
        const result = await User.findOneAndUpdate(
            { userId: userId },
            { $inc: { maxAccessMissionCount: 1 } },
            { new: true },
        );

        await this.decreaseItem(userId, itemId)
        return result;
    }

    async tokenReceivableCardRole(userId: string, itemId: number) {
        await this.decreaseItem(userId, itemId)
    }

    async increaseTMBTokenBalance(userId: string, amount: number) {
        const item = await Item.findOne({ userId });
        if (!item) throw new Error('Item not found');
        item.TMBTokenBalance += amount;
        return await item.save();
    }
}
