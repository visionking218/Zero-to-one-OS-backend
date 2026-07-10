import { Schema, model } from 'mongoose';

const discussionAgentSchema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
  },
  name:{
    type: String,
    required: true,
  },
  userDescription: {
    type: String,
    required: true,
  },
  agentInstruction: {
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
  event: {
    type: String,
    default:"",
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
    default: "enable",
    enum: ["test", "enable", "disable"]
  },
  agentMaxResCount: {
    type: Number,
    default: 30
  },
}, {
  timestamps: true,
});

export const DiscussionAgent = model('DiscussionAgent', discussionAgentSchema); 