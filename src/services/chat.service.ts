import { v4 as uuidv4 } from 'uuid';
import { VerifyAgent, DiscussionAgent, Chat, User, SharedChat, WorkSpace } from '../models';
import gemini from '../utils/gemini';
import { VerifyAgentService } from './verifyAgent.service';
import { DiscussionAgentService } from './discussionAgent.service';
import { RuleService } from './rule.service';
import { workSpaceService } from '.';
import { UserService } from './user.service';
import { WorkSpaceService } from './workSpace.service';
import { RagService } from './rag.service';
import { handleEmotion } from '../utils/functionCall';

export class ChatService {
  private readonly MIN_RATE = 1;
  private chatsOnProcessing: string[] = [];
  private ruleService: RuleService;
  private verifyAgentService: VerifyAgentService;
  private discussionAgentService: DiscussionAgentService;
  private workSpaceService: WorkSpaceService;
  private userService: UserService;
  private ragService: RagService;

  constructor() {
    this.ruleService = new RuleService();
    this.verifyAgentService = new VerifyAgentService();
    this.discussionAgentService = new DiscussionAgentService();
    this.userService = new UserService();
    this.workSpaceService = new WorkSpaceService();
    this.ragService = new RagService();
  }

  // Core chat functionality
  async sendMessage(agentId: string, userId: string, chatId: string, message: string, workSpaceId: string) {
    try {
      let [chat, verifyAgent]: any = await Promise.all([
        await Chat.findOne({ id: chatId }),
        await VerifyAgent.findOne({ id: agentId })
      ]);

      if (!chat) throw new Error('Chat not found');
      if (chat.userId !== userId) throw new Error('User is not chat owner!')
      const workSpace: any = await WorkSpace.findOne({ id: workSpaceId });
      if (workSpace && verifyAgent) {
        if (workSpace.verify.verifyAgentId == verifyAgent.id) {
          await this.sendMessageByVerifyAgent(agentId, userId, chatId, message, workSpaceId)
          return await Chat.findOne({ id: chatId });
        }
        else {
          await this.sendMessageByDiscussionAgent(agentId, userId, chatId, message, workSpaceId)
          return await Chat.findOne({ id: chatId });
        }
      }
      else {
        await this.sendMessageByDiscussionAgent(agentId, userId, chatId, message, workSpaceId)
        return await Chat.findOne({ id: chatId });
      }
    } catch (error: any) {
      console.error('Error in sendMessage:', error.message);
      throw error;
    }
  }

  async sendMessageByVerifyAgent(agentId: string, userId: string, chatId: string, message: string, workSpaceId: string) {
    console.log("verifyAgent")
    let [chat, verifyAgent]: any = await Promise.all([
      await Chat.findOne({ id: chatId }),
      VerifyAgent.findOne({ id: agentId })
    ]);
    this.validateChatAndAgent(chat, verifyAgent);

    await this.toggleChatAbility(chatId, false);
    try {

      let chatWithUserMessage = await Chat.findOneAndUpdate(
        { id: chat.id },
        { $push: { chatHistory: { role: 'user', content: message } } },
        { new: true }
      );

      const baseInstruction = this.ruleService.buildBaseInstructionForVerifyAgent(verifyAgent);

      // Process message and rate concurrently
      await Promise.all([
        this.processUserMessage(chatId, chatWithUserMessage, baseInstruction),
        this.evaluateUserMessage(verifyAgent, chatId, chatWithUserMessage, baseInstruction)
      ]);

      chat = await Chat.findOne({ id: chatId })

      if (chat.progress.rate >= this.MIN_RATE) {
        await this.getVerify(chatId, userId, workSpaceId);
      }
      else if (chat.chatHistory.length >= chat.maxChatCount) {
        await Chat.findOneAndUpdate(
          { id: chat.id },
          { $set: { 'progress.state': 'failed' } }
        );
      }
    }
    catch (error: any) {
      console.error('chat error', error.message);
      throw error;
    } finally {
      await this.toggleChatAbility(chatId, true);
    }
  }

