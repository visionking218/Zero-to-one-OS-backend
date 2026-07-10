import { v4 as uuidv4 } from 'uuid';

import { VerifyAgent } from '../models';
import { DiscussionAgent } from '../models';

export class DiscussionAgentService {

  async createDiscussionAgent(data: any) {
    const agentData = {
      id: uuidv4(),
      ...data
    }

    const agent = new DiscussionAgent(agentData);
    return await agent.save()
  }

  async getDiscussionAgentById(id: string) {
    return await DiscussionAgent.findOne({ id }).select('-agentInstruction ');
  }

  async getDiscussionAgentByIdWithAdmin(id: string) {
    return await DiscussionAgent.findOne({ id });
  }

  async getAllDicussionAgents() {
    return await DiscussionAgent.find().select('-agentInstruction ');
  }

  async getUserDiscussionAgents() {
    return await DiscussionAgent.find({ status: "enable" }).select('-agentInstruction ');
  }

  async getAllDiscussionAgentsWithAdmin() {
    return await DiscussionAgent.find();
  }

  async updateDiscussionAgent(id: string, data: any) {
    return await DiscussionAgent.findOneAndUpdate({ id }, data, { new: true });
  }

  async deleteDiscussionAgent(id: string) {
    const discussionagent = await DiscussionAgent.findOne({ id });
    if (discussionagent) {
      return await DiscussionAgent.findOneAndDelete({ id });
    }
    return null;
  }

  async incrementUsageCountByDiscussionAgent(id: string) {
    return await DiscussionAgent.findOneAndUpdate({ id }, { $inc: { usageCount: 1 } }, { new: true });
  }
  async incrementLike(id: string, userId: string) {
    const agent: any = await DiscussionAgent.findOne({ id });
    if (!agent) {
      throw new Error('Agent not found');
    }

    if (agent.likes.userIds.includes(userId)) {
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

  async switchDiscussionAgentStatus(id: string, status: string) {
    const agent = await DiscussionAgent.findOne({ id });
    if (!agent) {
      throw new Error('Agent not found');
    }

    return await DiscussionAgent.findOneAndUpdate({ id }, { status }, { new: true });
  }
} 