import { Schema, model } from 'mongoose';

const whitelistSchema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
  }
}, {
  timestamps: true,
});

export const Whitelist = model('Whitelist', whitelistSchema); 