  async sendMessageByDiscussionAgent(agentId: string, userId: string, chatId: string, message: string, workSpaceId: string) {
    // const words = message.split(" ");
    // const truncatedMessage = words.slice(0, 500).join(" ");
    console.log("dicsussionagent")
    let [chat, discussionAgent]: any = await Promise.all([
      await Chat.findOne({ id: chatId }),
      await DiscussionAgent.findOne({ id: agentId })
    ]);


    if (!chat) throw new Error('Chat not found');
    if (!discussionAgent) throw new Error('Agent not found');
    this.validateChatAndAgent(chat, discussionAgent);

    await this.toggleChatAbility(chatId, false);

    try {
      let chatWithUserMessage = await Chat.findOneAndUpdate(
        { id: chat.id },
        { $push: { chatHistory: { role: 'user', content: message } } },
        { new: true }
      );

      const docContents = await workSpaceService.getDocContentsByIds(chat.docIds, workSpaceId)

      const workSpace: any = await this.workSpaceService.getWorkSpaceById(workSpaceId);
      const baseInstruction = this.ruleService.buildBaseInstructionForDiscussionAgent(discussionAgent, workSpace, docContents);

      await Promise.all([
        this.processUserMessageForDiscussionAgent(chatWithUserMessage, baseInstruction),
      ]);

      chat = await Chat.findOne({ id: chatId })
      // await this.ragService.updateVectorDBwithSummary(workSpaceId, chat);

    } catch (error: any) {
      console.error('chat error', error.message);
      throw error;
    } finally {
      await this.toggleChatAbility(chatId, true);
    }
  }

  async sendEditMessage(chatId: string, contentId: string, message: string) {

    let chat: any = await Chat.findOne({ id: chatId })

    if (!chat) throw new Error('Chat not found');
    let agent;
    agent = await this.discussionAgentService.getDiscussionAgentById(chat.agentId);
    if (!agent) {
      agent = await this.verifyAgentService.getVerifyAgentById(chat.agentId);
    }
    this.validateChatAndAgent(chat, agent);

    await this.toggleChatAbility(chatId, false);
    const index = chat.chatHistory.findIndex((msg: any) => msg._id == contentId);
    if (index === -1) throw new Error('Message not found in chat history');
    if (chat.chatHistory[index].role !== 'user') throw new Error('User can not edit message');

    chat.chatHistory[index].content = message;

    chat.chatHistory = chat.chatHistory.slice(0, index + 1);

    // 5. Save updated chat
    await chat.save();

    try {
      chat = await Chat.findOne({ id: chatId });
      const docContents = await workSpaceService.getDocContentsByIds(chat.docIds, chat.workSpaceId)

      const workSpace: any = await this.workSpaceService.getWorkSpaceById(chat.workSpaceId);
      const baseInstruction = this.ruleService.buildBaseInstructionForDiscussionAgent(agent, workSpace, docContents);

      await Promise.all([
        this.processUserMessageForDiscussionAgent(chat, baseInstruction),
      ]);

      chat = await Chat.findOne({ id: chatId })
      await this.ragService.updateVectorDBwithSummary(chat.workSpaceId, chat);
    } catch (error: any) {
      console.error('chat error', error.message);
      throw error;
    } finally {
      await this.toggleChatAbility(chatId, true);
      return await Chat.findOne({ id: chatId });
    }
  }

  async getVerify(chatId: string, userId: string, workSpaceId: string) {
    try {
      const user = await User.findOne({ userId: userId });

      const chat = await Chat.findOne({ id: chatId });
      if (!chat) throw new Error('Chat not found');

      await Chat.findOneAndUpdate(
        { id: chat.id },
        { $set: { 'progress.state': 'success' } },
        { new: true }
      );

      const workSpace = await workSpaceService.getWorkSpaceById(workSpaceId);
      if (!workSpace) throw new Error("WorkSpace is not found");
      const response = await workSpaceService.buildSummary(workSpaceId, chatId);
      const updatedWorkSpace = await workSpaceService.verifyWithAgent(workSpaceId);
      if (!updatedWorkSpace) throw new Error("Your WorkSpace is not found")

      return updatedWorkSpace
    } catch (error: any) {
      console.error('Error in getVerify:', error.message);
      throw error;
    }
  }

