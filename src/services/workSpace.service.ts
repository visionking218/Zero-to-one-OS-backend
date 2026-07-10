import { DiscussionAgent, VerifyAgent, WorkSpace } from '../models';
import { v4 as uuidv4 } from 'uuid';
import { RuleService } from './rule.service';
import gemini from '../utils/gemini';
import { RagService } from './rag.service';
import { chatService, userService } from '.';
import { UserService } from './user.service';
import { cleanResponseText } from '../utils';

export class WorkSpaceService {
    private ruleService: RuleService;
    private ragService: RagService;
    private userService: UserService;

    constructor() {
        this.ruleService = new RuleService();
        this.ragService = new RagService();
        this.userService = new UserService();
    }

    async createWorkSpace(message: string, userId: string) {
        const id = uuidv4();
        // Find an enabled verify agent
        let verifyAgent = await VerifyAgent.findOne({ status: "enable" });
        if (!verifyAgent) {
            // fallback: just get any agent if none enabled
            verifyAgent = await VerifyAgent.findOne({});
        }
        // Find all enabled discussion agents
        const discussionAgents = await DiscussionAgent.find({ status: "enable" });
        let discussionAgentIds: string[] = discussionAgents.map((agent: any) => agent.id);

        const name = await this.createWorkSpaceName(userId, message)
        const data = new WorkSpace({
            id,
            name,
            userId,
            mentors: discussionAgentIds,
            verify: {
                isverify: false,
                verifyAgentId: verifyAgent ? verifyAgent.id : '',
                verifyChatId: ""
            },
            members: {
                userId: userId,
                role: "CEO"
            }
        });
        await this.ragService.createVectorDB(id);
        const workSpace: any = await data.save();
        const chat = await chatService.createVerifyChat({ agentId: workSpace.verify.verifyAgentId, userId, currentWorkSpaceId: workSpace.id, message });
        return { workSpace, chat };
    }

    async createWorkSpaceName(userId: string, message: string) {
        const baseInstruction = this.ruleService.buildWorkSpaceName();
        const response = await gemini.generateText({
            contents: [{ role: 'user', content: message }],
            instruction: baseInstruction
        });
        await this.userService.calculateUserTokenCount(userId, response.tokenCount);
        return response.text;
    }

    async getWorkSpaces(userId: string) {
        const workSpaces = await WorkSpace.find({ userId })
        const invitedWorkSpaces = await WorkSpace.find({
            members: {
                $elemMatch: {
                    userId: userId,
                    role: { $ne: "CEO" }
                }
            }
        });
        return { workSpaces, invitedWorkSpaces };
    }

    async getAllWorkSpaces(page: number) {
        const pageSize = 20;
        return await WorkSpace.find().select('id name summary userId verify mentors').sort({ createdAt: -1 }).skip(page * pageSize).limit(pageSize);
    }

    async getWorkSpaceById(workSpaceId: string) {
        const workSpace = await WorkSpace.findOne({ id: workSpaceId });
        return workSpace;
    }

    async addVerifyChatId(chatId: string, workSpaceId: string) {
        const workSpace = await WorkSpace.findOne({ id: workSpaceId });
        if (workSpace) {
            if (!workSpace.verify) {
                workSpace.verify = {
                    isverify: false,
                    verifyAgentId: '',
                    verifyChatId: ''
                };
            }
            workSpace.verify.verifyChatId = chatId;
            await workSpace.save();
        }
    }

    async renameWorkSpace(workSpaceId: string, newName: string) {
        const workSpace = await WorkSpace.findOne({ id: workSpaceId });
        if (!workSpace) throw new Error("workSpace can not find");
        workSpace.name = newName;
        await workSpace.save();
        return workSpace;
    }

    async addDiscussionChatId(chatId: string, agentId: string, workSpaceId: string) {
        const workSpace = await WorkSpace.findOne({ id: workSpaceId });
        if (workSpace) {
            // Now safe to use .find and .push
            if (workSpace.discussionChatIds) {
                workSpace.discussionChatIds.push(chatId);
            }
            workSpace.markModified('discussionChatIds');
            await workSpace.save();
        }
    }

    async verifyWithAgent(workSpaceId: string) {
        return await WorkSpace.findOneAndUpdate(
            { id: workSpaceId },
            { 'verify.isverify': true }
        );
    }

