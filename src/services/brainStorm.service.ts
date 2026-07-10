import { Chat, DiscussionAgent, BrainStorm, BrainstormAgent } from '../models';
import { v4 as uuidv4 } from 'uuid';
import { WorkSpaceService } from './workSpace.service';
import { BrainstormAgentService } from './brainstormAgents.service';
import { RuleService } from './rule.service';
import { ChatService } from './chat.service';
import { UserService } from './user.service';
import gemini from '../utils/gemini';
import { handleEmotion } from '../utils/functionCall';
import { workSpaceService } from '.';

export class BrainStormService {
    private brainstormAgentService: BrainstormAgentService;
    private chatService: ChatService;
    private workSpaceService: WorkSpaceService;
    private ruleService: RuleService;
    private userService: UserService;
    private brainStormOnProcessing: string[] = [];
    constructor() {
        this.brainstormAgentService = new BrainstormAgentService();
        this.chatService = new ChatService();
        this.workSpaceService = new WorkSpaceService();
        this.ruleService = new RuleService();
        this.userService = new UserService();
    }
    async createBrainStorm(name: string, mentors: any[], currentWorkSpaceId: string, userId: string) {
        try {
            const id = uuidv4();
            const mentorsData = Array.isArray(mentors)
                ? mentors.map((mentor: any) => ({
                    agentId: mentor.id || mentor.agentId,
                    name: mentor.name || '',
                    imageUrl: mentor.imageUrl || ''
                }))
                : [];
            const data = new BrainStorm({
                id,
                name,
                mentors: mentorsData,
                workSpaceId: currentWorkSpaceId,
                userId,
                progress: {
                    state: 'chatting',
                    rate: 5,
                    message: ''
                },
            });
            console.log("data", data)
            return await data.save();
        } catch (error: any) {
            console.error('Error creating BrainStorm:', error.message);
            throw new Error('Failed to create BrainStorm');
        }
    }

    async brainStormChatByUser(brainStormId: string, message: string, userId: string, mentor: any) {
        const brainStorm = await BrainStorm.findOne({ id: brainStormId });
        if (!brainStorm) throw new Error("Brain system not found");
        const agent = await this.brainstormAgentService.getBrainstormAgentById(mentor.agentId);
        if (!agent) throw new Error("Agent not found");
        await this.sendMessageByBrainStorm(userId, brainStorm.id, message, brainStorm.workSpaceId, mentor);
        return await BrainStorm.findOne({ id: brainStormId });
    }

    async sendMessageByBrainStorm(userId: string, brainStormId: string, message: string, workSpaceId: string, mentor: any) {

        let [brainStorm, brainstormAgent]: any = await Promise.all([
            await BrainStorm.findOne({ id: brainStormId }),
            await BrainstormAgent.findOne({ id: mentor.agentId })
        ]);

        if (!brainStorm) throw new Error('Brain system not found');
        if (!brainstormAgent) throw new Error('Agent not found');
        if (brainStorm.userId !== userId) throw new Error('User is not chat owner!')
        this.validateBrainStormAndAgent(brainStorm, brainstormAgent);

        await this.toggleBrainStormAbility(brainStormId, false);

        try {
            let brainStormWithUserMessage = await BrainStorm.findOneAndUpdate(
                { id: brainStorm.id },
                { $push: { chatHistory: { role: 'user', content: message } } },
                { new: true }
            );

            if (!brainStormWithUserMessage) throw new Error('Failed to update brain system');
            const workSpace: any = await this.workSpaceService.getWorkSpaceById(brainStorm.workSpaceId);
            const baseInstruction = this.ruleService.buildBaseInstructionForBrainStormAgent(brainstormAgent, workSpace);

            if (brainStorm.chatHistory.length > 0) {
                const updatedChatLog = brainStormWithUserMessage.chatHistory.map((chat: any) => {
                    const cleanChat = {
                        role: chat.role === 'user' ? 'user' : 'assistant',
                        content: chat.content
                    };
                    return cleanChat;
                })

                const brainStormData: any = {
                    ...brainStorm.toObject(),
                    chatHistory: updatedChatLog
                }

                await Promise.all([
                    this.processUserMessageForBrainStorm(brainStormData, baseInstruction, mentor),
                ]);
            }
            else {
                await Promise.all([
                    this.processUserMessageForBrainStorm(brainStormWithUserMessage, baseInstruction, mentor),
                ]);
            }
            brainStorm = await BrainStorm.findOne({ id: brainStormId })

        } catch (error: any) {
            console.error('chat error', error.message);
            throw error;
        } finally {
            await this.toggleBrainStormAbility(brainStormId, true);
        }
    }

