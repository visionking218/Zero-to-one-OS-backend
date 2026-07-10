import { ethers } from "ethers";
import { AdminWallet } from "../contracts";
import { userService } from "../../services";

class BlockchainService {

    async getAdminSignature(agentId: string, playerAddress: string): Promise<string> {

        const user: any = await userService.isAccountTypeByUserAddress(playerAddress);
        if (!user) throw new Error('You need to buy premium account to claim NFT');

        if (user.lastSubscribeDate < new Date().getTime()) {
            await userService.changeAccountTypeByAddress(playerAddress, 'free');
            throw new Error('Your account has expired, please buy premium account to claim NFT');
        }

        const messageHash = ethers.utils.keccak256(ethers.utils.solidityPack(
            ["string", "address"],
            [agentId, playerAddress]
        ));
        return await AdminWallet.signMessage(ethers.utils.arrayify(messageHash));
    }

    async getAdminSkillSignature(agentId: string, playerAddress: string, skillName: string): Promise<{ signature: string, encoded: string }> {
        // Create message hash using keccak256
        const signature = await this.getAdminSignature(agentId, playerAddress);
        console.log("signature", signature)

        // Encode agentId and skillName
        const encoded = ethers.utils.defaultAbiCoder.encode(
            ["string", "string"],
            [agentId, skillName]
        );
        return {
            signature,
            encoded,
        };
    }
}

export { BlockchainService };