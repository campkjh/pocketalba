import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = process.env.UPLOAD_DIR || (process.env.VERCEL ? '/tmp/uploads' : 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp',
  'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    // 원래 파일 이름의 확장자를 믿지 않고 MIME 으로 정함 (.html 저장 → XSS 방지)
    cb(null, unique + (EXT_BY_MIME[file.mimetype] ?? '.bin'));
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^\.(jpe?g|png|gif|webp)$/.test(path.extname(file.originalname).toLowerCase()) &&
               /^image\/(jpeg|png|gif|webp)$/.test(file.mimetype);
    cb(null, ok);
  },
});

export const videoUpload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const extOk = /^\.(mp4|webm|mov|m4v)$/.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = /^video\/(mp4|webm|quicktime|x-m4v)$/.test(file.mimetype);
    cb(null, extOk && mimeOk);
  },
});
