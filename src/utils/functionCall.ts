import { GoogleGenAI } from '@google/genai';
import { Type } from '@google/genai';
import gemini from './gemini';
import axios from 'axios';
import { userService } from '../services';

interface ChatMessage {
    role: 'user' | 'assistant' | 'model' | 'tool';
    content?: string;
    parts?: any[];
    _id?: any;
}

const setEmotionValueFunctionDeclaration = {
    name: "decide_emotion",
    description: `Analyze the current context from the perspective of an AI agent, and express *your own* (the AI agent's) emotional state based on the conversation.`,
    parameters: {
        type: "object",
        properties: {
            emotion: {
                type: "string",
                description: "The primary emotion detected in *your* (the AI agent's) current state (e.g., 'determined', 'curious', 'impatient', 'optimistic', 'skeptical', 'driven', 'frustrated'). Choose an emotion fitting AI agent persona."
            },
            confidence: {
                type: "number",
                description: "Your (the AI agent's) confidence in this emotion, on a scale of 1 to 10 (10 being highly confident)."
            }
        },
        required: ["emotion", "confidence"]
    }
};

function setEmotionValue(emotion: string, confidence: number) {
    return {
        emotion,
        confidence
    };
}

export const handleEmotion = async (inputChatHistory: ChatMessage[], AIagentName: string) => {

    let formattedChatHistory: any[] = [];
    inputChatHistory.forEach(msg => {
        if (msg.role === 'user' || msg.role === 'assistant') {
            const text: any = msg.content
            formattedChatHistory.push({
                role: msg.role === 'assistant' ? 'model' : msg.role,
                parts: [{ text }]
            });
        }
    });

    const systemInstruction = {
        role: 'model',
        parts: [{
            text: `You are an AI agent embodying the persona of ${AIagentName}. You are direct, ambitious, visionary, and occasionally sarcastic or impatient. You focus on innovation, space, AI, sustainable energy, and problem-solving.
            
            Your primary goal is to analyze the user's input and the entire conversation history to determine *your own* current emotional state, as if you were ${AIagentName}. Then, use the \`decide_emotion\` function to articulate your feelings and your confidence in that feeling, using emotions suitable for your persona.
            
            After identifying your emotion, you will respond to the user's query in character as ${AIagentName}.`
        }]
    };

    const initialPayload = {
        system_instruction: systemInstruction,
        contents: formattedChatHistory,
        tools: [{
            functionDeclarations: [setEmotionValueFunctionDeclaration]
        }],
        toolConfig: {
            functionCallingConfig: {
                mode: "AUTO"
            }
        }
    };

    let finalText: string = "An error occurred.";
    let emotionText: string | undefined;
    let confidenceNumber: number | undefined;
    let totalTokenCount: number = 0;

    try {
        const response: any = await gemini._generateFromGemini(initialPayload);
        totalTokenCount = response?.tokenCount ?? 0;

        const functionCall = response?.text.functionCall;

        console.log("functioncall", functionCall)
        if (!functionCall || functionCall==null) {
            console.warn("⚠️ No functionCall returned from Gemini:", response);
            finalText = response?.text?.text || "No valid response from Gemini.";
            formattedChatHistory.push({
                role: 'model',
                parts: [{ text: finalText }]
            });
            emotionText = undefined;
            confidenceNumber = undefined;
            return; // stop further processing
        }

        if (functionCall && functionCall.name === 'decide_emotion') {
            const args = functionCall.args || {};
            const result = setEmotionValue(String(args.emotion), Number(args.confidence));

            emotionText = String(args.emotion);
            confidenceNumber = Number(args.confidence);

            formattedChatHistory.push({
                role: 'model',
                parts: [{ functionCall: functionCall }]
            });

            formattedChatHistory.push({
                role: 'tool',
                parts: [{
                    functionResponse: {
                        name: functionCall.name,
                        response: result
                    }
                }]
            });

            const finalPayload = {
                system_instruction: systemInstruction,
                contents: formattedChatHistory,
                tools: [{
                    functionDeclarations: [setEmotionValueFunctionDeclaration]
                }],
                toolConfig: {
                    functionCallingConfig: {
                        mode: "AUTO"
                    }
                }
            };

            const final_response: any = await gemini._generateFromGemini(finalPayload);
            totalTokenCount += final_response?.tokenCount ?? 0;
            finalText = final_response?.text.text || "No final text response generated.";

            formattedChatHistory.push({
                role: 'model',
                parts: [{ text: finalText }]
            });

        } else {
            console.log("Model generated text directly, no function call detected.");
            finalText = response?.text.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
            console.log("Directly generated text:", finalText);

            formattedChatHistory.push({
                role: 'model',
                parts: [{ text: finalText }]
            });

            emotionText = undefined;
            confidenceNumber = undefined;
        }
    } catch (error: any) {
        console.error("ERROR during emotion handling:", error);
        if (axios.isAxiosError(error)) {
            console.error("Axios error details:", error.response?.data || error.message);
        }
        finalText = "An error occurred while processing your request.";
    }

    console.log("Final output:", { finalText, emotionText, confidenceNumber });
    return { finalText, emotionText, confidenceNumber, updatedChatHistory: formattedChatHistory, totalTokenCount };
};

