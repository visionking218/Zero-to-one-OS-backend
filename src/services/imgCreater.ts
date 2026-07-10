import axios from "axios";
import { uploadImage } from "./imgUploader";
import path from "path";
import fs from "fs";
import FileType from "file-type";

class IMGCREATER {

  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = process.env.HUGGING_FACE_API_KEY || "";
    this.model = "black-forest-labs/FLUX.1-schnell";
  }

  async convertText(text: string) {
    const prompt = text.replace("\n", "");
    return prompt;
  }

  async generateUrlFromImg(prompt: string, size?: string, target_size?: { width: number, height: number }, isBackground?: boolean) {
    console.time();
    const imageUrl = await this.generateImg(prompt, target_size, isBackground);
    const uploadResult = await uploadImage(imageUrl, prompt);
    console.timeEnd();
    console.log("imagurl", uploadResult)
    return uploadResult;
  }

  async generateImg(prompt: string, target_size?: { width: number, height: number }, isBackground?: boolean) {
    let updatePrompt = prompt
    const encodedPrompt = encodeURIComponent(updatePrompt);
    const pollinationsEndpoint = 'https://image.pollinations.ai/prompt/';

    const params = {
      width: target_size?.width || 1024,
      height: target_size?.height || 1024,
      seed: 43,
      nologo: true,
      model: "flux-realism"
    };

    const paramString = Object.entries(params)
      .map(([key, value]) => `${key}=${value}`)
      .join('&');

    const imageUrl = `${pollinationsEndpoint}${encodedPrompt}?${paramString}`;
    return imageUrl;
  }
}

export { IMGCREATER };