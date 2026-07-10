import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { chatService, errorService } from '../services';
import { generateGeminiResponse } from '../utils';

interface MessageElement {
    type: string;
    role: string;
    content: string;
    models: {
        prosody: {
            scores: { [key: string]: number };
        };
    };
    time?: {
        begin: number;
        end: number;
    };
}

interface IncomingMessage {
    messages: MessageElement[];
    custom_session_id: string;
}

interface ChatCompletionChunk {
    id: string;
    object: "chat.completion.chunk";
    created: number;
    model: string;
    system_fingerprint?: string;
    choices: [{
        index: number;
        delta: {
            content?: string;
            role?: string;
        };
        finish_reason: "stop" | null;
    }];
}

export class ChatController {
    async createChat(req: Request, res: Response) {
        try {
            console.log("create chat")
            const chat = await chatService.createDiscussionChat(req.body);
            if (!chat) {
                res.status(400).json({ message: 'User can\'t access' });
                return;
            }
            res.status(201).json({ message: 'Chat created successfully', data: chat });
        } catch (error: any) {
            console.log("createChat", error.message);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error.message });
        }
    }

    async getChatByUSerId(req: Request, res: Response) {
        try {
            console.time("getChatByUSerId")
            const userId = req.userId;
            if (!userId) {
                res.status(400).json({ message: 'cat not find user' });
                return;
            }
            const chats = await chatService.getChatByUserId(userId);
            console.timeEnd("getChatByUSerId")
            res.json(chats)
        } catch (error: any) {
            res.status(500).json({ message: error.message });
        }
    }

    async getChatListByWorkSpaceId(req: Request, res: Response) {
        try {
            const { workSpaceId } = req.params;
            const chats = await chatService.getChatListByWorkSpaceId(workSpaceId);
            res.json(chats)
        } catch (error: any) {
            res.status(500).json({ message: error.message });
        }
    }

    async getChatById(req: Request, res: Response) {
        try {
            const { chatId } = req.params;
            if (!chatId) {
                res.status(400).json({ message: 'chat not find chatId' });
                return;
            }
            const chat = await chatService.getChatById(chatId)
            res.json(chat)
        } catch (error: any) {
            res.status(500).json({ message: error.message });
        }
    }

    async getChatByIdWithUser(req: Request, res: Response) {
        try {
            const userId = req.userId;
            const { chatId } = req.params;
            if (!chatId || !userId) {
                res.status(400).json({ message: 'chat not find chatId' });
                return;
            }
            const chat = await chatService.getChatByIdWithUser(chatId, userId);
            res.status(200).json(chat);
        } catch (error: any) {
            res.status(500).json({ message: error.message });
        }
    }


    async getAllChatsWithAdmin(req: Request, res: Response): Promise<void> {
        try {
            const { page } = req.body;
            const chats = await chatService.getAllChatsWithAdmin(page);
            res.status(200).json(chats);
        } catch (error: any) {
            console.log("getAllChatsWithAdmin", error);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching chats', error });
        }
    }

    async getChatByWorkSpaceId(req: Request, res: Response): Promise<void> {
        try {
            const chat = await chatService.getChatByWorkSpaceId(req.params.agentId, req.params.userId, req.params.workSpaceId);
            res.status(200).json(chat);
        } catch (error: any) {
            console.log("getChatByWorkSpaceId", error);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching chat', error });
        }
    }

    async chat(req: Request, res: Response): Promise<void> {
        try {
            const chat = await chatService.sendMessage(req.params.agentId, req.params.userId, req.params.chatId, req.body.message, req.params.workSpaceId);
            res.status(200).json(chat);
        } catch (error: any) {
            console.log("chat", error.message);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error chatting', error });
        }
    }

    async editChat(req: Request, res: Response): Promise<void> {
        try {
            const { userId, chatId, contentId } = req.params;
            const { message } = req.body;
            if (userId !== req.userId) throw new Error("this is not your chat")
            const chat = await chatService.sendEditMessage(chatId, contentId, message);
            res.status(200).json(chat);
        } catch (error: any) {
            console.log("chat", error.message);
            if (req.userId) {
                await errorService.createError("Edit chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error Edit chatting', error });
        }
    }

    async claimReward(req: Request, res: Response): Promise<void> {
        try {
            const chat = await chatService.getVerify(req.params.agentId, req.params.userId, req.params.workSpaceId);
            res.status(200).json(chat);
        } catch (error: any) {
            console.log("claimReward", error);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error claiming', error });
        }
    }

    async restartChat(req: Request, res: Response): Promise<void> {
        try {
            const chat = await chatService.restartChat(req.params.agentId, req.params.userId, req.params.workSpaceId);
            if (!chat) {
                res.status(400).json({ message: 'You have no extra attempts left.' });
                return;
            }
            res.status(200).json(chat);
        } catch (error: any) {
            console.log("restartChat", error.message);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error restarting chat', error });
        }
    }

    async getReasonMessage(req: Request, res: Response) {
        try {
            const { chatId } = req.params;

            const result = await chatService.getReasonMessage(chatId);
            return res.status(200).json(result);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching reason message', error });
        }
    }

    async getRevealState(req: Request, res: Response) {
        try {
            const { chatId } = req.params;
            const result = await chatService.getRevealState(chatId);
            return res.status(200).json(result);
        } catch (error: any) {
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error fetching reveal state', error });
        }
    }

    async createSharedChat(req: Request, res: Response) {
        try {
            const sharedId = await chatService.createSharedChat(req.params.chatId);
            res.status(200).json(sharedId);
        } catch (error: any) {
            console.log("createSharedChat", error.message);
            if (req.userId) {
                await errorService.createError("createSharedChat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: 'Error chatting', error });
        }
    }

    async getSharedChat(req: Request, res: Response) {
        try {
            const sharedChat = await chatService.getSharedChat(req.params.sharedId);
            res.status(200).json(sharedChat);
        } catch (error: any) {
            console.log("getSharedChat", error.message);
            if (req.userId) {
                await errorService.getErrors();
            }
            res.status(500).json({ message: 'Error chatting', error });
        }
    }

    async deleteChat(req: Request, res: Response) {
        try {
            const { chatId } = req.params;
            const userId = req.userId;
            if (!chatId || !userId) {
                return res.status(400).json({ message: 'chatId is required' });
            }
            const result = await chatService.deleteChat(chatId, userId);
            res.status(200).json(result);
        } catch (error: any) {
            console.log("deleteChat", error.message);
            if (req.userId) {
                await errorService.createError("chat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error.message });
        }
    }

    async getAccesssTokenForEVI(req: Request, res: Response) {
        try {
            const result = await chatService.getAccessTokenForEVI();
            res.status(200).json(result);
        } catch (error: any) {
            console.log("getAccessToken", error);
            if (req.userId) {
                await errorService.createError("audiochat", error.message, req.userId || "unknown");
            }
            res.status(500).json({ message: error.message });
        }
    }

    async audioChat(req: Request, res: Response) {
        try {
            console.log('\n🚀 CLM Endpoint Hit');
            console.log('Request headers:', req.headers);
            console.log('Request body keys:', Object.keys(req.body));

            const requestBody = req.body as IncomingMessage;
            const { messages } = requestBody;
            const customSessionId: string = req.query.custom_session_id as string || uuidv4();

            // Parse the encoded data
            const [sessionId, chatId] = customSessionId.split('|');

            console.log('Decoded data:', { sessionId, chatId });

            console.log('Custom Session ID from query:', sessionId);
            console.log('Messages received:', messages?.length || 0);

            if (!messages || !Array.isArray(messages)) {
                console.error('❌ Invalid messages format');
                return res.status(400).json({ error: 'Invalid messages format' });
            }

            // Set Server-Sent Events headers exactly as required by Hume
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Headers', 'Cache-Control, Authorization');

            console.log('✅ Starting streaming response to Hume...');

            let chunkCount = 0;
            for await (const chunk of generateGeminiResponse(messages, sessionId, chatId)) {
                chunkCount++;
                console.log(`Sending chunk ${chunkCount}:`, chunk.substring(0, 100));
                res.write(chunk);
            }

            console.log(`✅ Streaming complete. Total chunks sent: ${chunkCount}`);
            res.end();

        } catch (error) {
            console.error('❌ Error in CLM endpoint:', error);

            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');

            const errorChunk: ChatCompletionChunk = {
                id: `chatcmpl-${Date.now()}`,
                object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000),
                model: "gemini-pro",
                choices: [{
                    index: 0,
                    delta: {
                        role: "assistant",
                        content: "I apologize, but I'm experiencing technical difficulties. Please try again."
                    },
                    finish_reason: "stop",
                }]
            };

            res.write(`data: ${JSON.stringify(errorChunk)}\n\n`);
            res.write(`data: [DONE]\n\n`);
            res.end();
        }

    }
}