  async getChatByUserId(userId: string) {
    try {
      console.time("get-chat")
      const chats = await Chat.find({ userId });
      console.timeEnd("get-chat")

      console.time("myWorkSpaces")
      const myWorkSpaces = await WorkSpace.find({
        members: {
          $elemMatch: {
            userId,
            role: "CEO",
          },
        },
      });

      let myChatIds: string[] = [];
      for (const workSpace of myWorkSpaces) {
        if (Array.isArray(workSpace.discussionChatIds)) {
          myChatIds.push(...workSpace.discussionChatIds);
        }
        if (workSpace.verify?.verifyChatId) {
          myChatIds.push(workSpace.verify.verifyChatId);
        }
      }

      const uniqueMyChatIds = Array.from(new Set(myChatIds));

      const createdChats = await Chat.find({
        id: { $in: uniqueMyChatIds },
      });
      console.timeEnd("myWorkSpaces")

      console.time("invitedWorkSpaces")
      const invitedWorkSpaces = await WorkSpace.find({
        members: {
          $elemMatch: {
            userId,
            role: { $ne: "CEO" },
          },
        },
      });

      // Collect all chat IDs from invitedWorkSpaces
      let chatIds: string[] = [];
      for (const workSpace of invitedWorkSpaces) {
        if (Array.isArray(workSpace.discussionChatIds)) {
          chatIds.push(...workSpace.discussionChatIds);
        }
        if (workSpace.verify?.verifyChatId) {
          chatIds.push(workSpace.verify.verifyChatId);
        }
      }

      // Remove duplicate chat IDs
      const uniqueChatIds = Array.from(new Set(chatIds));

      const invitedChats = await Chat.find({
        id: { $in: uniqueChatIds },
      });

      console.timeEnd("invitedWorkSpaces")
      const allChats = [...createdChats, ...invitedChats];

      // Remove duplicate chats based on `id`
      const uniqueChatsMap = new Map<string, typeof allChats[number]>();

      for (const chat of allChats) {
        uniqueChatsMap.set(chat.id, chat); // If duplicate ID exists, last one wins
      }

      // Return unique chat list
      return Array.from(uniqueChatsMap.values());
    } catch (error: any) {
      console.error('Error in getChatByUserId:', error.message);
      throw error;
    }
  }

  async getChatListByWorkSpaceId(workSpaceId: string) {
    try {
      const chatList = await Chat.find({ workSpaceId }).select('id userId workSpaceId agentId name');
      console.log("chatList", chatList)
      return chatList;
    } catch (error: any) {
      console.error('Error in getChatListByWorkSpaceId:', error.message);
      throw error;
    }
  }
  // Chat initialization
  async createDiscussionChat({ agentId, userId, currentWorkSpaceId, docIds, message }: { agentId: string; userId: string, currentWorkSpaceId: string, docIds: any, message: string }) {
    try {
      const workSpace: any = await this.workSpaceService.getWorkSpaceById(currentWorkSpaceId);
      if (!workSpace) throw new Error("Workspace not found");
      if (workSpace.verify == null) {
        throw new Error("invalid data");
      }
      if (!workSpace.verify.isverify) {
        throw new Error("User must verify workspace before chatting");
      } else {
        const agentInDiscussion = workSpace.mentors.map((mentor: any) => mentor == agentId);
        if (agentInDiscussion) {
          const agent: any = await this.discussionAgentService.getDiscussionAgentById(agentId);
          const name: any = await this.createChatName(userId, message);
          const newChat = new Chat({
            workSpaceId: currentWorkSpaceId,
            agentId,
            userId,
            name,
            chatHistory: [],
            progress: {
              state: 'chatting',
              rate: 5,
              message: ''
            },
            docIds: [...docIds]
          });

          await this.discussionAgentService.incrementUsageCountByDiscussionAgent(agentId);
          const chat = await newChat.save();
          await workSpaceService.addDiscussionChatId(chat.id, agentId, currentWorkSpaceId);
          await this.sendMessageByDiscussionAgent(agentId, userId, chat.id, message, currentWorkSpaceId)
          const updatedChat = await Chat.findOne({ id: chat.id });
          if (!updatedChat) throw new Error("Chat is not found")
          return updatedChat
        } else {
          throw new Error("Agent is not part of this workspace's discussionChatIds");
        }
      }
    } catch (error: any) {
      console.error('Error in createDiscussionChat:', error.message);
      throw error;
    }
  }

