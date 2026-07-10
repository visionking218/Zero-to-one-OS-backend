import { ErrorRecord } from '../models';
import { v4 as uuidv4 } from 'uuid';

export class ErrorService {
    async createError(type: string, description: string, userId: string) {
        const id = uuidv4();
        const data = new ErrorRecord({ id, type, description, userId });
        return await data.save();
    }

    async getErrors() {
        return await ErrorRecord.find();
    }
}   