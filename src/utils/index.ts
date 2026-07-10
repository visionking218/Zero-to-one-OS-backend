import sgMail from '@sendgrid/mail';
import { google } from "googleapis";
import dotenv from 'dotenv';
import { OAuth2Client } from "google-auth-library";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from "bcrypt";
import { Chat } from '../models';
import { chatService, discussionAgentService, ruleService, workSpaceService } from '../services';
import gemini from './gemini';
dotenv.config();
sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
const SECRET_KEY = process.env.SECRET_KEY || "my_super_secret_key_32bytes"; // source secret, will be stretched to 32 bytes
const DERIVED_KEY = crypto.createHash("sha256").update(SECRET_KEY).digest(); // 32-byte key for AES-256
const IV_LENGTH = 16;
const saltRounds = 12;

export const cleanResponseText = (text: string): string => {
  return text
    // remove fenced code blocks (``` ... ```)
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```/g, ""))
    // remove inline code backticks (`...`)
    .replace(/`([^`]+)`/g, "$1")
    // remove stray backticks (not code blocks)
    .replace(/`{1,3}/g, "")
    .trim();
}
export async function sendOtpEmail(to: string, code: string) {

  // Clean email template without logo

  const msg: any = {
    to: [{ email: to }],
    from: { email: process.env.SENDGRID_FROM_EMAIL! }, // must be verified sender
    subject: '🔐 ZeroToOneOS Verification Code',
    text: `Hi there,

We received a request to verify your email address.

Your One-Time Password (OTP) is: ${code}

Please enter this code in the app to continue. This code will expire in 10 minutes.

If you did not request this, you can safely ignore this email.

Thank you,
The ZeroToOneOS Team
`,
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification - ZeroToOneOS</title>
      </head>
      <body style="margin: 0; padding: 20px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="max-width: 500px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); overflow: hidden;">
          
          <!-- Header -->
          <div style="background: #3b82f6; padding: 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 1.5rem; font-weight: 600;">ZeroToOneOS</h1>
          </div>
          
          <!-- Content -->
          <div style="padding: 32px 24px;">
            <h2 style="color: #1f2937; margin: 0 0 16px 0; font-size: 1.25rem; text-align: center;">🔐 Verify Your Email</h2>
            <p style="color: #6b7280; margin-bottom: 24px; line-height: 1.5; text-align: center;">
              We received a request to verify your email address.<br>
              Please use the following One-Time Password (OTP) to continue:
            </p>
            
            <!-- OTP Code Display -->
            <div style="background: #f3f4f6; border: 1px solid #d1d5db; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 24px;">
              <div style="font-size: 2rem; letter-spacing: 4px; font-weight: bold; color: #1f2937; font-family: 'Courier New', monospace;">
                ${code}
              </div>
            </div>
            
            <!-- Footer -->
            <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 0.9rem; margin: 0;">
                Thank you,<br>
                <strong style="color: #1f2937;">The ZeroToOneOS Team</strong>
              </p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `,
  }

  try {
    console.log("Sending email to:", to)
    const response = await sgMail.send(msg)
    console.log("Email sent successfully:", response[0].statusCode)
    return response
  } catch (error: any) {
    console.error("SendGrid error:", error.response?.body || error.message)
    throw error
  }
}

export async function sendEmailToChangePassword(to: string, resetPasswordLink: string) {

  // Clean email template without logo

  const msg: any = {
    to: [{ email: to }],
    from: { email: process.env.SENDGRID_FROM_EMAIL! }, // must be verified sender
    subject: '🔐 ZeroToOneOS Password Reset',
    text: `Hi there,

We received a request to reset your password.

Click the link below to reset your password:
${resetPasswordLink}

This link will expire in 10 minutes.

If you did not request this, you can safely ignore this email.

Thank you,
The ZeroToOneOS Team
`,
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset - ZeroToOneOS</title>
      </head>
      <body style="margin: 0; padding: 20px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="max-width: 500px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); overflow: hidden;">
          
          <!-- Header -->
          <div style="background: #3b82f6; padding: 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 1.5rem; font-weight: 600;">ZeroToOneOS</h1>
          </div>
          
          <!-- Content -->
          <div style="padding: 32px 24px;">
            <h2 style="color: #1f2937; margin: 0 0 16px 0; font-size: 1.25rem; text-align: center;">🔐 Reset Your Password</h2>
            <p style="color: #6b7280; margin-bottom: 24px; line-height: 1.5; text-align: center;">
              We received a request to reset your password.<br>
              Click the button below to reset your password:
            </p>
            
            <!-- Reset Password Button -->
            <div style="text-align: center; margin-bottom: 24px;">
              <a href="${resetPasswordLink}" style="display: inline-block; background: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; font-size: 1rem; transition: background-color 0.2s;">
                Reset Your Password
              </a>
            </div>
            
            <p style="color: #6b7280; font-size: 0.9rem; text-align: center; margin-bottom: 24px;">
              This link will expire in 10 minutes.
            </p>
            
            <!-- Footer -->
            <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 0.9rem; margin: 0;">
                Thank you,<br>
                <strong style="color: #1f2937;">The ZeroToOneOS Team</strong>
              </p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `,
  }

  try {
    console.log("Sending email to:", to)
    const response = await sgMail.send(msg)
    console.log("Email sent successfully:", response[0].statusCode)
    return response
  } catch (error: any) {
    console.error("SendGrid error:", error.response?.body || error.message)
    throw error
  }
}

export const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.REDIRECT_RUL || "http://localhost:5173/auth/google/callback"
);

export const oauth2ClientForAdmin = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.REDIRECT_RUL_ADMIN || "http://localhost:3005/auth/google/callback"
);

export const scopes = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'openid'
];

export async function getGoogleUserInfo(idToken: string) {
  console.log("id_tokne", idToken)
  const oauth2ClientForUser = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  const ticket = await oauth2ClientForUser.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  return payload;
}

export async function refreshAccessToken(refresh_token: string) {

  oauth2Client.setCredentials({ refresh_token: refresh_token });

  const { credentials } = await oauth2Client.refreshAccessToken();

  return credentials;
}

// export async function createZeroToOneOSToken(email: string, userId: string, expiryDate: number) {
//   const payload = {
//     iss: "ZeroToOneOS_google_verify",
//     email,
//     userId,
//     expiryDate,
//   };

//   return jwt.sign(payload, process.env.JWT_SECRET!, {
//     expiresIn: Math.floor((expiryDate - Date.now()) / 1000),
//   });
// }


export function createZeroToOneOSToken(email: string, userId: string, expiryDate: number): string {
  const payload = JSON.stringify({
    iss: "ZeroToOneOS_email_verify",
    email,
    userId,
    expiryDate,
  });

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-cbc", DERIVED_KEY, iv);

  const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);

  // token = iv + encrypted, both base64
  return iv.toString("base64") + ":" + encrypted.toString("base64");
}

export function decryptToken(token: string): {
  iss: string;
  email: string;
  userId: string;
  expiryDate: number;
} {
  const [ivBase64, encryptedBase64] = token.split(":");
  if (!ivBase64 || !encryptedBase64) {
    throw new Error("Invalid token format");
  }

  const iv = Buffer.from(ivBase64, "base64");
  if (iv.length !== IV_LENGTH) {
    throw new Error("Invalid IV length (must be 16 bytes)");
  }

  const encrypted = Buffer.from(encryptedBase64, "base64");
  const decipher = crypto.createDecipheriv("aes-256-cbc", DERIVED_KEY, iv);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);

  return JSON.parse(decrypted.toString("utf8"));
}

export function generateTokenToChangePassword(): string {
  return crypto.randomBytes(32).toString("hex"); // 64 hex chars
}
export function hashTokenToChangePassword(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, saltRounds);
}

export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}



interface MessageElement {
  type: string;
  role: string;
  content: string;
  models: {
    prosody: {
      scores: { [key: string]: number };
    };
  };
  time?: {
    begin: number;
    end: number;
  };
}

interface IncomingMessage {
  messages: MessageElement[];
  custom_session_id: string;
}

interface ChatCompletionChunk {
  id: string;
  object: "chat.completion.chunk";
  created: number;
  model: string;
  system_fingerprint?: string;
  choices: [{
    index: number;
    delta: {
      content?: string;
      role?: string;
    };
    finish_reason: "stop" | null;
  }];
}

export const frontendConnections = new Map<string, WebSocket>();

export async function* generateGeminiResponse(messages: MessageElement[], customSessionId?: string, currentChatId?: string) {
  console.log('=== CLM Request Received ===');
  console.log('Custom Session ID:', customSessionId, currentChatId);

  try {
    // Extract only user messages for processing (ignore assistant messages from Hume);
    // const contents = messages.map(msg => {
    const contents = messages.map(msg => {
      let content = msg.content;
      if (msg.models?.prosody?.scores) {
        const topEmotions = Object.entries(msg.models.prosody.scores)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .filter(([, score]) => score > 0.3);
        if (topEmotions.length > 0) {
          const emotionText = topEmotions
            .map(([emotion, score]) => `${emotion}(${Number(score).toFixed(2)})`)
            .join(', ');
          content += ` [Emotional context: ${emotionText}]`;
        }
      }
      return { role: msg.role, content };
    });

    const chat = await Chat.findOne({ id: currentChatId || "" });
    const workSpaceId = chat?.workSpaceId;
    const agentId = chat?.agentId;
    console.log("Ids", workSpaceId, agentId)

    if (!chat) return;

    chat.chatHistory = chat.chatHistory || [];
    chat.chatHistory.push(chat.chatHistory.create({
      role: 'user',
      content: contents[contents.length - 1].content
    }));

    let chatContents = chat.chatHistory;
    console.log("chatContents", chatContents)

    if (messages[messages.length - 1].role == 'user') {
      const userMessage = messages[messages.length - 1].content
      const result = userMessage.replace(/\{.*?\}/, '').trim();
      let chatWithUserMessage: any = await Chat.findOneAndUpdate(
        { id: currentChatId || "" },
        { $push: { chatHistory: { role: 'user', content: result } } },
        { new: true }
      );
    }

    const workSpace: any = await workSpaceService.getWorkSpaceById(workSpaceId || "");
    const agent: any = await discussionAgentService.getDiscussionAgentById(agentId || "");
    const docContents = await workSpaceService.getDocContentsByIds(chat?.docIds || [""], workSpaceId || "")

    const baseInstruction = ruleService.buildBaseInstructionForDiscussionAgent(agent, workSpace, docContents);
    console.log("baseInstruction", baseInstruction)

    console.log("Processing contents:", chatContents);

    const result: any = await chatService.processUserMessageForAudioChat(chatContents, chat, baseInstruction);
    console.log("Generated result:", result);

    const chatId = `chatcmpl-${Date.now()}`;
    const fullText = result.text || "I understand your message and I'm here to help.";

    console.log("Sending CLM response:", fullText);

    // Send CLM response directly to frontend
    // if (customSessionId) {
    //   console.log("send to frontend", fullText)
    //   sendToFrontend(customSessionId, {
    //     type: 'assistant_message',
    //     content: fullText,
    //     timestamp: Date.now(),
    //     source: 'gemini'
    //   });
    // }

    // Send minimal response to Hume (just for TTS conversion)
    const encodedSessionId = `${customSessionId}|${currentChatId}`;
    const initialChunk: ChatCompletionChunk = {
      id: chatId,
      object: "chat.completion.chunk",
      created: Math.floor(Date.now() / 1000),
      model: "gemini-pro",
      system_fingerprint: encodedSessionId,
      choices: [{
        index: 0,
        delta: {
          role: "assistant"
        },
        finish_reason: null
      }]
    };

    yield `data: ${JSON.stringify(initialChunk)}\n\n`;

    // Send the response for TTS conversion only
    const contentChunk: ChatCompletionChunk = {
      id: chatId,
      object: "chat.completion.chunk",
      created: Math.floor(Date.now() / 1000),
      model: "gemini-pro",
      system_fingerprint: encodedSessionId,
      choices: [{
        index: 0,
        delta: {
          content: fullText
        },
        finish_reason: null
      }]
    };

    yield `data: ${JSON.stringify(contentChunk)}\n\n`;

    const finalChunk: ChatCompletionChunk = {
      id: chatId,
      object: "chat.completion.chunk",
      created: Math.floor(Date.now() / 1000),
      model: "gemini-pro",
      system_fingerprint: encodedSessionId,
      choices: [{
        index: 0,
        delta: {},
        finish_reason: "stop"
      }]
    };

    yield `data: ${JSON.stringify(finalChunk)}\n\n`;

  } catch (error) {
    console.error('Error generating Gemini response:', error);

    const fallbackText = "I understand your message and I'm here to help.";

    // Send fallback to frontend
    // if (customSessionId) {
    //   sendToFrontend(customSessionId, {
    //     type: 'assistant_message',
    //     content: fallbackText,
    //     timestamp: Date.now(),
    //     source: 'fallback'
    //   });
    // }

    const fallbackChunk: ChatCompletionChunk = {
      id: `chatcmpl-${Date.now()}`,
      object: "chat.completion.chunk",
      created: Math.floor(Date.now() / 1000),
      model: "gemini-pro",
      system_fingerprint: customSessionId,
      choices: [{
        index: 0,
        delta: {
          role: "assistant",
          content: fallbackText
        },
        finish_reason: "stop"
      }]
    };

    yield `data: ${JSON.stringify(fallbackChunk)}\n\n`;
  }

  yield `data: [DONE]\n\n`;
}

// Function to send data directly to frontend, bypassing Hume's text processing
// function sendToFrontend(sessionId: string, data: any) {
//   console.log("to frontend", sessionId, data)
//   const connection = frontendConnections.get(sessionId);
//   console.log("to frotned connection", connection)
//   if (connection && connection.readyState === WebSocket.OPEN) {
//     console.log("sss")
//     connection.send(JSON.stringify(data));
//     console.log('📤 Sent directly to frontend:', data);
//   }
// }

// export const webSocket = (server: any) => {
//     const wss = new WebSocket.Server({ server, path: '/socket.io/' });

//     wss.on('connection', (ws: WebSocket, req: any) => {
//         const url = new URL(req.url!, `http://${req.headers.host}`);

//         console.log(req.headers.host);        // '/ws'
//         console.log(url);          // '?session_id=1234'
//         console.log(url.searchParams.get('session_id'));  // '1234'

//         const sessionId = url.searchParams.get('session_id') || uuidv4();

//         console.log(`🔗 Frontend connected with session: ${sessionId}`);
//         frontendConnections.set(sessionId, ws);

//         ws.on('message', (message: any) => {
//             try {
//                 const data = JSON.parse(message.toString());
//                 console.log('📨 Received from frontend:', data);

//                 if (data.type === 'session_init') {
//                     ws.send(JSON.stringify({
//                         type: 'session_ready',
//                         sessionId: sessionId
//                     }));
//                 }
//             } catch (error) {
//                 console.error('Error parsing frontend message:', error);
//             }
//         });

//         ws.on('close', () => {
//             console.log(`🔌 Frontend disconnected: ${sessionId}`);
//             frontendConnections.delete(sessionId);
//         });

//         ws.on('error', (error: any) => {
//             console.error('WebSocket error:', error);
//             frontendConnections.delete(sessionId);
//         });
//     });
// }

