import { User } from '../models';
import { v4 as uuidv4 } from 'uuid';
import { createZeroToOneOSToken, getGoogleUserInfo, oauth2ClientForAdmin, scopes } from '../utils';

export class AdminService {
    async getAdminUsers() {
        return await User.find({ isAdmin: true });
    }

    async getAdminUserByAddress(userId: string) {
        return await User.findOne({ userId, isAdmin: true });
    }

    async addAdminUser(email: string) {
        const user = await User.findOne({ email });
        if (user) {
            return await User.findOneAndUpdate({ email }, { isAdmin: true }, { new: true });
        }
        const name = `Player_${email.slice(0, 6)}`;

        const newAdmin = new User({
            email,
            name,
            isAdmin: true,
        });
        return await newAdmin.save();
    }

    async removeAdminUser(email: string) {
        console.log("removeAdminUser", email);
        const user = await User.findOne({ email });
        if (user) {
            return await User.findOneAndUpdate({ email }, { isAdmin: false }, { new: true });
        }
        return null;
    }

    async isAdmin(email: string) {
        const user: any = await User.findOne({ email });
        return user?.isAdmin;
    }

    async isTester(userId: String) {
        const user: any = await User.findOne({ userId });
        return user?.isTester;
    }

    async switchTester(userId: String, status: Boolean) {
        return await User.findOneAndUpdate({ userId }, { isTester: status }, { new: true });
    }

    async googleAuthForAdmin(): Promise<string> {
        const url = oauth2ClientForAdmin.generateAuthUrl({
          access_type: 'offline',
          prompt: "consent",  
          scope: scopes
        });
        return url;
      }

      async googleLoginForAdmin(code: string) {
        try {
          const { tokens } = await oauth2ClientForAdmin.getToken(code);
    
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
}