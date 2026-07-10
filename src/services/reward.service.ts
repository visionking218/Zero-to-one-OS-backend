// import { Agent, Reward, User } from '../models';
// import { UserService } from './user.service';
// import { AgentService } from './verifyAgent.service';
// import { ItemService } from './item.service';
// import { RuleService } from './rule.service';

// export class RewardService {
//   private userService: UserService;
//   private agentService: AgentService;
//   private itemService: ItemService;
//   private ruleService: RuleService;

//   constructor() {
//     this.userService = new UserService();
//     this.agentService = new AgentService();
//     this.itemService = new ItemService();
//     this.ruleService = new RuleService();
//   }

//   async createReward(data: any) {
//     const existingReward = await Reward.findOne({ agentId: data.agentId, userId: data.userId });
//     if (existingReward) return;

//     const agent: any = await this.agentService.getAgentByIdWithAdmin(data.agentId);

//     const itemsData = data.items.map((item: any) => ({ cardType: item }));

//     const rewardData = {
//       agentId: data.agentId,
//       agentTitle: agent.title,
//       userId: data.userId,
//       items: itemsData,
//       skills: data.skills.map((skill: any) => ({ cardType: skill })),
//       TMBTokenBalance: data.TMBTokenBalance
//     };

//     console.log("rewardData", rewardData);

//     // Increase TMBTokenBalance in Item collection
//     await this.itemService.increaseTMBTokenBalance(data.userId, data.TMBTokenBalance);

//     const reward = new Reward(rewardData);
//     await reward.save();

//     return reward;
//   }

//   async removeReward(id: string) {
//     return await Reward.deleteOne({ id: id });
//   }

//   async getRewardById(id: string) {
//     return await Reward.findOne({ id: id });
//   }

//   async getRewards() {
//     return await Reward.find();
//   }

//   async mintReward(agentId: string, userId: string, itemId: number) {
//     const reward: any = await Reward.findOne({ agentId, userId });
//     console.log("--------------------------------");
//     console.log("mintReward");
//     console.log("reward", reward);
//     if (!reward) throw new Error('Reward not found');

//     const itemName = await this.getCardName(itemId);
//     const itemIndex = reward.items.findIndex((item: any) => item.cardType === itemName);
//     console.log("itemIndex", itemIndex);
//     if (itemIndex === -1) throw new Error('Item not found');
//     if (reward.items[itemIndex].isMinted) throw new Error('Item already minted');

//     const updateQuery = {
//       $set: {
//         [`items.${itemIndex}.isMinted`]: true
//       }
//     };

//     const mintedReward = await Reward.findOneAndUpdate(
//       { agentId, userId },
//       updateQuery,
//       { new: true }
//     );

//     console.log("mintedReward", mintedReward);
//     const item = await this.itemService.inceaseItem(userId, itemId);
//     console.log("item1", item);
//     console.log("--------------------------------");
//     return mintedReward;
//   }

//   async mintSkillReward(agentId: string, userAddress: string, skillName: string) {
//     const user = await User.findOne({userAddress});
//     console.log("user", user);
//     if(!user)throw new Error("User Not Found");
//     const userId = user?.userId;
//     const reward: any = await Reward.findOne({ agentId, userId });
//     if (!reward) throw new Error('Reward not found');

//     const skillIndex = reward.skills.findIndex((skill: any) => skill.cardType === skillName);
//     if (skillIndex === -1) throw new Error('Skill not found');
//     if (reward.skills[skillIndex].isMinted) throw new Error('Skill already minted');

//     const updateQuery = {
//       $set: {
//         [`skills.${skillIndex}.isMinted`]: true
//       }
//     };

//     const mintedReward = await Reward.findOneAndUpdate(
//       { agentId, userId },
//       updateQuery,
//       { new: true }
//     );

//     console.log("minedReward", mintedReward);

//     await this.itemService.addSkillItem(userId, skillName);
//     return mintedReward;
//   }

//   async checkItem(agentId: string, userId: string, itemId: number) {
//     const reward: any = await Reward.findOne({ agentId, userId });


//     const itemName = await this.getCardName(itemId)

//     const itemIndex = reward.items.findIndex((item: any) => item.cardType == itemName);
//     console.log("itemIndex", itemIndex);
//     if (itemIndex == -1) {
//       return false
//     }

//     if (reward.items[itemIndex].isMinted != false) return false;
//     return true
//   }

//   async checkSkillItem(agentId: string, userId: string, skillName: string) {
//     const reward: any = await Reward.findOne({ agentId, userId });

//     const itemIndex = reward.skills.findIndex((item: any) => item.cardType == skillName);
//     if (itemIndex == -1) {
//       return false
//     }
//     if (reward.skills[itemIndex].isMinted != false) return false;
//     return true
//   }

//   async checkSkillItemByAddress(agentId: string, userAddress: string, skillName: string) {
//     const user = await User.findOne({userAddress});
//     const userId = user?.userId;
//     const reward: any = await Reward.findOne({ agentId, userId });

//     const itemIndex = reward.skills.findIndex((item: any) => item.cardType == skillName);
//     if (itemIndex == -1) {
//       return false
//     }
//     if (reward.skills[itemIndex].isMinted != false) return false;
//     return true
//   }

//   async getCardName(itemId: number) {
//     const cards = this.ruleService.getCards();
//     const itemName = cards[itemId as keyof typeof cards];

//     return itemName
//   }

//   async claimItemReward(agentId: string, userId: string, itemId: number) {
//     const isMintable = await this.checkItem(agentId, userId, itemId);
//     console.log("isMintable", isMintable);
//     if (!isMintable) throw new Error('Item already minted');

//     const mintedReward: any = await this.mintReward(agentId,userId, itemId);
//     return mintedReward;
//   }
// }