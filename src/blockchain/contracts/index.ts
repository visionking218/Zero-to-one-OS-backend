import { ethers } from "ethers";
import { provider } from "./providers";

import addresses from "./abis/addresses.json";
import Chatgame from "./abis/Chatgame.json";
import NFT from "./abis/NFT.json";


const AdminWallet = new ethers.Wallet(process.env.ADMIN_PRIVATE_KEY as string, provider);
const ChatgameContract = new ethers.Contract(addresses.ChatGameContractAddress, Chatgame.abi, provider);
const NFTContract = new ethers.Contract(addresses.NFTContractAddress, NFT.abi, provider);

export {
    provider,
    AdminWallet,
    ChatgameContract,
    NFTContract,
}