import { Schema, model } from 'mongoose';

const errorRecordSchema = new Schema({
    id: {
        type: String,
        required: true,
        unique: true,
    },
    type: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    userId: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
});

export const ErrorRecord = model('Error', errorRecordSchema);   