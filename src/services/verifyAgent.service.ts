import { v4 as uuidv4 } from 'uuid';

import { VerifyAgent } from '../models';
import { DiscussionAgent } from '../models';

export class VerifyAgentService {
  async createVerifyAgent(data: any) {
    const agentData = {
      id: uuidv4(),
      ...data
    }

    const agent = new VerifyAgent(agentData);
    return await agent.save()
  }

  async getVerifyAgentById(id: string) {
    return await VerifyAgent.findOne({ id }).select('-agentInstruction -scoreInstruction');
  }

  async getVerifyAgentByIdWithAdmin(id: string) {
    return await VerifyAgent.findOne({ id });
  }

  async getAllVerifyAgents() {
    return await VerifyAgent.find().select('-agentInstruction -scoreInstruction');
  }

  async getAllDicussionAgents() {
    return await DiscussionAgent.find().select('-agentInstruction -scoreInstruction');
  }

  async getUserVerifyAgents() {
    return await VerifyAgent.find({ status: "enable" }).select('-agentInstruction -scoreInstruction');
  }

  async getAllVerifyAgentsWithAdmin() {
    return await VerifyAgent.find();
  }

  async updateVerifyAgent(id: string, data: any) {
    return await VerifyAgent.findOneAndUpdate({ id }, data, { new: true });
  }

  async deleteVerifyAgent(id: string) {
    const verifyagent = await VerifyAgent.findOne({ id });
    if (verifyagent) {
      return await VerifyAgent.findOneAndDelete({ id });
    }
    return null;
  }

  async incrementUsageCountByVerifyAgent(id: string) {
    return await VerifyAgent.findOneAndUpdate({ id }, { $inc: { usageCount: 1 } }, { new: true });
  }

  async incrementLike(id: string, userId: string) {
    const agent: any = await DiscussionAgent.findOne({ id });
    if (!agent) {
      throw new Error('Agent not found');
    }

    if (agent.like.userIds.includes(userId)) {
      // If user already liked, do nothing
      return agent;
    } else {
      // If user hasn't liked, add the like
      return await DiscussionAgent.findOneAndUpdate(
        { id },
        {
          $inc: { 'likes.count': 1 },
          $addToSet: { 'likes.userIds': userId }
        },
        { new: true }
      );
    }
  }

  async switchVerifyAgentStatus(id: string, status: string) {
    const agent = await VerifyAgent.findOne({ id });
    if (!agent) {
      throw new Error('Agent not found');
    }

    return await VerifyAgent.findOneAndUpdate({ id }, { status }, { new: true });
  }

} 