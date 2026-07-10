import { Request, Response } from 'express';
import { imageCreater } from '../services';
import { uploadImage } from '../services/imgUploader';

export class ImageController {

    async createImage(req: Request, res: Response) {
        try {
            const { prompt } = req.body;
            console.log("prompt", prompt)

            const imageUrl = await imageCreater.generateUrlFromImg(prompt);
            console.log("imageUrl", imageUrl)
            res.json(imageUrl);
        } catch (error) {
            res.status(500).json({ message: 'Error creating error', error });
        }
    }
    async changeImage(req: any, res: any) {
        try {
          const avatar = req.file;
          const uploadURL = await uploadImage(avatar.path, avatar.filename);
          console.log("dd")
          
          console.log("uploadURL", uploadURL);
          res.status(200).json(uploadURL)
        } catch (error: any) {
          console.log("changeAvatar error", error.message);
          res.status(500).json({
            success: false,
            message: error.message
          })
        }
      }

}