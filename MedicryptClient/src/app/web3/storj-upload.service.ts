import { Injectable } from '@angular/core';
import axios from 'axios';

@Injectable({
  providedIn: 'root',
})
export class StorjUploadService {
  private backendUrl = 'http://localhost:3000/upload'; // Your backend endpoint

  async uploadFile(file: File): Promise<string> {
    // Convert file to base64 string
    const base64File = await this.toBase64(file);

    // POST to backend
    const response = await axios.post(this.backendUrl, {
      filename: file.name + '-' + Date.now(),
      fileData: base64File,
    });

    return response.data.storjPath; // returns s3://bucket/key or similar
  }

  private toBase64(file: File): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // Remove prefix "data:*/*;base64," to get clean base64 string
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  }
}
