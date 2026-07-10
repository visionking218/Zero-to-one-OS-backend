import { Schema, model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const mentorSchema = new Schema({
  agentId: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  imageUrl: {
    type: String,
    required: true,
  }
})

const BrainStormProgressSchema = new Schema({
  emotionNumber: {
    type: Number,
    default: 5
  },
  state: {
    type: String,
    enum: ['chatting', 'failed', "success", 'closed'],
    default: 'chatting'
  },
  isRevealable: {
    type: Boolean,
    default: false
  }
})

const BrainStormSchema = new Schema({
  id: {
    type: String,
    default: () => uuidv4(),
    unique: true
  },
  mentors: {
    type: [mentorSchema],
    default: []
  },
  workSpaceId: {
    type: String,
    required: true,
  },
  userId: {
    type: String,
    required: true,
  },
  docIds: {
    type: [String],
    default: []
  },
  name: {
    type: String,
    default: ""
  },
  chatHistory: [{
    role: {
      type: String,
      // enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
  }],
  progress: BrainStormProgressSchema,
}, {
  timestamps: true,
});

export const BrainStorm = model('BrainStorm', BrainStormSchema); 