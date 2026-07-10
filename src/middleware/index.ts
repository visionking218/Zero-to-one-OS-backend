import { NextFunction, Request, Response } from "express";
import { ethers } from "ethers";
import jwt from "jsonwebtoken";
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';


import { adminService, userService } from "../services";
import { log } from "console";
import { google } from "googleapis";
import { decryptToken, refreshAccessToken } from "../utils";

interface GoogleUser {
    email: string;
    name: string;
    picture: string;
    sub: string;
}

class Middleware {
    verifySignature = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const googleData: any = req.headers['x-auth-google'] as string;
            const emailData: any = req.headers['x-auth-email'] as string;

            if (!googleData && !emailData) return res.status(401).json({ message: "Auth is not defined" })

            if (googleData) {
                const decoded = decryptToken(googleData);
                const googleUserId = await userService.getUserIdByEmail(decoded.email);
                if (!googleUserId) return res.status(401).json({ message: 'User not found' });
                if (googleUserId !== decoded.userId) return res.status(401).json({ message: 'Invalid signature' });
                
                if (decoded.expiryDate < Date.now()) {
                    const user = await userService.getUserByUserId(googleUserId);
                    if (!user) return res.status(401).json({ message: 'User not found' });
                    if (!user.refresh_token) return res.status(401).json({ message: 'Token expired' });
                    const newTokens = await refreshAccessToken(user.refresh_token);
                    console.log("newTokens", newTokens.expiry_date)
                    const result = await userService.refreshUserInfo(newTokens, user);
                }
                req.userId = googleUserId;
                next();
            }

            if (emailData) {
                const emailUserId = await userService.getUserIdByEmail(emailData);
                if (!emailUserId) return res.status(401).json({ message: 'User not found' });
                req.userId = emailUserId;
                next();
            }
        } catch (error) {
            console.log("verifySignature", error);
            return res.status(401).json({ message: 'Invalid signature', error });
        }
    }

    verifyAdminSignature = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const googleEmail = req.headers['x-auth-googletoken'] as string;
            if (!googleEmail) return res.status(401).json({ message: "Auth is not defined" })

            const isAdmin = await adminService.isAdmin(googleEmail);
            if (googleEmail.toLowerCase() !== process.env.ADMIN_EMAIL?.toLowerCase() && !isAdmin) {
                return res.status(401).json({ message: 'Invalid admin email' });
            }
            const userId = await userService.getUserIdByEmail(googleEmail);
            if (!userId) {
                return res.status(401).json({ message: 'User not found' });
            }
            req.userId = userId;
            next();
        } catch (error) {
            console.log("verifyAdminSignature", error);
            return res.status(401).json({ message: 'Invalid signature', error });
        }
    }
}

export const middleware = new Middleware();