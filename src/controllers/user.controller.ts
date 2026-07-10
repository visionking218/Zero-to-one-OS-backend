import { Request, Response } from 'express';
import { userService, errorService } from '../services';
import { jwtDecode } from 'jwt-decode';

interface GoogleTokenData {
  email: string;
  name: string;
  picture: string;
  sub: string;
}

export class UserController {
  // async checkDB(req: Request, res: Response) {
  //   try {
  //     const updatedUser = await userService.checkDB();
  //     res.json(updatedUser);
  //   } catch (error: any) {
  //     console.log("checkDB", error.message);
  //   }
  // }
  async googleAuth(req: Request, res: Response) {
    try {
      console.log("googleAuth");
      const url = await userService.googleAuth();
      res.json(url);
    } catch (error) {
      res.status(500).json({ message: 'Error getting google auth url', error });
    }
  }

  async googleLogin(req: Request, res: Response) {
    try {
      const code = req.body;
      console.log("code", code);
      const user = await userService.googleLogin(code);
      console.log("user", user)
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: 'Error logging in with google', error });
    }
  }

  async getAllUsers(req: Request, res: Response) {
    try {
      const users = await userService.getAllUsers();
      res.json(users);
    } catch (error: any) {
      if (req.userId) {
        await errorService.createError("user", error.message, req.userId || "unknown");
      }
      res.status(500).json({ message: 'Error fetching users', error });
    }
  }

  async updateUsername(req: Request, res: Response) {
    try {
      const user = await userService.updateUsername(req.params.userId, req.body.playerName);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: 'Error updating user', error });
    }
  }

  async deleteUser(req: Request, res: Response) {
    try {
      const user = await userService.deleteUser(req.params.userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      res.json({ message: 'User deleted successfully' });
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: 'Error deleting user', error });
    }
  }

  async changeAvatar(req: any, res: any) {
    try {
      const { userId } = req.params;
      const avatar = req.file;
      console.log("avatar", avatar);
      const user = await userService.changeAvatar(userId, avatar);

      res.status(200).json({
        success: true,
        message: "changeAvatar successfully!",
        data: user
      })
    } catch (error: any) {
      console.log("changeAvatar error", error.message);
      res.status(500).json({
        success: false,
        message: error.message
      })
    }
  }

  async changeUsername(req: Request, res: Response) {
    try {
      const user = await userService.changeUsername(req.params.userId, req.body.playerName);
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: 'Error changing username', error });
    }
  }

  async changeBio(req: Request, res: Response) {
    try {
      console.log("changeBio", req.body);
      const userId = req.params.userId;
      if (!userId) {
        return res.status(401).json({ message: 'User userId not found' });
      }

      const { bio } = req.body;
      if (!bio) {
        return res.status(401).json({ message: 'Bio not found' });
      }

      const user = await userService.changeBio(userId, bio);
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: 'Error changing bio', error });
    }
  }

  async getUserInfo(req: any, res: any) {
    try {
      const { authData } = req.body;
      if (!authData || !authData.email) {
        return res.status(500).json({ message: 'Invalid Google token' });
      }

      const user = await userService.getUserByEmail(authData.email);
      if (!user) {
        return res.status(500).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: error.message, error });
    }
  }

  async emailSignup(req: Request, res: Response) {
    try {
      const { email, password, name } = req.body;
      const user = await userService.emailSignup(email, password, name);
      res.json(user);
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: error.message, error });
    }
  }

  async emailVerify(req: Request, res: Response) {
    try {
      const { email, otp } = req.body;
      const user = await userService.emailVerify(email, otp);
      res.json(user);
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: error.message, error });
    }
  }

  async resendVerificationCode(req: Request, res: Response) {
    try {
      const { email } = req.body;
      const user = await userService.resendVerificationCode(email);
      res.json(user);
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: error.message, error });
    }
  }

  async emailLogin(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      const user = await userService.emailLogin(email, password);
      res.json(user);
    } catch (error: any) {
      console.log("Email Error")
      res.status(500).json({ message: error.message, error });
    }
  }

  async forgotPassword(req: Request, res: Response) {
    try {
      const {email} = req.body;
      const result = await userService.forgotPassword(email);
      res.json(result);
    } catch (error: any) {
      console.log("forgot password Error");
      res.status(500).json({message: error.message, error})
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const { password, token} = req.body;
      if(!password || !token) {
        return res.status(401).json({ message: 'UserId, password or token not found' });
      }
      const result = await userService.resetPassword( password, token);
      res.json(result);
    } catch (error: any) {
      console.log("reset password Error");
      res.status(500).json({message: error.message, error})
    }
  }
}
