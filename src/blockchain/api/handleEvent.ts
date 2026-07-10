import { blockNumberDA } from "../data-access";
import { handleEvent } from "../../utils/blockHandler";
import { ChatgameContract, provider } from "../contracts";
import { rewardService, itemService, userService } from "../../services";
import { ethers } from "ethers";

interface BaseParams {
    times: number;
    provider: any;
    blockNumController: any;
}

interface TxDataObject {
    agentId: string;
    itemId: number,
    player: string;
}

const now = new Date()

const blockchainHandler = () => {
    const claimItemHandler = async (tx: any, id: string) => {
        try {
            let txData: TxDataObject = {
                agentId: tx.args.agentId,
                itemId: tx.args.itemId,
                player: tx.args.player,
            }

            console.log("claimReward :: ",
                "Agent ID:", txData.agentId,
                "Player:", txData.player,
                "ItemId:", txData.itemId,
                "Full args:", tx.args
            )

            let itemId = Number(txData.itemId);

            console.log("itemId", itemId);
            const isMintable = await rewardService.checkItem(txData.agentId, txData.player, itemId);
            console.log("isMintable", isMintable);
            if (!isMintable) throw new Error('Item already minted');

            const mintedReward: any = await rewardService.mintReward(txData.agentId, txData.player, itemId);

            console.log("mintedReward", mintedReward);
        } catch (error) {
            if (error instanceof Error) {
                console.error(error.message);
            } else {
                console.error('An unknown error occurred');
            }
        }
    }

    const removeItemdHandler = async (tx: any) => {
        try {
            let txData: any = {
                itemId: tx.args.itemId,
                userAddress: tx.args.owner,
                agentId: tx.args.agentId
            }

            console.log("removeReward :: ",
                "ItemId:", txData.itemId,
                "Owner:", txData.userAddress,
                "AgentId:", txData.agentId
            )

            let itemId = Number(txData.itemId);
            console.log("itemId1111111111", itemId);
            await itemService.useItemRole(itemId, txData.agentId, txData.userAddress);
        } catch (error) {
            if (error instanceof Error) {
                console.error(error.message);
            } else {
                console.error('An unknown error occurred');
            }
        }
    }

    const claimSkillHandler = async (tx: any) => {
        try {
            let txData: any = {
                itemId: tx.args.itemId,
                userAddress: tx.args.owner,
                agentId: tx.args.agentId,
                skillName: tx.args.skillName
            }

            console.log("removeReward :: ",
                "ItemId:", txData.itemId,
                "Owner:", txData.userAddress,
                "AgentId:", txData.agentId,
                "SkillName:", txData.skillName
            )

            const isMintable = await rewardService.checkSkillItemByAddress(txData.agentId, txData.userAddress, txData.skillName);
            console.log("isMintable", isMintable);
            if (!isMintable) throw new Error('Item already minted');

            await rewardService.mintSkillReward(txData.agentId, txData.userAddress, txData.skillName);
        } catch (error) {
            if (error instanceof Error) {
                console.error(error.message);
            } else {
                console.error('An unknown error occurred');
            }
        }
    }

    const subscribeUserHandler = async (tx: any) => {
        try {
            let txData: any = {
                userAddress: tx.args[0],
            }

            console.log("subscribeUserHandler :: ",
                "UserAddress:", tx.args[0],
                "Full args:", tx.args[0]
            )

            await userService.subscribeUser(txData.userAddress);
        } catch (error) {
            if (error instanceof Error) {
                console.error(error.message);
            } else {
                console.error('An unknown error occurred');
            }

        }
    }
        const handleStart = async () => {
            const params: BaseParams = {
                times: 1,
                provider: provider,
                blockNumController: blockNumberDA
            }

            handleEvent({
                ...params,
                id: "claim_item",
                contract: ChatgameContract,
                event: "ItemClaimed",
                handler: claimItemHandler
            })

            handleEvent({
                ...params,
                id: "remove_item",
                contract: ChatgameContract,
                event: "ItemRemoved",
                handler: removeItemdHandler
            })

            handleEvent({
                ...params,
                id: "claim_token",
                contract: ChatgameContract,
                event: "TokenClaimed",
                handler: claimItemHandler
            })

            handleEvent({
                ...params,
                id: "remove_token",
                contract: ChatgameContract,
                event: "TokenRemoved",
                handler: removeItemdHandler
            })

            handleEvent({
                ...params,
                id: "claim_skill",
                contract: ChatgameContract,
                event: "SkillClaimed",
                handler: claimSkillHandler
            })

            handleEvent({
                ...params,
                id: "subscribe_user",
                contract: ChatgameContract,
                event: "SubscriptionActivated",
                handler: subscribeUserHandler
            })
    }

    handleStart();
}
export { blockchainHandler };
