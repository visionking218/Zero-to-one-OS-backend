import cron from "node-cron"
import path from "path";
import fs from "fs";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from 'uuid';
import { Chat, Item, Reward, User, WorkSpace } from '../models';
import { ItemService } from './item.service';
import { uploadImage } from "./imgUploader";
import { createZeroToOneOSToken, getGoogleUserInfo, oauth2Client, refreshAccessToken, sendOtpEmail, scopes, hashTokenToChangePassword, generateTokenToChangePassword, sendEmailToChangePassword, hashPassword, comparePassword } from "../utils";

export class UserService {
  private itemService: ItemService;
  private readonly saltRounds = 12;

  constructor() {
    this.itemService = new ItemService();

  }

  async googleAuth(): Promise<string> {
    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: "consent",  
      scope: scopes
    });
    console.log("***************url*****************", url);
    return url;
  }

  async connectWallet(userAddress: string, input_googleInfo: any): Promise<any> {
    console.log("userAddress", userAddress);
    const googleInfo: any = JSON.parse(input_googleInfo);
    console.log("googleInfo", googleInfo);

    const existingUser = await User.findOne({ userAddress });
    if (existingUser) {
      return existingUser;
    }

    // If googleInfo contains an email, try to find a user by email
    if (googleInfo && googleInfo.email) {
      const existingUserWithEmail = await User.findOne({ email: googleInfo.email });
      console.log("existingUserWithEmail", existingUserWithEmail);
      if (!!existingUserWithEmail) {
        // Check for userAddress conflict
        const conflictUser = await User.findOne({ userAddress });
        if (conflictUser && conflictUser.email != googleInfo.email) {
          console.log("conflictUser", conflictUser);
          return conflictUser;
          // throw new Error("This wallet address is already linked to another user.");
        }
        // Safe to update
        const updatedUser = await User.findOneAndUpdate(
          { email: googleInfo.email },
          { userAddress },
          { new: true }
        );
        return updatedUser;
      }
    }

    // Create a new user with the wallet address
    const uuid = uuidv4();
    const name = `Player_${userAddress.slice(0, 6)}`;
    const update: any = {
      userId: uuid,
      name: name,
      accountType: "free",
    }
    const user = await User.findOneAndUpdate(
      { userAddress },
      {
        $setOnInsert: { userAddress },
        $set: update,
      },
      {
        new: true,
        upsert: true,
      }
    );
    await this.itemService.createItem(uuid);
    return user;
  }

  async googleLogin(code: string) {
    try {
      const { tokens } = await oauth2Client.getToken(code);

      if (!tokens.id_token) {
        throw new Error("Missing Google id_token");
      }

      const userInfo: any = await getGoogleUserInfo(tokens.id_token);
      console.log("userInfo :", userInfo);

      let user: any = await User.findOne({ email: userInfo.email });

      if (user && user.accountType === "free") {
        const expiryDate = user.googleExpiryDate ? new Date(user.googleExpiryDate).getTime() : 0;
        const now = Date.now();

        if (expiryDate > now) {
          const token = await createZeroToOneOSToken(userInfo.email, user.userId, expiryDate);
          const updatedUser: any = await User.findOneAndUpdate(
            { email: userInfo.email },
            { ownToken: token, emailVerified: userInfo.email_verified },  
            { new: true }
          );
          return { user: updatedUser, token };
        } else {
          const expiryDate = tokens.expiry_date ? (isNaN(new Date(tokens.expiry_date as number).getTime()) ? null
            : new Date(tokens.expiry_date as number))
            : null;
          const token = await createZeroToOneOSToken(userInfo.email, user.userId, expiryDate ? expiryDate.getTime() : 0);
          const newUser: any = await User.findOneAndUpdate(
            { email: userInfo.email },
            {
              googleExpiryDate: expiryDate,
              access_token: tokens.access_token,
              refresh_token: tokens.refresh_token ? tokens.refresh_token : user.refresh_token,
              id_token: tokens.id_token,
              emailVerified: userInfo.email_verified,
              ownToken: token,
            },
            { new: true }
          );
          console.log("token", token)
          return { user: newUser, token };
        }
      }

      // No user found, create new Google user
      const newUser = await this.createGoogleUser(userInfo, tokens);
      const expiryDateObj = tokens.expiry_date ? (isNaN(new Date(tokens.expiry_date as number).getTime()) ? null : new Date(tokens.expiry_date as number)) : null;
      const expiryMs = expiryDateObj ? expiryDateObj.getTime() : 0;
      const token = await createZeroToOneOSToken(newUser.email, newUser.userId, expiryMs);
      return { user: newUser, token };
    } catch (error) {
      console.error("Error getting tokens:", error);
      throw new Error("Authentication failed");
    }
  }

  async createGoogleUser(googleData: any, tokens: any): Promise<any> {

    // If walletInfo.address exists, try to find a user by userAddress
    if (googleData.email) {
      const existingUserWithEmail = await User.findOne({ email: googleData.email });
      if (existingUserWithEmail) {
        return existingUserWithEmail;
      }
    }

    const uuid = uuidv4();
    const expiryDate = tokens.expiry_date ? (isNaN(new Date(tokens.expiry_date as number).getTime()) ? null : new Date(tokens.expiry_date as number)) : null;
    const token = await createZeroToOneOSToken(googleData.email, uuid, expiryDate ? expiryDate.getTime() : 0);
    const update: any = {
      $setOnInsert: {
        userId: uuid,
        email: googleData.email,
        name: googleData.name,
        avatar: googleData.picture,
        accountType: "free",
        googleExpiryDate: expiryDate,
        refresh_token: tokens.refresh_token ? tokens.refresh_token : "",
        access_token: tokens.access_token,
        emailVerified: googleData.email_verified,
        id_token: tokens.id_token,
        ownToken: token,
      }
    };
    const user: any = await User.findOneAndUpdate(
      { email: googleData.email },
      update,
      { new: true, upsert: true }
    )
    return user;
  }

  async refreshUserInfo(tokens: any, user: any): Promise<any> {
    const expiryDate = tokens.expiry_date ? (isNaN(new Date(tokens.expiry_date as number).getTime()) ? null : new Date(tokens.expiry_date as number)) : null;

    const token = await createZeroToOneOSToken(user.email, user.userId, expiryDate ? expiryDate.getTime() : 0);
    const updatedUser: any = await User.findOneAndUpdate(
      { userId: user.userId },
      { access_token: tokens.access_token, id_token: tokens.id_token, googleExpiryDate: expiryDate, ownToken: token },
      { new: true }
    );

    return { user: updatedUser, token };
  }

  async createTempUser(): Promise<any> {
    const uniqueId = uuidv4();
    const tempUser = new User({
      userId: uniqueId,
      name: `Player_${uniqueId.slice(0, 6)}`,
      maxAccessMissionCount: 10,
      createdAt: new Date()
    });
    console.log("createTempUser", tempUser);
    return await tempUser.save();
  }

  async getTempUser(userId: string): Promise<any> {
    console.log("getTempUser", userId);
    const user = await User.findOne({ userId });
    return user;
  }

  async getAllUsers(): Promise<any> {
    return await User.find();
  }

  async getUserByUserId(userId: string): Promise<any | null> {
    return await User.findOne({ userId });
  }

  async updateUsername(userId: string, name: string): Promise<any | null> {
    return await User.findOneAndUpdate({ userId }, { name }, { new: true });
  }

  async deleteUser(userId: string): Promise<any | null> {
    await Chat.deleteMany({ userId: userId });
    await WorkSpace.deleteMany({ userId: userId });
    return await User.findOneAndDelete({ userId });
  }

  async subscribeUser(userId: string) {
    console.log("subscribeUser", userId);
    await User.findOneAndUpdate({ userId }, {
      accountType: "premium",
      lastSubscribedDate: new Date().getTime() + 30 * 24 * 60 * 60 * 1000,
      maxAccessMissionCount: 30
    });
  }

  async unsubscribeUser(userId: string) {
    console.log("unsubscribeUser", userId);
    await User.findOneAndUpdate({ userId }, {
      accountType: "free",
      lastSubscribedDate: new Date().getTime(),
      maxAccessMissionCount: 10
    });
  }

  async isAccountType(userId: string): Promise<any | null> {
    const user: any = await User.findOne({ userId });
    if (user.accountType == "premium") {
      return true;
    }
    return false;
  }

  async isAccountTypeByUserAddress(userAddress: string) {
    const user: any = await User.findOne({ userAddress });
    if (user.accountType == "premium") {
      return user;
    }
    return false
  }

  async changeAccountType(userId: string, accountType: 'free' | 'premium'): Promise<any | null> {
    return await User.findOneAndUpdate({ userId }, { accountType, maxAccessMissionCount: 10 }, { new: true });
  }

  async changeAccountTypeByAddress(userAddress: string, accountType: 'free' | 'premium'): Promise<any | null> {
    return await User.findByIdAndUpdate({ userAddress }, { accountType, maxAccessMissionCount: 10 }, { new: true });
  }

  async isAttempted(userId: string) {
    console.log("isAttempted", userId);
    const user = await User.findOne({ userId: userId });

    if (!user) throw new Error("User not found");

    if (user.accessMissionCount === user.maxAccessMissionCount) return false;
    return true;
  }

  async incrementAccessMissionCount(userId: string) {
    return await User.findOneAndUpdate({ userId: userId }, { $inc: { accessMissionCount: 1 } }, { new: true })
  }

  async checkAllUsers() {
    cron.schedule('0 0 * * *', async () => {
      const users = await User.find();
      for (const user of users) {
        user.accessMissionCount = 0;
        await user.save();

        if (user.accountType == 'premium') {
          if (user.lastSubscribedDate && Number(user.lastSubscribedDate) < new Date().getTime()) {
            await this.changeAccountType(user.userId, 'free');
          }
        }
      }
    });
  }

  async changeAvatar(userId: string, avatar: any) {
    console.log("changeAvatar", userId, avatar)
    const existingUser = await User.findOne({ userId });
    if (!existingUser) {
      throw new Error("User not found");
    }

    const uploadResult = await uploadImage(avatar.path, avatar.filename);
    await User.findOneAndUpdate({ userId }, { avatar: uploadResult });

    const filePath = path.resolve(__dirname, "../../assets", avatar.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return false;
  }

  async changeUsername(userId: string, username: string) {
    return await User.findOneAndUpdate({ userId }, { name: username }, { new: true });
  }

  async changeBio(userId: string, bio: string) {
    return await User.findOneAndUpdate({ userId }, { bio }, { new: true });
  }

  async getUserIdByAddress(userAddress: string) {
    const user = await User.findOne({ userAddress });
    if (user) {
      return user.userId;
    }
    return null;
  }

  async calculateUserTokenCount(userId: string, tokenCount: number) {
    console.log("userId", userId)
    const user = await User.findOne({ userId });
    if (!user) throw new Error("User not found");
    const currentTokenCount = (user as any).tokenCount ?? 0;
    const currentBigInt = typeof currentTokenCount === 'bigint' ? currentTokenCount : BigInt(currentTokenCount);
    const deltaBigInt = BigInt(tokenCount);
    (user as any).tokenCount = currentBigInt + deltaBigInt;
    await user.save();
  }

  async getUserIdByEmail(email: string) {
    const user = await User.findOne({ email });
    if (!!user) {
      return user.userId;
    }
    return null;
  }

  async getUserByEmail(email: string) {
    const user = await User.findOne({ email });
    if (!!user) {
      return user;
    }
    return null;
  }

  // async checkDB() {
  //   try {
  //     // 1. Find all users
  //     const users = await User.find({}).lean(); // .lean() for plain objects
  //     console.log("users", users);

  //     // 2. Map and transform users
  //     const updatedUsers = users.map(async (user: any) => {
  //       // await Item.findOneAndUpdate(
  //       //   { userAddress: user.userAddress },
  //       //   { $set: { userId: user.userId } },
  //       //   { upsert: true }
  //       // );
  //       // await Chat.updateMany(
  //       //   { userAddress: user.userAddress },
  //       //   { $set: { userId: user.userId } }
  //       // );
  //       await Reward.updateMany(
  //         { userAddress: user.userAddress },
  //         { $set: { userId: user.userId } }
  //       )
  //       await SharedChat.updateMany(
  //         { userAddress: user.userAddress },
  //         { $set: { userId: user.userId } }
  //       )
  //     });

  //     console.log('Users updated successfully!');
  //     return updatedUsers;
  //   } catch (error) {
  //     console.error('Error updating users:', error);
  //   }
  // }

  async emailSignup(email: string, password: string, name: string) {
    try {

      const existingUser: any = await User.findOne({ email });
      if (existingUser && existingUser.emailVerified) throw new Error("User already sign up!");
      if (existingUser && !existingUser.emailVerified) {
        await User.findOneAndDelete({ userId: existingUser.userId });
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString()
      const send_result = await sendOtpEmail(email, otp);

      if (send_result[0].statusCode == 202) {
        const hashedPassword = await hashPassword(password);
        const data = {
          userId: uuidv4(),
          email,
          emailOTP: otp,
          password: hashedPassword,
          name,
          googleExpiryDate: new Date(Date.now() + 10 * 60 * 1000)
        }
        const user = new User(data);
        await user.save();
        return { success: true };
      }
      else throw new Error("Failed to send email")
    } catch (err: any) {
      console.error("Send-code error:", err.message);
      // return { error: err.message };
      throw new Error(err.message);
    }
  }

  async emailVerify(email: string, otp: string) {
    try {
      const existingUser: any = await User.findOne({ email });
      if (!existingUser) {
        throw new Error("User not found!");
      }
      if (existingUser.emailOTP != otp) {
        throw new Error("Invalid OTP!");
      }
      if (existingUser.googleExpiryDate < new Date()) {
        throw new Error("Your code exceeded the delay time");
      }
      existingUser.emailVerified = true;
      existingUser.emailOTP = undefined;
      await existingUser.save();
      console.log("existingUser", existingUser)
      return existingUser;
    } catch (error: any) {
      console.error("Email verify error:", error.message);
      throw new Error(error.message);
    }
  }

  async resendVerificationCode(email: string) {
    try {
      const existingUser: any = await User.findOne({ email });
      if (!existingUser) {
        throw new Error("User not found!");
      }
      if (existingUser.emailVerified) {
        throw new Error("Email is already verified!");
      }

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const send_result = await sendOtpEmail(email, otp);

      if (send_result[0].statusCode === 202) {
        existingUser.emailOTP = otp;
        await existingUser.save();
        return { success: true };
      } else {
        throw new Error("Failed to send verification email");
      }
    } catch (err: any) {
      console.error("Resend verification code error:", err.message);
      //  return { error: err.message };
      throw new Error(err.message);
    }
  }

  async emailLogin(email: string, password: string) {
    try {
      const existingUser: any = await User.findOne({ email });
      if (!existingUser) {
        throw new Error("User not found!");
      }
      if (!existingUser.emailVerified) {
        throw new Error("Email is not verified!");
      }
      const isPasswordValid = await comparePassword(password, existingUser.password);
      if (!isPasswordValid) {
        throw new Error("Invalid password!");
      }
      // Optionally, you can omit password and sensitive fields from the returned user
      return existingUser;
    } catch (err: any) {
      console.error("Email login error:", err.message);
      throw new Error(err.message);
    }
  }

  async forgotPassword(email: string) {
    try {
      const existingUser: any = await User.findOne({ email });
      if (!existingUser) {
        throw new Error("User not found!");
      }
      const token = generateTokenToChangePassword();
      const tokenHash = hashTokenToChangePassword(token);
      existingUser.tokenHashToChangePassword = { tokenHash, expiryDate: new Date(Date.now() + 10 * 60 * 1000), used: false };
      await existingUser.save();
      const resetPasswordLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
      await sendEmailToChangePassword(email, resetPasswordLink);
      return { success: true };
      
    } catch (error: any) {
      console.error("Forgot password error:", error.message);
      throw new Error(error.message);
    }
  }

  async resetPassword(password: string, token: string) {
    try {
      const tokenHash = hashTokenToChangePassword(token);
      const existingUser: any = await User.findOne({
        "tokenHashToChangePassword.tokenHash": tokenHash,
        "tokenHashToChangePassword.used": { $ne: true }
      });

      if (!existingUser) {
        throw new Error("Invalid or expired token!");
      }

      if (existingUser.tokenHashToChangePassword.expiryDate < new Date()) {
        throw new Error("Your code exceeded the delay time");
      }

      if (existingUser.tokenHashToChangePassword.used) {
        throw new Error("Token already used!");
      }

      const hashedPassword = await hashPassword(password);
      existingUser.password = hashedPassword;
      existingUser.tokenHashToChangePassword.used = true;
      await existingUser.save();
      return { success: true };
    } catch (error: any) {
      console.error("Change password error:", error.message);
      throw new Error(error.message);
    }
  }
}

// cron.schedule("*/0.5 * * * *", async () => {
//   console.log("[Cron Job] Checking tokens...");

//   const users: any = await User.find();
//   for (const user of users) {
//     try {
//       if (user.access_token==undefined) continue;
//       if (Date.now() >= new Date(user.googleExpiryDate as Date).getTime()) {
//         const tokensFromRefreshToken: any = await refreshAccessToken(user.refresh_token as string);
//         if (tokensFromRefreshToken) {
//           // Could not refresh, update with new tokens from login
//           const expiryDate = tokensFromRefreshToken.expiry_date ? (isNaN(new Date(tokensFromRefreshToken.expiry_date as number).getTime()) ? null
//             : new Date(tokensFromRefreshToken.expiry_date as number))
//             : null;
//           const updatedUser: any = await User.findOneAndUpdate(
//             { userId: user.userId },
//             {
//               googleExpiryDate: new Date(expiryDate as Date),
//               access_token: tokensFromRefreshToken.access_token as string,
//               refresh_token: tokensFromRefreshToken.refresh_token as string
//             },
//             { new: true }
//           );
//           console.log("updateUser", updatedUser.googleExpiryDate)
//         }
//       }
//       else {
//         console.log("you don't have to get new access_token")
//       }
//     } catch (err: any) {
//       console.error(` Failed to refresh token for ${user.email as string}`, err);
//       await User.findOneAndUpdate({ userId: user.userId }, { lastError: err.message }, { new: true });
//     }
//   }
// });