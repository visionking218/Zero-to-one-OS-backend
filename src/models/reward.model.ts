import { Schema, model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const itemSchema = new Schema({
  cardType: {
    type: String,
    required: true
  },
  isMinted: {
    type: Boolean,
    default: false
  }
})

const rewardSchema = new Schema({
  id: {
    type: String,
    default: () => uuidv4(),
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
  items: {
    type: [itemSchema],
    required: true,
  },
  skills: {
    type: [itemSchema],
    required: true,
  },
  TMBTokenBalance: {
    type: Number,
    default: 0,
  }
}, {
  timestamps: true,
});

export const Reward = model('Reward', rewardSchema);