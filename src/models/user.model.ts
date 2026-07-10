import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: false,
    sparse: true
  },
  emailOTP: {
    type: String,
    required: false,
  },
  emailVerified: {
    type: Boolean,
    default: false,
  },
  access_token: {
    type: String,
    required: false,
  },
  refresh_token: {
    type: String,
    required: false,
  },
  id_token: {
    type: String,
    required: false,
  },
  ownToken:{
    type: String,
    required: false,
  },
  tokenHashToChangePassword: {
    used: {
      type: Boolean,
      default: false,
    },
    tokenHash: {
      type: String,
      required: false,
    },
    expiryDate: {
      type: Date,
      required: false,
    },
  },
  googleExpiryDate: {
    type: Date,
    required: false,
  },
  password: {
    type: String,
    required: false,
  },
  googlePicture: {
    type: String,
    required: false,
  },
  name: {
    type: String,
    required: true,
  },
  bio: {
    type: String,
    required: false,
    default: ""
  },
  isAdmin: {
    type: Boolean,
    default: false,
  },
  isTester: {
    type: Boolean,
    default: false
  },
  tokenCount: {
    type:  mongoose.Schema.Types.BigInt,
    default: BigInt(0)
  },
  lastSubscribedDate: {
    type: Date,
    required: false,
    default: Date.now
  },
  accountType: {
    type: String,
    enum: ['temp', 'free', 'premium'],
    default: 'free'
  },
  accessMissionCount: {
    type: Number,
    default: 0,
  },
  maxAccessMissionCount: {
    type: Number,
    require: true,
    default: 10
  },
  avatar: {
    type: String,
    default: ""
  },
  lastError: {
    type: String,
    required: false,
    default: ""
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});
// Ensure BigInt fields are serializable when converting to JSON / plain objects
userSchema.set('toJSON', {
  transform: (_doc: any, ret: any) => {
    Object.keys(ret).forEach((key) => {
      if (typeof ret[key] === 'bigint') {
        // Serialize BigInt as string to preserve precision
        ret[key] = ret[key].toString();
      }
    });
    return ret;
  }
});
userSchema.set('toObject', {
  transform: (_doc: any, ret: any) => {
    Object.keys(ret).forEach((key) => {
      if (typeof ret[key] === 'bigint') {
        // Serialize BigInt as string to preserve precision
        ret[key] = ret[key].toString();
      }
    });
    return ret;
  }
});
export const User = mongoose.model('User', userSchema);