    async createDoc(workSpaceId: string, chatIds: Array<any>, userInstruction: string, maxRetries: number = 3) {
        // Validate inputs
        const workSpace = await WorkSpace.findOne({ id: workSpaceId });
        if (!workSpace) throw new Error("workSpace can not find");
        
        const chatHistories = await chatService.getChatHistorysById(chatIds);
        if (chatHistories.length === 0) throw new Error("chat can not find");

        // Prepare common data
        const convertedChatHistory = await this.ruleService.buildDocContent(workSpace, chatHistories);
        const instruction = await this.ruleService.buildDocContentIstruction(userInstruction);
        const docsTypeInstruction = await this.ruleService.buildDocTypeInstruction(convertedChatHistory, userInstruction);
        
        // Get document type
        const response: any = await gemini.generateTextFromMessage(docsTypeInstruction);
        await this.userService.calculateUserTokenCount(workSpace.userId, response.tokenCount);

        // Smart retry loop for document generation
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Document generation attempt ${attempt}/${maxRetries}`);
                
                const docData = await gemini.generateText({
                    contents: [{ role: 'user', content: convertedChatHistory }],
                    instruction: instruction
                });
                
                await this.userService.calculateUserTokenCount(workSpace.userId, docData.tokenCount);
                const result = await this.ruleService.parseReviewResult(docData.text);
                console.log("result", result);
                if (result != null) {
                    // Successfully generated document
                    workSpace.docs = workSpace.docs || [];
                    const cleanedName = cleanResponseText(result.title);
                    const cleanedContent = cleanResponseText(result.content);
                    
                    const newDoc = {
                        docId: uuidv4(),
                        docType: response.text,
                        docName: cleanedName,
                        docContent: cleanedContent,
                        chatIds: [...chatIds],
                        createdAt: new Date(),
                        attempt: attempt
                    };
                    
                    workSpace.docs.push(newDoc);
                    await workSpace.save();
                    
                    console.log(`Document created successfully on attempt ${attempt}`);
                    return result;
                } else {
                    console.log(`Attempt ${attempt} failed: Invalid result format`);
                    if (attempt === maxRetries) {
                        throw new Error(`Failed to generate valid document after ${maxRetries} attempts`);
                    }
                }
            } catch (error: any) {
                console.error(`Attempt ${attempt} failed with error:`, error);
                if (attempt === maxRetries) {
                    throw new Error(`Document generation failed after ${maxRetries} attempts: ${error.message}`);
                }
                // Wait before retry (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    async deleteChatByWorkspace(chatId: string, workspaceId: string) {
        // Ensure we search correctly: _id for Mongo, or change to { id: workspaceId } if that's your custom field
        const workSpace: any = await WorkSpace.findOne({ id: workspaceId });
        if (!workSpace) {
            throw new Error("Delete Chat Error: Workspace not found");
        }
        workSpace.discussionChatIds = workSpace.discussionChatIds.filter((id: string) => id !== chatId);

        if (Array.isArray(workSpace.docs)) {
            workSpace.docs = workSpace.docs.map((doc: any) => ({
                ...doc,
                chatIds: doc.chatIds?.filter((id: string) => id !== chatId) || []
            }));
        }

        await workSpace.save();
    }

    async deleteDocs(docId: string, workSpaceId: string) {
        const workSpace = await WorkSpace.findOne({ id: workSpaceId });
        if (!workSpace) throw new Error("workSpace can not find");
        if (!workSpace.docs) return; // Nothing to delete
        // Use pull to remove the doc with the given docId
        workSpace.docs.pull({ docId });
        workSpace.markModified('docs');
        await workSpace.save();
    }

    async deleteWorkSpace(workSpaceId: string) {
        const workSpace = await WorkSpace.deleteOne({ id: workSpaceId });
        await this.ragService.removeVectorDB(workSpaceId);
        return workSpace;
    }

    async InviteMember(workSpaceId: string, memberEmail: string, userId: string) {
        try {
            const memberId = await userService.getUserIdByEmail(memberEmail);
            if (!memberId) throw new Error("Member is not found")

            const ownerWorkSpace = await WorkSpace.findOne({ id: workSpaceId });
            if (ownerWorkSpace == null) throw new Error("Owner workSpace can not find");
            if (ownerWorkSpace.userId !== userId) throw new Error("You can not invite yourself");

            const member = ownerWorkSpace.members.find((member: any) => member.userId == memberId);
            if (member) throw new Error("Member already invited");
            ownerWorkSpace.members.push({ userId: memberId, role: "member" });
            await ownerWorkSpace.save();
            return ownerWorkSpace;
        } catch (error: any) {
            throw new Error(error.message);
        }
    }

    async buildSummary(workSpaceId: string, chatId: string, maxRetries: number = 3) {
        // Validate inputs
        const workSpace: any = await WorkSpace.findOne({ id: workSpaceId });
        const chat = await chatService.getChatById(chatId);
        if (!workSpace || !chat) throw new Error("WorkSpace or Chat can not find");

        // Prepare common data
        const instruction = this.ruleService.buildSummaryInstruction();
        const convertedChatHistoryAndSummary = this.ruleService.buildSummaryContents(workSpace, chat.chatHistory);

        // Smart retry loop for summary generation
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Summary generation attempt ${attempt}/${maxRetries}`);
                
