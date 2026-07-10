import path from 'path';
import { pipeline } from '@xenova/transformers';
import { LocalIndex } from 'vectra';
import fs from 'fs';
import gemini from '../utils/gemini';
import { ruleService } from '.';
import { UserService } from './user.service';


// // Main 
// async  main() {
//     console.log('Starting embedding spike demo...');
//     await ensureIndex();
//     await addSentences(sentences);
//     await query('who are you?');
//     await query('could you tell me about yourself?');
//     console.log('\nDemo completed');
// }

// main().catch(console.error);

export class RagService {
    private userService: UserService;
    constructor() {
        this.userService = new UserService();
    }

    private getIndexForWorkspace(workSpaceId: string) {
        const indexPath = path.join(__dirname, 'vectra-index', workSpaceId);
        return new LocalIndex(indexPath);
    }

    async createVectorDB(workSpaceId: string) {
        // const index = this.getIndexForWorkspace(workSpaceId);
        // const splitSentences = summary
        //     .split('.')
        //     .map(s => s.trim())
        //     .filter(s => s.length > 0);
        await this.ensureIndex(workSpaceId);
        // await this.addSentences(workSpaceId, splitSentences);
    }

    async updateVectorDB(workSpaceId: string, summary: string) {
        // const index = this.getIndexForWorkspace(workSpaceId);
        // const splitSentences = summary
        //     .split('.')
        //     .map(s => s.trim())
        //     .filter(s => s.length > 0);
        await this.ensureIndex(workSpaceId);
        // await this.addSentences(workSpaceId, splitSentences);
    }

    async getEmbeddings(texts: string[]) {
        const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
        const embeddings = await extractor(texts, {
            pooling: 'mean',
            normalize: true,
        });
        // Convert Tensor to array before mapping
        const embeddingsArray = embeddings.data as number[][];
        return embeddingsArray
    }

    async ensureIndex(workSpaceId: string) {
        const index = this.getIndexForWorkspace(workSpaceId);
        if (!(await index.isIndexCreated())) {
            await index.createIndex();
            console.log("Index created", workSpaceId);
        } else {
            console.log('Index already exists');
        }
    }

    async addSentences(workSpaceId: string, sentences: string[]) {
        const index = this.getIndexForWorkspace(workSpaceId);
        const vectors = await this.getEmbeddings(sentences);
        for (let i = 0; i < sentences.length; i++) {
            await index.insertItem({
                vector: vectors[i] as number[],
                metadata: { text: sentences[i] },
            });
        }
    }

    async query(workSpaceId: string, text: string): Promise<string> {
        const index = this.getIndexForWorkspace(workSpaceId);
        const [queryVector] = await this.getEmbeddings([text]);
        const results = await index.queryItems(queryVector, text, 5);

        if (results.length === 0) {
            console.log('No results found.');
            return "";
        } else {
            const resultTexts: string[] = [];
            for (const result of results) {
                const resultText = `${result.item.metadata.text}`;
                resultTexts.push(resultText);
            }
            return resultTexts.join('\n');
        }
    }

    async updateVectorDBwithSummary(workSpaceId: string, chat: any) {
        // Update vector database when chat history reaches 10 or 11 messages
        if (chat.chatHistory && (chat.chatHistory.length % 2 == 0 || chat.chatHistory.length % 10 == 1)) {

            // Extract only the last 10 messages from chat history
            const messages = chat.chatHistory.slice(-10); // Get only the last 10 messages

            if (messages.length > 0) {
                const oldSummary: string = await this.getAllVectorDB(workSpaceId);
                // Create a summary from all messages
                const instruction = ruleService.buildUpdateSummaryInstructionForRag();
                const convertedChatHistory = ruleService.buildUpdateSummaryContentForRag(oldSummary, messages);

                const response = await gemini.generateText({
                    contents: [{ role: 'user', content: convertedChatHistory }],
                    instruction
                });
                await this.userService.calculateUserTokenCount(chat.userId, response.tokenCount);

                // Remove old vector database index for this workspace
                await this.removeVectorDB(workSpaceId);

                // Update the vector database with the new summary
                await this.updateVectorDB(workSpaceId, response.text);
                console.log('Vector database updated successfully');
            }
        }
    }

    async removeVectorDB(workSpaceId: string) {
        const indexPath = path.join(__dirname, 'vectra-index', workSpaceId);

        // Check if the index directory exists
        if (fs.existsSync(indexPath)) {
            // Remove the entire directory and its contents
            fs.rmSync(indexPath, { recursive: true, force: true });
        } else {
            console.log(`No existing vector database found for workspace ${workSpaceId}`);
        }
    }

    async getAllVectorDB(workSpaceId: string): Promise<string> {
        const index = this.getIndexForWorkspace(workSpaceId);

        try {
            // Check if index exists
            if (!(await index.isIndexCreated())) {
                console.log(`No vector database found for workspace ${workSpaceId}`);
                return "";
            }

            // Get all items from the index
            const allItems = await index.listItems();

            if (allItems.length === 0) {
                console.log(`No items found in vector database for workspace ${workSpaceId}`);
                return "";
            }

            // Extract text content from all items
            const allTexts = allItems.map(item => item.metadata.text).filter(Boolean);
            const combinedText = allTexts.join('. ');

            return combinedText;
        } catch (error) {
            console.error(`Error retrieving vector database for workspace ${workSpaceId}:`, error);
            return "";
        }
    }
}