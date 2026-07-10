import { Schema, model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const itemSchema = new Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
  },
  revealableCount: {
    type: Number,
    default: 0
  },
  extraMessageCount: {
    type: Number,
    default: 0
  },
  extraAttemptCount: {
    type: Number,
    default: 0
  },
  tokenReceivableCount: {
    type: Number,
    default: 0
  },
  TMBTokenBalance: {
    type: Number,
    default: 0
  },
  specialCount: {
    type: Number,
    default: 0
  },
  skillCards: {
    type: Array,
    default: []
  }
})

export const Item = model('item', itemSchema);