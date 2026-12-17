import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from '../config/env';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

export async function saveUploadedFile(
  file: Express.Multer.File,
  folder: 'avatars' | 'chat' | 'community' | 'resumes'
): Promise<{ url: string; originalName: string }> {
  const ext = MIME_TO_EXT[file.mimetype] || '';
  if (!ext) {
    throw new Error('Unsupported file type');
  }

  if (isCloudinaryConfigured) {
    const resourceType = folder === 'resumes' ? 'raw' : 'image';
    const url = await new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `node-connect/${folder}`,
          resource_type: resourceType,
          public_id: `${Date.now()}-${crypto.randomUUID()}`,
        },
        (err, result) => {
          if (err || !result) {
            return reject(err || new Error('Cloudinary upload failed'));
          }
          resolve(result.secure_url);
        }
      );
      uploadStream.end(file.buffer);
    });
    return { url, originalName: file.originalname };
  }

  // Local confined fallback storage
  const safeFileName = `${folder}-${Date.now()}-${crypto.randomUUID()}${ext}`;
  const targetPath = path.resolve(UPLOAD_ROOT, safeFileName);

  if (!targetPath.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error('Invalid upload destination');
  }

  await fs.promises.writeFile(targetPath, file.buffer);
  return {
    url: `/uploads/${safeFileName}`,
    originalName: file.originalname,
  };
}

export function resolveLocalUploadPath(requestedFile: string): string | null {
  const baseName = path.basename(requestedFile);
  const resolved = path.resolve(UPLOAD_ROOT, baseName);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    return null;
  }
  return resolved;
}