    private async processUserMessageForBrainStorm(brainStorm: any, baseInstruction: string, mentor: any, maxRetries: number = 3) {
        // Smart retry loop for discussion agent message processing
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Discussion agent message processing attempt ${attempt}/${maxRetries}`);

                // Validate chat history before sending to Gemini
                if (!brainStorm.chatHistory || brainStorm.chatHistory.length === 0) {
                    throw new Error('Chat history is empty or undefined');
                }

                const response = await gemini.generateText({
                    contents: brainStorm.chatHistory,
                    instruction: baseInstruction
                });

                if (response && response.text && response.text.trim().length > 0) {
                    await this.userService.calculateUserTokenCount(brainStorm.userId, response.tokenCount);

                    let updatedBrainStorm: any = await BrainStorm.findOneAndUpdate(
                        { id: brainStorm.id },
                        { $push: { chatHistory: { role: mentor.name, content: response.text } } },
                        { new: true }
                    );
                    if (!updatedBrainStorm) throw new Error("updateBrainStorm can not find");

                    const agent: any = await this.brainstormAgentService.getBrainstormAgentById(mentor.agentId);
                    const result: any = await handleEmotion(updatedBrainStorm.chatHistory, mentor.name);

                    await this.userService.calculateUserTokenCount(brainStorm.userId, result.totalTokenCount);

                    await BrainStorm.findOneAndUpdate(
                        { id: brainStorm.id },
                        { $set: { 'progress.emotionNumber': result.confidenceNumber } }
                    );

                    console.log(`BrainStorm message processed successfully on attempt ${attempt}`);
                    return updatedBrainStorm;
                } else {
                    console.log(`Attempt ${attempt} failed: Empty or invalid response generated`);
                    if (attempt === maxRetries) {
                        throw new Error(`Failed to generate valid response after ${maxRetries} attempts`);
                    }
                }
            } catch (error: any) {
                console.error(`Attempt ${attempt} failed with error:`, error);

                // Check if it's a Gemini API error
                if (error.response && error.response.status === 400) {
                    console.error('Gemini API 400 error details:', error.response.data);
                    if (attempt === maxRetries) {
                        throw new Error(`Gemini API returned 400 error after ${maxRetries} attempts. Check chat history format and instruction content.`);
                    }
                } else if (attempt === maxRetries) {
                    throw new Error(`BrainStorm message processing failed after ${maxRetries} attempts: ${error.message}`);
                }

                // Wait before retry (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    private validateBrainStormAndAgent(brainStorm: any, agent: any) {
        if (this.brainStormOnProcessing.includes(brainStorm.id)) throw new Error('BrainStorm is already in progress');
        if (!agent) throw new Error('Agent not found');
        if (brainStorm.progress.state !== 'chatting') throw new Error('BrainStorm is not in chatting state');
    }

    private async toggleBrainStormAbility(brainStormId: string, isBrainStormAble: boolean) {
        const brainStorm = await BrainStorm.findOne({ id: brainStormId })
        if (!brainStorm) return;

        this.brainStormOnProcessing = this.brainStormOnProcessing.filter((brainStormId) => brainStormId !== brainStorm.id);
        if (!isBrainStormAble) {
            this.brainStormOnProcessing.push(brainStorm.id);
        }
    }

    async brainStormChatByMentor(brainStormId: string, userId: string, mentor: any) {
        const brainStorm = await BrainStorm.findOne({ id: brainStormId });
        if (!brainStorm) throw new Error("BrainStorm not found");
        const agent = await this.brainstormAgentService.getBrainstormAgentById(mentor.agentId);
        if (!agent) throw new Error("Agent not found");
        await this.sendMessageByBrainStormWithMentor(userId, brainStorm.id, brainStorm.workSpaceId, mentor);
        return await BrainStorm.findOne({ id: brainStorm.id });
    }

    async sendMessageByBrainStormWithMentor(userId: string, brainStormId: string, workSpaceId: string, mentor: any) {
        let [brainStorm, brainstormAgent]: any = await Promise.all([
            await BrainStorm.findOne({ id: brainStormId }),
            await BrainstormAgent.findOne({ id: mentor.agentId })
        ]);

        if (!brainStorm) throw new Error('BrainStorm not found');
        if (!brainstormAgent) throw new Error('Agent not found');
        if (brainStorm.userId !== userId) throw new Error('User is not chat owner!')
        this.validateBrainStormAndAgent(brainStorm, brainstormAgent);

        await this.toggleBrainStormAbility(brainStormId, false);

        try {
            const workSpace: any = await this.workSpaceService.getWorkSpaceById(workSpaceId);
            const baseInstruction = this.ruleService.buildBaseInstructionForBrainStormAgent(brainstormAgent, workSpace);

            const updatedChatLog = brainStorm.chatHistory.map((chat: any) => {
                const cleanChat = {
                    role: chat.role === mentor.name ? 'assistant' : 'user',
                    content: chat.content
                };
                return cleanChat;
            })

            const brainStormData: any = {
                ...brainStorm.toObject(),
                chatHistory: updatedChatLog
            }
            await Promise.all([
                this.processUserMessageForBrainStorm(brainStormData, baseInstruction, mentor),
            ]);

            brainStorm = await BrainStorm.findOne({ id: brainStormId })

        } catch (error: any) {
            console.error('chat error', error.message);
            throw error;
        } finally {
            await this.toggleBrainStormAbility(brainStormId, true);
        }
    }

    async getBrainStormById(brainStormId: string) {
        return await BrainStorm.findOne({ id: brainStormId });
    }

    async getBrainStormByIdWithUser(brainStormId: string, userId: string) {
        try {
            const brainstorm = await BrainStorm.findOne({ id: brainStormId });
            if (!brainstorm) throw new Error("Brainstorm not found");

            if (brainstorm.userId !== userId) {
                const workspace: any = await workSpaceService.getWorkSpaceById(brainstorm.workSpaceId);
                if (!!workspace && workspace.members && workspace.members.length > 0) {
                    const exist = workspace.members.filter((member: any) => member.userId == userId);
                    if (exist.length == 0 || !exist) throw new Error("User can not see Brainstorm");
                    else return brainstorm;
                }
                else throw new Error("Brainstorm Error")
            }
            return brainstorm
        } catch (error: any) {
            console.error('Error in getBrainstorm By Id:', error.message);
            throw error;
        }
    }


    async getBrainStormListByWorkSpaceId(workSpaceId: string) {
        return await BrainStorm.find({ workSpaceId: workSpaceId }).select('-chatHistory').sort({ createdAt: -1 });
    }

    async deleteBrainStorm(brainStormId: string) {
        return await BrainStorm.deleteOne({ id: brainStormId });
    }

    async getAllBrainStormList() {
        return await BrainStorm.find().select('-chatHistory').sort({ createdAt: -1 });
    }
}   