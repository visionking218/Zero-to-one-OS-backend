import { Schema, model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const ChatProgressSchema = new Schema({
    rate: {
        type: Number
    },
    emotionNumber: {
        type: Number,
        default: 5
    },
    message: {
        type: String,
    },
    state: {
        type: String,
        enum: ['chatting', 'failed', "success", 'closed'],
        default: 'chatting'
    },
    isRevealable: {
        type: Boolean,
        default: false
    },
    reviewScore: {
        emotion: {
            type: Number,
            default: 0
        },
        personalization: {
            type: Number,
            default: 0
        },
        imperfection: {
            type: Number,
            default: 0
        },
        overcoherence: {
            type: Number,
            default: 0
        },
        goal_alignment: {
            type: Number,
            default: 0
        }
    }
})

const SharedChatSchema = new Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    agentId: {
        type: String,
        required: true,
    },
    agentTitle: {
        type: String,
        required: true,
    },
    userId: {
        type: String,
        required: true,
    },
    chatHistory: [{
        role: {
            type: String,
            enum: ['user', 'assistant'],
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
    }],
    progress: ChatProgressSchema,
}, {
    timestamps: true,
});

export const SharedChat = model('SharedChat', SharedChatSchema); 