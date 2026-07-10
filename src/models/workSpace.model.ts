import { Schema, model } from 'mongoose';

const doc = new Schema({
    docId: {
        type: String,
        require: true
    },
    docType: {
        type: String,
        default: "Non-Type",
    },
    docName: {
        type: String,
        default: ""
    },
    docContent: {
        type: String,
        default: ""
    },
    chatIds: {
        type: [String],
        default: []
    }
})

const member = new Schema({
    userId: {
        type: String,
        require: false
    },
    role: {
        type: String,
        require: false
    }
})

const workSpaceSchema = new Schema({
    id: {
        type: String,
        required: true,
        unique: true,
    },
    name: {
        type: String,
        required: true,
    },
    summary: {
        type: String,
        required: false,
    },
    userId: {
        type: String,
        required: true,
    },
    members: {
        type: [member],
        require: false
    },
    docs: {
        type: [doc],
        require: false
    },
    verify: {
        isverify: {
            type: Boolean,
            default: false
        },
        verifyAgentId: {
            type: String,
            default: "default"
            // required: true
        },
        verifyChatId: {
            type: String,
            default: ""
        }
    },
    mentors: {
        type: [String],
        default: []
    },
    discussionChatIds: {
        type: [String],
        default: []
    }
}, {
    timestamps: true,
});

export const WorkSpace = model('WorkSpace', workSpaceSchema);   