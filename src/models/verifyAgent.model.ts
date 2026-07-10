import { Schema, model } from 'mongoose';

const verifyAgentSchema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  userDescription: {
    type: String,
    required: true,
  },
  userGoal: {
    type: String,
    required: true,
  },
  agentInstruction: {
    type: String,
    required: true,
  },
  scoreInstruction: {
    type: String,
    required: true,
  },
  imageUrl: {
    type: String,
    required: true,
  },
  skills: {
    type: [String],
    required: false,
  },
  likes: {
    count: {
      type: Number,
      default: 0
    },
    userIds: [{
      type: String, // Store user addresses who liked
      required: true
    }]
  },
  usageCount: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    default: "disable",
    enum: ["test", "enable", "disable"]
  },
  maxChatCount: {
    type: Number,
    default: 20
  },
  agentMaxResCount: {
    type: Number,
    default: 30
  },
}, {
  timestamps: true,
});

export const VerifyAgent = model('VerifyAgent', verifyAgentSchema); 