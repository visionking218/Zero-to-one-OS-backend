import { User, Whitelist } from '../models';
import { v4 as uuidv4 } from 'uuid';
export class WhitelistService {
    async getWhitelist() {
        return await Whitelist.find();
    }

    async getWhitelistByAddress(userId: string) {
        return await Whitelist.findOne({ userId });
    }

    async addWhitelist(userId: string) {
        const user = await Whitelist.findOne({ userId });
        if (user) {
            return user;
        }
        const id = uuidv4();

        const newWhitelist = new Whitelist({
            id,
            userId,
        });
        return await newWhitelist.save();
    }

    async removeWhitelist(userId: string) {
        const user = await Whitelist.findOne({ userId });
        if (user) {
            return await Whitelist.findOneAndDelete({ userId });
        }
        throw new Error("You are not in the whitelist");
    }

    async isWhitelist(userId: string) {
        const user: any = await Whitelist.findOne({ userId });
        if (!user) return false;
        return true;
    }

}