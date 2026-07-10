import { v4 as uuidv4 } from 'uuid';

import { BrainstormAgent } from '../models';

export class BrainstormAgentService {

  async createBrainstormAgent(data: any) {
    const agentData = {
      id: uuidv4(),
      ...data
    }

    const agent = new BrainstormAgent(agentData);
    return await agent.save()
  }

  async getBrainstormAgentById(id: string) {
    return await BrainstormAgent.findOne({ id }).select('-agentInstruction ');
  }

  async getBrainstormAgentByIdWithAdmin(id: string) {
    return await BrainstormAgent.findOne({ id });
  }

  async getAllBrainstormAgents() {
    return await BrainstormAgent.find().select('-agentInstruction ');
  }

  async getUserBrainstormAgents() {
    return await BrainstormAgent.find({ status: "enable" }).select('-agentInstruction ');
  }

  async getAllBrainstormAgentsWithAdmin() {
    return await BrainstormAgent.find();
  }

  async updateBrainstormAgent(id: string, data: any) {
    return await BrainstormAgent.findOneAndUpdate({ id }, data, { new: true });
  }

  async deleteBrainstormAgent(id: string) {
    const brainstormagent = await BrainstormAgent.findOne({ id });
    if (brainstormagent) {
      return await BrainstormAgent.findOneAndDelete({ id });
    }
    return null;
  }

  async incrementUsageCountByBrainstormAgent(id: string) {
    return await BrainstormAgent.findOneAndUpdate({ id }, { $inc: { usageCount: 1 } }, { new: true });
  }
  async incrementLike(id: string, userId: string) {
    const agent: any = await BrainstormAgent.findOne({ id });
    if (!agent) {
      throw new Error('Agent not found');
    }

    if (agent.likes.userIds.includes(userId)) {
      // If user already liked, do nothing
      return agent;
    } else {
      // If user hasn't liked, add the like
      return await BrainstormAgent.findOneAndUpdate(
        { id },
        {
          $inc: { 'likes.count': 1 },
          $addToSet: { 'likes.userIds': userId }
        },
        { new: true }
      );
    }
  }

  async switchBrainstormAgentStatus(id: string, status: string) {
    const agent = await BrainstormAgent.findOne({ id });
    if (!agent) {
      throw new Error('Agent not found');
    }

    return await BrainstormAgent.findOneAndUpdate({ id }, { status }, { new: true });
  }
} 