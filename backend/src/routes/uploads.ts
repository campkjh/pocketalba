// 브라우저 → Vercel Blob 직접 업로드용 토큰 발급 (운영에서만 켜짐)
import { Router, Response } from 'express';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { uploadedUrl } from '../lib/storage';
import { blobEnabled, IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES } from '../lib/storage';

const router = Router();

router.get('/config', (_req, res) => {
  res.json({ blob: blobEnabled() });
});

const PATH_RE = /^(image|video)\/[A-Za-z0-9_-]{1,64}\.(jpg|jpeg|png|gif|webp|mp4|webm|mov|m4v)$/;

router.post('/token', authenticate, async (req: AuthRequest, res: Response) => {
  if (!blobEnabled()) { res.status(404).json({ error: '직접 업로드 꺼짐' }); return; }
  const body = req.body as HandleUploadBody;
  if (body?.type !== 'blob.generate-client-token') { res.status(400).json({ error: '잘못된 요청' }); return; }

  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const m = PATH_RE.exec(pathname);
        if (!m) throw new Error('잘못된 파일 이름');
        const kind = m[1];
        // 영상(꿀템공유)은 사업자만
        if (kind === 'video' && req.user!.role !== 'BUSINESS') throw new Error('권한 없음');
        return {
          allowedContentTypes: kind === 'video' ? VIDEO_TYPES : IMAGE_TYPES,
          maximumSizeInBytes: kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    res.json(result);
  } catch (e: any) {
    res.status(400).json({ error: e?.message || '업로드 토큰 발급 실패' });
  }
});

// 사진 한 장 올리고 주소 받기 (샵 사진 등). 운영에선 인터셉터가 Blob 주소로 바꿔 보냄
router.post('/image', authenticate, upload.single('image'), async (req: AuthRequest, res: Response) => {
  const url = await uploadedUrl(req, 'image');
  if (!url) { res.status(400).json({ error: '사진을 골라 주세요 (jpg·png·webp·gif, 10MB 이하)' }); return; }
  res.json({ url });
});

export default router;
