interface Content {
    role: string;
    content: string;
}

interface GeminiData {
    contents: GeminiContent[];
    system_instruction: InstructionFormat;
}

interface GeminiContent {
    role: string;
    parts: { text: string }[];
}

interface InstructionFormat {
    parts: { text: string };
}