  async createChatName(userId: string, message: string, maxRetries: number = 3) {
    try {
      const baseInstruction = this.ruleService.buildWorkSpaceName();

      // Smart retry loop for chat name generation
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`Chat name generation attempt ${attempt}/${maxRetries}`);

          const response = await gemini.generateText({
            contents: [{ role: 'user', content: message }],
            instruction: baseInstruction
          });

          if (response && response.text && response.text.trim().length > 0) {
            await this.userService.calculateUserTokenCount(userId, response.tokenCount);
            console.log(`Chat name created successfully on attempt ${attempt}`);
            return response.text;
          } else {
            console.log(`Attempt ${attempt} failed: Empty or invalid chat name generated`);
            if (attempt === maxRetries) {
              throw new Error(`Failed to generate valid chat name after ${maxRetries} attempts`);
            }
          }
        } catch (error: any) {
          console.error(`Attempt ${attempt} failed with error:`, error);
          if (attempt === maxRetries) {
            throw new Error(`Chat name generation failed after ${maxRetries} attempts: ${error.message}`);
          }
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    } catch (error: any) {
      console.error('Error in createChatName:', error.message);
      throw error;
    }
  }

  async createVerifyChat({ agentId, userId, currentWorkSpaceId, message }: { agentId: string; userId: string, currentWorkSpaceId: string, message: string }) {
    try {
      const workSpace: any = await this.workSpaceService.getWorkSpaceById(currentWorkSpaceId);
      if (!workSpace) throw new Error("Workspace not found");
      if (workSpace.verify == null) {
        throw new Error("invalid data");
      }
      if (!workSpace.verify.isverify) {

        const existingChat = await this.getChatByWorkSpaceId(agentId, userId, currentWorkSpaceId);
        if (existingChat) {
          return existingChat;
        }
        if (agentId == workSpace.verify.verifyAgentId) {
          const agent: any = await this.verifyAgentService.getVerifyAgentById(agentId);
          const name: any = await this.createChatName(userId, message);
          const newChat = new Chat({
            workSpaceId: currentWorkSpaceId,
            agentId,
            userId,
            chatHistory: [],
            name,
            progress: {
              state: 'chatting',
              rate: 5,
              message: ''
            },
            maxChatCount: agent.maxChatCount
          });

          await this.verifyAgentService.incrementUsageCountByVerifyAgent(agentId);
          const chat = await newChat.save();
          await this.workSpaceService.addVerifyChatId(chat.id, currentWorkSpaceId);

          await this.sendMessageByVerifyAgent(agentId, userId, chat.id, message, currentWorkSpaceId)
          return chat;
        } else {
          throw new Error("User must verify workspace before chatting");
        }
      }
    } catch (error: any) {
      console.error('Error in createVerifyChat:', error.message);
      throw error;
    }
  }
  // Admin chat monitoring
  async getAllChatsWithAdmin(page: number) {
    try {
      const pageSize = 20;
      return await Chat.find().select('-chatHistory').sort({ updatedAt: -1 }).skip(page * pageSize).limit(pageSize);
    } catch (error: any) {
      console.error('Error in getAllChatsWithAdmin:', error.message);
      throw error;
    }
  }

  async restartChat(agentId: string, userId: string, workSpaceId: string) {
    try {
      const oldChat: any = await this.getChatByWorkSpaceId(agentId, userId, workSpaceId);
      if (!oldChat) throw new Error('Chat not found');

      const workSpace: any = await this.workSpaceService.getWorkSpaceById(workSpaceId);
      if (!workSpace) throw new Error("Workspace not found");
      if (workSpace.verify == null) {
        throw new Error("invalid data");
      }
      if (workSpace.verify.isverify) throw new Error("User already verified")
      if (agentId == workSpace.verify.verifyAgentId) {
        const agent: any = await this.verifyAgentService.getVerifyAgentById(agentId);
        const newChat = new Chat({
          workSpaceId,
          agentId,
          userId,
          chatHistory: [],
          progress: {
            state: 'chatting',
            rate: 5,
            message: ''
          },
          maxChatCount: agent.maxChatCount
        });

        const chat = await newChat.save();
        await this.workSpaceService.addVerifyChatId(chat.id, workSpaceId);
        await Chat.findOneAndUpdate(
          { id: oldChat.id },
          { $set: { 'progress.state': 'closed' } }
        );

        await this.verifyAgentService.incrementUsageCountByVerifyAgent(agentId);
        return chat;
      }
    } catch (error: any) {
      console.error('Error in restartChat:', error.message);
      throw error;
    }
  }

  async getChatByWorkSpaceId(agentId: string, userId: string, workSpaceId: string) {
    try {
      return await Chat.findOne({
        agentId,
        userId,
        workSpaceId,
        // 'progress.state': { $ne: 'closed' }
      }).select('-progress.reviewScore -progress.message');
    } catch (error: any) {
      console.error('Error in getChatByWorkSpaceId:', error.message);
      throw error;
    }
  }

  async updateChatReviewScore(chatId: string, reviewScore: any) {
    try {
      return await Chat.findOneAndUpdate(
        { id: chatId },
        { $set: { 'progress.reviewScore': reviewScore } }
      );
    } catch (error: any) {
      console.error('Error in updateChatReviewScore:', error.message);
      throw error;
    }
  }

  // Chat message processing
  private async processUserMessage(chatId: string, chat: any, baseInstruction: string, maxRetries: number = 3) {
    // Smart retry loop for message processing
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Message processing attempt ${attempt}/${maxRetries}`);

        const response = await gemini.generateText({
          contents: chat.chatHistory,
          instruction: baseInstruction
        });

        if (response && response.text && response.text.trim().length > 0) {
          await this.userService.calculateUserTokenCount(chat.userId, response.tokenCount);

          let updatedChat = await Chat.findOneAndUpdate(
            { id: chatId },
            { $push: { chatHistory: { role: 'assistant', content: response.text } } },
            { new: true }
          );
          if (!updatedChat) throw new Error("updateChat can not find");

          const agent: any = this.verifyAgentService.getVerifyAgentById(updatedChat.agentId);
          const result: any = await handleEmotion(updatedChat.chatHistory, agent.name);
          console.log("result", result);
          await this.userService.calculateUserTokenCount(chat.userId, result.totalTokenCount);

          await Chat.findOneAndUpdate(
            { id: chatId },
            { $set: { 'progress.emotionNumber': result.confidenceNumber } }
          );

          console.log(`Message processed successfully on attempt ${attempt}`);
          return updatedChat;
        } else {
          console.log(`Attempt ${attempt} failed: Empty or invalid response generated`);
          if (attempt === maxRetries) {
            throw new Error(`Failed to generate valid response after ${maxRetries} attempts`);
          }
        }
      } catch (error: any) {
        console.error(`Attempt ${attempt} failed with error:`, error);
        if (attempt === maxRetries) {
          throw new Error(`Message processing failed after ${maxRetries} attempts: ${error.message}`);
        }
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  async processUserMessageForDiscussionAgent(chat: any, baseInstruction: string, maxRetries: number = 3) {
    // Smart retry loop for discussion agent message processing
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Discussion agent message processing attempt ${attempt}/${maxRetries}`);

        const response = await gemini.generateText({
          contents: chat.chatHistory,
          instruction: baseInstruction
        });

        if (response && response.text && response.text.trim().length > 0) {
          await this.userService.calculateUserTokenCount(chat.userId, response.tokenCount);

          let updatedChat = await Chat.findOneAndUpdate(
            { id: chat.id },
            { $push: { chatHistory: { role: 'assistant', content: response.text } } },
            { new: true }
          );
          if (!updatedChat) throw new Error("updateChat can not find");

          const agent: any = this.discussionAgentService.getDiscussionAgentById(updatedChat.agentId);
          const result: any = await handleEmotion(updatedChat.chatHistory, agent.name);

          await this.userService.calculateUserTokenCount(chat.userId, result.totalTokenCount);

          await Chat.findOneAndUpdate(
            { id: chat.id },
            { $set: { 'progress.emotionNumber': result.confidenceNumber } }
          );

          console.log(`Discussion agent message processed successfully on attempt ${attempt}`);
          return response;
        } else {
          console.log(`Attempt ${attempt} failed: Empty or invalid response generated`);
          if (attempt === maxRetries) {
            throw new Error(`Failed to generate valid response after ${maxRetries} attempts`);
          }
        }
      } catch (error: any) {
        console.error(`Attempt ${attempt} failed with error:`, error);
        if (attempt === maxRetries) {
          throw new Error(`Discussion agent message processing failed after ${maxRetries} attempts: ${error.message}`);
        }
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  async processUserMessageForAudioChat(chatContent: any, chat: any, baseInstruction: string, maxRetries: number = 3) {
    // Smart retry loop for discussion agent message processing
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Discussion agent message processing attempt ${attempt}/${maxRetries}`);

        const response = await gemini.generateText({
          contents: chatContent,
          instruction: baseInstruction
        });

        if (response && response.text && response.text.trim().length > 0) {
          await this.userService.calculateUserTokenCount(chat.userId, response.tokenCount);

          let updatedChat = await Chat.findOneAndUpdate(
            { id: chat.id },
            { $push: { chatHistory: { role: 'assistant', content: response.text } } },
            { new: true }
          );
          if (!updatedChat) throw new Error("updateChat can not find");

          const agent: any = this.discussionAgentService.getDiscussionAgentById(updatedChat.agentId);
          const result: any = await handleEmotion(updatedChat.chatHistory, agent.name);

          await this.userService.calculateUserTokenCount(chat.userId, result.totalTokenCount);

          await Chat.findOneAndUpdate(
            { id: chat.id },
            { $set: { 'progress.emotionNumber': result.confidenceNumber } }
          );

          console.log(`Discussion agent message processed successfully on attempt ${attempt}`);
          return response;
        } else {
          console.log(`Attempt ${attempt} failed: Empty or invalid response generated`);
          if (attempt === maxRetries) {
            throw new Error(`Failed to generate valid response after ${maxRetries} attempts`);
          }
        }
      } catch (error: any) {
        console.error(`Attempt ${attempt} failed with error:`, error);
        if (attempt === maxRetries) {
          throw new Error(`Discussion agent message processing failed after ${maxRetries} attempts: ${error.message}`);
        }
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }
  //Chat rate processing
  private async evaluateUserMessage(agent: any, chatId: string, chat: any, baseInstruction: string, maxRetries: number = 3) {
    const instruction = this.ruleService.buildReviewInstruction(agent);
    const convertedChatHistory = this.ruleService.buildReviewContents(baseInstruction, chat.chatHistory);

    // Smart retry loop for message evaluation
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Message evaluation attempt ${attempt}/${maxRetries}`);

        const response = await gemini.generateText({
          contents: [{ role: 'user', content: convertedChatHistory }],
          instruction
        });

        if (response && response.text && response.text.trim().length > 0) {
          await this.userService.calculateUserTokenCount(chat.userId, response.tokenCount);

          const review = this.ruleService.parseReviewResult(response.text);

          // Validate that we got a meaningful review
          if (review && typeof review === 'object' && review.message) {
            const rate = this.ruleService.calculateFinalScore(review) + 1; // 1-10

            await this.updateChatReviewScore(chatId, review);
            // Update chat with review results
            await Chat.findOneAndUpdate(
              { id: chatId },
              { $set: { 'progress.rate': rate, 'progress.message': review.message } }
            );

            console.log(`Message evaluated successfully on attempt ${attempt}`);
            return review;
          } else {
            console.log(`Attempt ${attempt} failed: Invalid review format generated`);
            if (attempt === maxRetries) {
              throw new Error(`Failed to generate valid review after ${maxRetries} attempts`);
            }
          }
        } else {
          console.log(`Attempt ${attempt} failed: Empty or invalid response generated`);
          if (attempt === maxRetries) {
            throw new Error(`Failed to generate valid evaluation after ${maxRetries} attempts`);
          }
        }
      } catch (error: any) {
        console.error(`Attempt ${attempt} failed with error:`, error);
        if (attempt === maxRetries) {
          console.log("evaluateUserMessage", error);
          throw new Error(`Message evaluation failed after ${maxRetries} attempts: ${error.message}`);
        }
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  // Chat state management
  private async toggleChatAbility(chatId: string, isChatAble: boolean) {
    const chat = await Chat.findOne({ id: chatId })
    if (!chat) return;

    this.chatsOnProcessing = this.chatsOnProcessing.filter((chatId) => chatId !== chat.id);
    if (!isChatAble) {
      this.chatsOnProcessing.push(chat.id);
    }
  }

  // Validation helpers
  private validateChatAndAgent(chat: any, agent: any) {
    if (this.chatsOnProcessing.includes(chat.id)) throw new Error('Chat is already in progress');
    if (!agent) throw new Error('Agent not found');
    if (chat.progress.state !== 'chatting') throw new Error('Chat is not in chatting state');
  }

  async getReasonMessage(chatId: string) {
    try {
      const userChat: any = await Chat.findOne({ id: chatId });
      if (!userChat) throw new Error('User did not create chat');

      // if (userChat.progress?.state === 'failed') {
      const result = userChat.progress.message;

      return result;
      // }
      // if (userChat.progress?.isRevealable) {
      //   const result = userChat.progress?.message;

      //   await Chat.findOneAndUpdate(
      //     { id: chatId },
      //     { $set: { 'progress.isRevealable': false } },
      //     { new: true }
      //   );
      //   return result;
      // }
    } catch (error: any) {
      console.error('Error in getReasonMessage:', error.message);
      throw error;
    }
  }

  async getRevealState(chatId: string) {
    try {
      const userChat = await Chat.findOne({ id: chatId });
      if (!userChat) throw new Error('User did not create chat');
      return userChat.progress?.isRevealable;
    } catch (error: any) {
      console.error('Error in getRevealState:', error.message);
      throw error;
    }
  }

  async createSharedChat(chatId: string) {
    try {
      const chat = await Chat.findOne({ id: chatId });
      if (!chat) throw new Error("chat not found");

      const { _id, id, ...chatObject } = chat.toObject();

      // Try to find agent in both VerifyAgent and DiscussionAgent collections
      let agent: any = await VerifyAgent.findOne({ id: chatObject.agentId });
      if (!agent) {
        agent = await DiscussionAgent.findOne({ id: chatObject.agentId });
      }
      if (!agent) throw new Error("Agent not found");
      const sharedChat = new SharedChat({
        id: uuidv4(),
        agentTitle: agent.title,
        ...chatObject
      });

      await sharedChat.save();
      return sharedChat.id;
    } catch (error: any) {
      console.error('Error in createSharedChat:', error.message);
      throw error;
    }
  }

  async getSharedChat(sharedId: string) {
    try {
      const sharedChat = await SharedChat.findOne({ id: sharedId });
      if (!sharedChat) throw new Error("SharedChat is not found");
      return sharedChat;
    } catch (error: any) {
      console.error('Error in getSharedChat:', error.message);
      throw error;
    }
  }

  async getChatById(chatId: string) {
    try {
      const chat = await Chat.findOne({ id: chatId });
      if (!chat) throw new Error("Chat is not found");
      return chat;
    } catch (error: any) {
      console.error('Error in getChatById:', error.message);
      throw error;
    }
  }

  async getChatByIdWithUser(chatId: string, userId: string) {
    try {
      const chat = await Chat.findOne({ id: chatId });
      if (!chat) throw new Error("Chat not find");
      if (chat.userId !== userId) {
        const workspace: any = await workSpaceService.getWorkSpaceById(chat.workSpaceId);
        if (!!workspace && workspace.members && workspace.members.length > 0) {
          console.log("word", workspace.members, userId)
          const exist = workspace.members.filter((member: any) => member.userId == userId);
          console.log("exist", exist)
          if (!exist || exist.length == 0) throw new Error("User can not see chat");
          else return chat;
        }
        else throw new Error("chat Error")
      }

      return chat;
    } catch (error: any) {
      console.error('Error in getChatById:', error.message);
      throw error;
    }
  }

  async getChatHistorysById(chatIds: Array<any>) {
    try {
      const chats = await Chat.find({ id: { $in: chatIds } });
      const chatHistories = chats.map((chat: any) => chat.chatHistory);
      return chatHistories;
    } catch (error: any) {
      console.error('Error in getChatHistorysById:', error.message);
      throw error;
    }
  }

  async deleteChat(chatId: string, userId: string) {
    try {
      const chat = await Chat.findOne({ id: chatId });
      if (!chat) throw new Error('Chat not found');
      if (userId != chat.userId) throw new Error('user can not access this chat')
      const result = await workSpaceService.isVerifyChatId(chatId, chat.workSpaceId);
      if (result) throw new Error("VerifyChat can not delete")
      await Chat.deleteOne({ id: chatId });
      await workSpaceService.deleteChatByWorkspace(chatId, chat.workSpaceId);
      const chats = await Chat.find({ userId: userId });
      return chats;
    } catch (error: any) {
      console.error('Error in deleteChat:', error.message);
      throw error;
    }
  }

  async getAccessTokenForEVI() {
    try {
      const HUME_API_KEY = process.env.HUME_API_KEY;
      const HUME_SECRET_KEY = process.env.HUME_SECRET_KEY;

      if (!HUME_API_KEY || !HUME_SECRET_KEY) {
        throw new Error("Missing HUME_API_KEY or HUME_SECRET_KEY");
      }
      // Create Basic auth header
      const credentials = `${HUME_API_KEY}:${HUME_SECRET_KEY}`;
      const base64Credentials = Buffer.from(credentials).toString('base64');

      const fetchOptions: RequestInit = {
        method: 'POST',
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Authorization": `Basic ${base64Credentials}`,
          "User-Agent": "Node.js/Hume-Client",
        },
        body: 'grant_type=client_credentials'
      };

      const response = await fetch('https://api.hume.ai/oauth2-cc/token', fetchOptions);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Token request failed:', {
          status: response.status,
          statusText: response.statusText,
          error: errorText
        });
        throw new Error('Failed to get access token');
      }

      const tokenData = await response.json();

      return ({
        access_token: tokenData.access_token,
        expires_in: tokenData.expires_in,
      });

    } catch (error) {
      console.error('Token generation error:', error);
      throw error;
    }
  }
}