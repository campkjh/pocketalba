// 업로드 파일 저장.
// - 운영(Vercel): 함수 디스크(/tmp)는 금방 사라지고 요청 본문도 4.5MB 까지라
//   브라우저가 Vercel Blob 에 직접 올리고, 서버엔 그 주소만 보냄 (routes/uploads.ts 가 토큰 발급)
// - 로컬(BLOB_READ_WRITE_TOKEN 없음): 예전처럼 서버가 파일을 받아 uploads/ 에 저장
import fs from 'fs';
import path from 'path';
import { put } from '@vercel/blob';
import type { Request } from 'express';

export const blobEnabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || (process.env.VERCEL ? '/tmp/uploads' : 'uploads'));

export const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif', 'image/webp': '.webp',
  'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v',
};
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 10 * 1024 * 1024;

export type Kind = 'image' | 'video';

// 토큰 모양: vercel_blob_rw_<storeId>_<secret> → 공개 주소 호스트 <storeid>.public.blob.vercel-storage.com
function blobHost(): string | null {
  const m = /^vercel_blob_rw_([A-Za-z0-9]+)_/.exec(process.env.BLOB_READ_WRITE_TOKEN || '');
  return m ? `${m[1].toLowerCase()}.public.blob.vercel-storage.com` : null;
}

/** 우리 Blob 저장소의 image/… 또는 video/… 주소인지 (남의 주소·javascript: 등 거부) */
export function isOurBlobUrl(value: unknown, kind: Kind): value is string {
  if (typeof value !== 'string') return false;
  const host = blobHost();
  if (!host) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && u.hostname === host && u.pathname.startsWith(`/${kind}/`);
  } catch {
    return false;
  }
}

async function saveFile(file: Express.Multer.File, kind: Kind): Promise<string> {
  const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${EXT_BY_MIME[file.mimetype] ?? '.bin'}`;
  if (blobEnabled()) {
    // 운영에서도 작은 파일은 예전 방식(서버 경유)으로 올 수 있음
    const r = await put(`${kind}/${name}`, file.buffer, { access: 'public', contentType: file.mimetype, addRandomSuffix: true });
    return r.url;
  }
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}

function filesOf(req: Request, field: string): Express.Multer.File[] {
  if (req.file && req.file.fieldname === field) return [req.file];
  const f = req.files as Record<string, Express.Multer.File[]> | Express.Multer.File[] | undefined;
  if (!f) return [];
  if (Array.isArray(f)) return f.filter(x => x.fieldname === field);
  return f[field] ?? [];
}

function bodyUrls(req: Request, field: string, kind: Kind): string[] {
  const v = req.body?.[field];
  const list = Array.isArray(v) ? v : v != null ? [v] : [];
  return list.filter(x => isOurBlobUrl(x, kind));
}

/** 필드 하나: 올린 파일(로컬) 또는 Blob 주소(운영). 없으면 undefined */
export async function uploadedUrl(req: Request, field: string, kind: Kind = 'image'): Promise<string | undefined> {
  const file = filesOf(req, field)[0];
  if (file) return saveFile(file, kind);
  return bodyUrls(req, field, kind)[0];
}

/** 여러 장 필드 (업체 이미지 등). 보낸 순서 유지 */
export async function uploadedUrls(req: Request, field: string, kind: Kind = 'image'): Promise<string[]> {
  const files = filesOf(req, field);
  const saved = await Promise.all(files.map(f => saveFile(f, kind)));
  return [...saved, ...bodyUrls(req, field, kind)];
}
