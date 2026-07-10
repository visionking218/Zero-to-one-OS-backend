import dotenv from 'dotenv';
dotenv.config();

import gemini from '../gemini';

describe('gemini', () => {
    it("should get gemini", async () => {
        const result = await gemini.generateTextFromMessage("I want to build a staking smart contract");
        console.log(result);
        expect(typeof result).toBe('string');
    }, 100000);

    it("should convert to gemini format", async () => {
        const contents = [
            {
                role: "user",
                content: "I want to build a staking smart contract"
            }
        ]
        const result = (gemini as any)._convertToGeminiFormat(contents);

        expect(result).toEqual([{
            role: "user",
            parts: [{
                text: "I want to build a staking smart contract"
            }]
        }])
    });

    it("should convert to instruction format", async () => {
        const instruction = "you are a requirement analyst, conform requirement with criteria";
        const result = (gemini as any)._convertToInstructionFormat(instruction);
        expect(result).toEqual({
            parts: {
                text: instruction
            }
        });
    })
});