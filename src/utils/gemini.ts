import axios from "axios";
import { HttpsProxyAgent } from 'https-proxy-agent';
import { handleEmotion } from "./functionCall";

export class GEMINI {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async generateTextFromMessage(message: string): Promise<any> {
        const contents: Content[] = [{
            role: "user",
            content: message
        }];
        const geminiContents = this._convertToGeminiFormat(contents);
        const data: any = { contents: geminiContents }
        const data_text = await this._generateFromGemini(data);
        return { text: data_text.text.text, tokenCount: data_text.tokenCount }
    }

    async generateText({ contents, instruction = "" }: { contents: Content[]; instruction?: string }) {
        const geminiContents = this._convertToGeminiFormat(contents);
        const geminiInstruction = this._convertToInstructionFormat(instruction);
        const data: GeminiData = { contents: geminiContents, system_instruction: geminiInstruction };

        const temp_data: any = await this._generateFromGemini(data);
        const temp_sentense = temp_data.text;
        return {
            text: temp_sentense.text,
            tokenCount: temp_data.tokenCount
        }
    }

    // async _generateFromGemini(data: GeminiData | any, returnFullResponse = false): Promise<any> {
    //     const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.apiKey}`;
    //     let response;
    //     const proxyAgent = this.getAgent();

    //     if (process.env.PROXY_ENABLE) {
    //         response = await axios.post(apiUrl, data, {
    //             httpsAgent: proxyAgent,
    //         });
    //     } else {
    //         response = await axios.post(apiUrl, data);
    //     }
        
    //     const tokenCount = response.data.usageMetadata.totalTokenCount;
    //     const candidates = response?.data?.candidates;

    //     if (candidates?.length==0) {
    //         console.error("❌ No candidates returned from Gemini:", response.data);
    //         return { text: null, tokenCount };
    //     }

    //     const generatedContent = candidates[0]?.content;
    //     const firstPart = generatedContent.parts[0];

    //     console.log("✅ generatedContent:", firstPart);
    //     return {
    //         text: firstPart,
    //         tokenCount
    //     };
    // }

    async _generateFromGemini(data: GeminiData | any, returnFullResponse = false): Promise<any> {
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.apiKey}`;
    const proxyAgent = this.getAgent();

    let response;
    try {
        if (process.env.PROXY_ENABLE) {
            response = await axios.post(apiUrl, data, { httpsAgent: proxyAgent });
        } else {
            response = await axios.post(apiUrl, data);
        }
    } catch (err: any) {
        console.error("❌ Gemini API request failed:", err.message);
        throw err;
    }

    const tokenCount = response.data?.usageMetadata?.totalTokenCount ?? 0;
    const candidates = response.data?.candidates ?? [];

    if (candidates.length === 0) {
        console.error("❌ No candidates returned from Gemini:", response.data);
        return { text: null, tokenCount };
    }

    const generatedContent = candidates[0]?.content;
    const parts = generatedContent?.parts;

    if (!parts || parts.length === 0) {
        console.error("⚠️ No parts found in candidate:", candidates[0]);
        return { text: null, tokenCount };
    }

    const firstPart = parts[0];
    console.log("✅ generatedContent:", firstPart);

    return {
        text: firstPart,
        tokenCount
    };
}



    private _convertToGeminiFormat(contents: Content[]): GeminiContent[] {
        return contents.map(content => ({
            role: content.role,
            parts: [{
                text: content.content
            }]
        }));
    }

    private _convertToInstructionFormat(instruction: string): InstructionFormat {
        return {
            parts: {
                text: instruction
            }
        };
    }

    private getAgent() {
        const proxyHost = process.env.PROXY_HOST;
        const proxyPort = process.env.PROXY_PORT;; // Replace with your proxy's port
        const proxyUser = process.env.PROXY_USER; // Optional
        const proxyPass = process.env.PROXY_PASS; // Optional
        // Create a proxy agent
        const proxyUrl = `http://${proxyUser}:${proxyPass}@${proxyHost}:${proxyPort}`;
        return new HttpsProxyAgent(proxyUrl);
    }
}

const gemini = new GEMINI(process.env.GEMINI_KEY as string);
export default gemini;