                const response = await gemini.generateText({
                    contents: [{ role: 'user', content: convertedChatHistoryAndSummary }],
                    instruction
                });

                if (response && workSpace) {
                    console.log("workspaceuserId", workSpace);
                    await this.userService.calculateUserTokenCount(workSpace.userId, response.tokenCount);
                    const cleanedSummary = cleanResponseText(response.text);
                    
                    // Validate that we got a meaningful summary
                    if (cleanedSummary && cleanedSummary.trim().length > 0) {
                        const updatedWorkSpace = await WorkSpace.findOneAndUpdate(
                            { id: workSpaceId },
                            { $set: { summary: cleanedSummary } },
                            { new: true }
                        );
                        
                        console.log(`Summary created successfully on attempt ${attempt}`);
                        return response.text;
                    } else {
                        console.log(`Attempt ${attempt} failed: Empty or invalid summary generated`);
                        if (attempt === maxRetries) {
                            throw new Error(`Failed to generate valid summary after ${maxRetries} attempts`);
                        }
                    }
                } else {
                    console.log(`Attempt ${attempt} failed: No response or workspace found`);
                    if (attempt === maxRetries) {
                        throw new Error(`Failed to generate summary after ${maxRetries} attempts`);
                    }
                }
            } catch (error: any) {
                console.error(`Attempt ${attempt} failed with error:`, error);
                if (attempt === maxRetries) {
                    throw new Error(`Summary generation failed after ${maxRetries} attempts: ${error.message}`);
                }
                // Wait before retry (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    async updateSummary(workSpaceId: string, chatId: string, maxRetries: number = 3) {
        // Validate inputs
        const workSpace: any = await WorkSpace.findOne({ id: workSpaceId });
        const chat = await chatService.getChatById(chatId);
        if (!workSpace || !chat) throw new Error("WorkSpace or Chat can not find");

        // Prepare common data
        const instruction = this.ruleService.updateSummaryInstruction();
        const convertedChatHistoryAndSummary = this.ruleService.buildSummaryContents(workSpace, chat.chatHistory);

        // Smart retry loop for summary update
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Summary update attempt ${attempt}/${maxRetries}`);
                
                const response = await gemini.generateText({
                    contents: [{ role: 'user', content: convertedChatHistoryAndSummary }],
                    instruction
                });

                if (response && workSpace) {
                    await this.userService.calculateUserTokenCount(workSpace.userId, response.tokenCount);
                    const cleanedSummary = cleanResponseText(response.text);
                    
                    // Validate that we got a meaningful summary
                    if (cleanedSummary && cleanedSummary.trim().length > 0) {
                        console.log("cleanedSummary", cleanedSummary);
                        const updatedWorkSpace = await WorkSpace.findOneAndUpdate(
                            { id: workSpaceId },
                            { $set: { summary: cleanedSummary } },
                            { new: true }
                        );
                        console.log("response", response);
                        
                        console.log(`Summary updated successfully on attempt ${attempt}`);
                        return response.text;
                    } else {
                        console.log(`Attempt ${attempt} failed: Empty or invalid summary generated`);
                        if (attempt === maxRetries) {
                            throw new Error(`Failed to generate valid summary update after ${maxRetries} attempts`);
                        }
                    }
                } else {
                    console.log(`Attempt ${attempt} failed: No response or workspace found`);
                    if (attempt === maxRetries) {
                        throw new Error(`Failed to update summary after ${maxRetries} attempts`);
                    }
                }
            } catch (error: any) {
                console.error(`Attempt ${attempt} failed with error:`, error);
                if (attempt === maxRetries) {
                    throw new Error(`Summary update failed after ${maxRetries} attempts: ${error.message}`);
                }
                // Wait before retry (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    async editSummary(workSpaceId: string, text: string) {
        try {
            const workSpace = await WorkSpace.findOne({ id: workSpaceId });
            if (!workSpace) throw new Error("can't find workSpace");
            const updatedWorkSpace = await WorkSpace.findOneAndUpdate(
                { id: workSpaceId },
                { $set: { summary: text } },
                { new: true }
            );
            return updatedWorkSpace
        } catch (error: any) {
            console.log("editSummary", error)
        }
    }

    async isVerifyChatId(chatId: string, workSpaceId: string) {
        const workSpace = await WorkSpace.findOne({ id: workSpaceId })
        if (!workSpace) throw new Error("workSpace can not find");
        if (workSpace.verify?.verifyChatId == chatId) return true;
        return false
    }

    async updateDocContent(workSpaceId: string, docId: string, userInstruction: string, maxRetries: number = 3) {
        // Validate inputs
        const workSpace: any = await WorkSpace.findOne({ id: workSpaceId });
        if (!workSpace) throw new Error("WorkSpace not found");

        // Find index of the document
        const docIndex = workSpace.docs.findIndex((d: any) => d.docId === docId);
        if (docIndex === -1) throw new Error("Doc not found");

        const doc = workSpace.docs[docIndex];

        // Prepare common data
        const chatHistories = await chatService.getChatHistorysById(doc.chatIds);
        const instruction = this.ruleService.buildUpdateDocInstruction(doc.doctype, userInstruction);
        const convertedChatHistoryAndSummary = this.ruleService.buildUpdateDocContent(
            workSpace,
            chatHistories,
            doc.docContent
        );

        // Smart retry loop for document content update
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`Document content update attempt ${attempt}/${maxRetries}`);
                
                const response = await gemini.generateText({
                    contents: [{ role: 'user', content: convertedChatHistoryAndSummary }],
                    instruction
                });

                if (response && workSpace) {
                    await this.userService.calculateUserTokenCount(workSpace.userId, response.tokenCount);
                    const cleanedDocContent = cleanResponseText(response.text);
                    
                    // Validate that we got meaningful content
                    if (cleanedDocContent && cleanedDocContent.trim().length > 0) {
                        // Replace the doc object so Mongoose detects the change
                        workSpace.docs[docIndex] = {
                            docType: doc.docType,
                            docId: doc.docId,
                            docName: doc.docName,
                            docContent: cleanedDocContent
                        };
                        await workSpace.save();
                        
                        console.log(`Document content updated successfully on attempt ${attempt}`);
                        return response.text;
                    } else {
                        console.log(`Attempt ${attempt} failed: Empty or invalid document content generated`);
                        if (attempt === maxRetries) {
                            throw new Error(`Failed to generate valid document content after ${maxRetries} attempts`);
                        }
                    }
                } else {
                    console.log(`Attempt ${attempt} failed: No response or workspace found`);
                    if (attempt === maxRetries) {
                        throw new Error(`Failed to update document content after ${maxRetries} attempts`);
                    }
                }
            } catch (error: any) {
                console.error(`Attempt ${attempt} failed with error:`, error);
                if (attempt === maxRetries) {
                    throw new Error(`Document content update failed after ${maxRetries} attempts: ${error.message}`);
                }
                // Wait before retry (exponential backoff)
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    async getDocContentsByIds(docIds: string[], workSpaceId: string) {
        const workspace = await WorkSpace.findOne({ id: workSpaceId });
        if (!workspace) throw new Error("Workspace not found");

        const filteredDocs = workspace.docs.filter((doc: any) => docIds.includes(doc.docId));
        const docContents = filteredDocs.map(doc => doc.docContent);
        return docContents;
    }
}