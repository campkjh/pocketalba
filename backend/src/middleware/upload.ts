import multer from 'multer';
import path from 'path';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES } from '../lib/storage';

// 파일은 메모리로 받고 저장은 lib/storage 가 함 (로컬=디스크, 운영=Blob).
// 운영에선 보통 브라우저가 Blob 에 직접 올리고 주소 문자열만 오므로 여기로 파일이 거의 안 옴.
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    const ok = /^\.(jpe?g|png|gif|webp)$/.test(path.extname(file.originalname).toLowerCase()) &&
               IMAGE_TYPES.includes(file.mimetype);
    cb(null, ok);
  },
});

export const videoUpload = multer({
  storage,
  limits: { fileSize: MAX_VIDEO_BYTES },
  fileFilter: (_req, file, cb) => {
    const extOk = /^\.(mp4|webm|mov|m4v)$/.test(path.extname(file.originalname).toLowerCase());
    cb(null, extOk && VIDEO_TYPES.includes(file.mimetype));
  },
});
