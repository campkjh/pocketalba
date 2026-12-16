import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { uploadedUrl } from '../lib/storage';

const router = Router();

export const POST_TAGS = ['업장후기', '의전·예약', '멤버십', '제휴소식', '자유', '질문', '정보'];

/** VIP 게시판(261214 사장): 월 500만·연 6,000만 원 이상 유료 멤버십(GOLD·BLACK·SIGNATURE, 기간 안)만. 일반 고객·부장(사업자)은 못 봄. 관리자만 예외. */
// 261217 사장 "VIP에 있는 글들이 안나오는데 원라인통해 들어가니깐" → 원라인 계정(olEmployeeId)은 VIP 글 **읽기**만 됨(쓰기·댓글은 유료 멤버십 그대로).
const PAID_TIERS = ['GOLD', 'BLACK', 'SIGNATURE'];
async function canSeeVip(uid: string | null | undefined, write = false) {
  if (!uid) return false;
  const u = await prisma.user.findUnique({ where: { id: uid }, select: { role: true, membershipTier: true, membershipUntil: true, isActive: true, olEmployeeId: true } });
  if (!u || !u.isActive) return false;
  if (u.role === 'ADMIN') return true;
  if (!write && u.olEmployeeId) return true;
  return !!u.membershipTier && PAID_TIERS.includes(u.membershipTier) && (!u.membershipUntil || u.membershipUntil > new Date());
}

function getUserId(req: AuthRequest): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { id: string };
    return payload.id;
  } catch { return null; }
}

// 닉네임이 없으면 이메일 아이디를 보여주던 것 → 신원 노출 위험이라 '익명####' 로
function displayName(user: { id?: string; nickname: string | null; email: string; businessProfile?: { businessName: string | null } | null }): string {
  if (user.nickname) return user.nickname;
  if (user.businessProfile?.businessName) return user.businessProfile.businessName;
  const seed = user.id ?? user.email;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return `익명${String(h % 10000).padStart(4, '0')}`;
}

function serializeMediaUrls(media: string): string[] {
  try { const arr = JSON.parse(media); return Array.isArray(arr) ? arr : []; } catch { return []; }
}

// POST /api/community/upload — multipart image upload → returns url
router.post('/upload', authenticate, upload.single('image'), async (req: AuthRequest, res: Response) => {
  const url = await uploadedUrl(req, 'image');
  if (!url) { res.status(400).json({ error: '이미지 필요' }); return; }
  res.json({ url });
});

// GET /api/community/categories — public
router.get('/categories', async (_req, res: Response) => {
  const categories = await prisma.communityCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  res.json({ categories });
});

// GET /api/community/categories/all — admin only
router.get('/categories/all', authenticate, async (req: AuthRequest, res: Response) => {
  if (req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  const categories = await prisma.communityCategory.findMany({ orderBy: { sortOrder: 'asc' } });
  res.json({ categories });
});

// POST /api/community/categories — admin create
router.post('/categories', authenticate, async (req: AuthRequest, res: Response) => {
  if (req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  const { name, sortOrder } = req.body;
  const c = await prisma.communityCategory.create({ data: { name, sortOrder: sortOrder ?? 0 } });
  res.json({ category: c });
});

// PATCH /api/community/categories/:id — admin update
router.patch('/categories/:id', authenticate, async (req: AuthRequest, res: Response) => {
  if (req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  const { name, sortOrder, isActive } = req.body;
  const data: any = {};
  if (name !== undefined) data.name = name;
  if (sortOrder !== undefined) data.sortOrder = sortOrder;
  if (isActive !== undefined) data.isActive = isActive;
  await prisma.communityCategory.update({ where: { id: req.params.id }, data });
  res.json({ ok: true });
});

// DELETE /api/community/categories/:id — admin
router.delete('/categories/:id', authenticate, async (req: AuthRequest, res: Response) => {
  if (req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  await prisma.communityCategory.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// GET /api/community/posts — public, optional auth
router.get('/posts', async (req: AuthRequest, res: Response) => {
  const uid = getUserId(req);
  const categoryId = (req.query.categoryId as string | undefined) || undefined;
  const board = req.query.board === 'VIP' || req.query.board === 'FREE' ? (req.query.board as string) : undefined;
  const tag = typeof req.query.tag === 'string' && req.query.tag ? req.query.tag.slice(0, 20) : undefined;
  const sort = req.query.sort === 'popular' ? 'popular' : 'latest';
  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
  if (board === 'VIP' && !(await canSeeVip(uid))) { res.status(403).json({ error: 'VIP 회원만 볼 수 있어요', code: 'VIP_ONLY' }); return; }
  // 게시판을 안 고르면 전체 — 유료 멤버십이 아니면 VIP 글은 빼고
  const boardWhere = board ? { board } : (await canSeeVip(uid)) ? {} : { board: { not: 'VIP' } };

  // Blocked user list
  let blockedIds: string[] = [];
  if (uid) {
    const blocks = await prisma.communityBlock.findMany({ where: { blockerId: uid } });
    blockedIds = blocks.map(b => b.blockedId);
  }

  const posts = await prisma.communityPost.findMany({
    where: {
      isActive: true,
      ...(categoryId ? { categoryId } : {}),
      ...boardWhere,
      ...(tag ? { tag } : {}),
      ...(blockedIds.length > 0 ? { authorId: { notIn: blockedIds } } : {}),
    },
    include: {
      author: { select: { id: true, nickname: true, avatarUrl: true, email: true, membershipTier: true, businessProfile: { select: { businessName: true } } } },
      repostOf: {
        include: {
          author: { select: { id: true, nickname: true, avatarUrl: true, email: true, businessProfile: { select: { businessName: true } } } },
        },
      },
      ...(uid ? { likes: { where: { userId: uid }, select: { id: true } } } : {}),
    },
    orderBy: board
      ? (sort === 'popular' ? [{ isNotice: 'desc' }, { viewCount: 'desc' }] : [{ isNotice: 'desc' }, { createdAt: 'desc' }])
      : { createdAt: 'desc' },
    skip: board ? (page - 1) * 30 : 0,
    take: board ? 30 : 50,
  });
  const total = board
    ? await prisma.communityPost.count({ where: { isActive: true, board, ...(tag ? { tag } : {}) } })
    : undefined;

  // My reposts
  let myRepostedIds = new Set<string>();
  if (uid) {
    const myReposts = await prisma.communityPost.findMany({
      where: { authorId: uid, isActive: true, repostOfId: { not: null } },
      select: { repostOfId: true },
    });
    myRepostedIds = new Set(myReposts.map(r => r.repostOfId!).filter(Boolean));
  }

  res.json({
    total,
    posts: posts.map((p: any) => ({
      id: p.id,
      board: p.board,
      tag: p.tag,
      title: p.title,
      is_notice: p.isNotice,
      author_tier: p.author.membershipTier ?? null,
      author_profile_id: p.authorId,
      author_name: displayName(p.author),
      author_avatar: p.author.avatarUrl,
      content: p.content,
      media_urls: serializeMediaUrls(p.mediaUrls),
      like_count: p.likeCount,
      comment_count: p.commentCount,
      repost_count: p.repostCount,
      view_count: p.viewCount,
      is_blurred: p.isBlurred,
      category_id: p.categoryId,
      created_at: p.createdAt.toISOString(),
      liked_by_me: uid ? (p.likes?.length ?? 0) > 0 : false,
      reposted_by_me: myRepostedIds.has(p.id),
      repost_of: p.repostOf ? {
        id: p.repostOf.id,
        author_name: displayName(p.repostOf.author),
        author_avatar: p.repostOf.author.avatarUrl,
        content: p.repostOf.content,
        media_urls: serializeMediaUrls(p.repostOf.mediaUrls),
      } : null,
    })),
  });
});

// POST /api/community/posts — auth
router.post('/posts', authenticate, async (req: AuthRequest, res: Response) => {
  const { content, media_urls, is_blurred, category_id } = req.body;
  const board = req.body.board === 'VIP' ? 'VIP' : 'FREE';
  const title = typeof req.body.title === 'string' ? req.body.title.trim().slice(0, 60) : '';
  const tag = typeof req.body.tag === 'string' && POST_TAGS.includes(req.body.tag) ? req.body.tag : null;
  if (board === 'VIP' && !(await canSeeVip(req.user!.id, true))) { res.status(403).json({ error: 'VIP 회원만 쓸 수 있어요' }); return; }
  if (req.body.board && !title) { res.status(400).json({ error: '제목을 적어 주세요' }); return; }
  if (String(content ?? '').length > 5000) { res.status(400).json({ error: '글이 너무 길어요' }); return; }
  const mediaArr: string[] = Array.isArray(media_urls) ? media_urls : [];
  const post = await prisma.communityPost.create({
    data: {
      board, title, tag,
      isNotice: req.user!.role === 'ADMIN' && req.body.is_notice === true,
      authorId: req.user!.id,
      content: content || '',
      mediaUrls: JSON.stringify(mediaArr),
      postType: mediaArr.length > 0 ? 'image' : 'text',
      isBlurred: !!is_blurred,
      categoryId: category_id || null,
    },
  });
  res.json({ data: { id: post.id } });
});

// PATCH /api/community/posts/:id
router.patch('/posts/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const { content } = req.body;
  const post = await prisma.communityPost.findUnique({ where: { id: req.params.id } });
  if (!post) { res.status(404).json({ error: 'Not found' }); return; }
  if (post.authorId !== req.user!.id && req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  await prisma.communityPost.update({ where: { id: req.params.id }, data: { content } });
  res.json({ ok: true });
});

// DELETE /api/community/posts/:id (soft delete)
router.delete('/posts/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const post = await prisma.communityPost.findUnique({ where: { id: req.params.id } });
  if (!post) { res.status(404).json({ error: 'Not found' }); return; }
  if (post.authorId !== req.user!.id && req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  await prisma.communityPost.update({ where: { id: req.params.id }, data: { isActive: false } });
  res.json({ ok: true });
});

// POST /api/community/posts/:id/like
router.post('/posts/:id/like', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.communityLike.create({ data: { postId: req.params.id, userId: req.user!.id } });
    await prisma.communityPost.update({ where: { id: req.params.id }, data: { likeCount: { increment: 1 } } });
  } catch {}
  res.json({ ok: true });
});

// DELETE /api/community/posts/:id/like
router.delete('/posts/:id/like', authenticate, async (req: AuthRequest, res: Response) => {
  const existing = await prisma.communityLike.findUnique({ where: { postId_userId: { postId: req.params.id, userId: req.user!.id } } });
  if (existing) {
    await prisma.communityLike.delete({ where: { id: existing.id } });
    await prisma.communityPost.update({ where: { id: req.params.id }, data: { likeCount: { decrement: 1 } } });
  }
  res.json({ ok: true });
});

// POST /api/community/posts/:id/view
router.post('/posts/:id/view', async (req: AuthRequest, res: Response) => {
  await prisma.communityPost.update({ where: { id: req.params.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});
  res.json({ ok: true });
});

// POST /api/community/posts/:id/repost — auth
router.post('/posts/:id/repost', authenticate, async (req: AuthRequest, res: Response) => {
  const original = await prisma.communityPost.findUnique({ where: { id: req.params.id } });
  if (!original) { res.status(404).json({ error: 'Not found' }); return; }
  const { content } = req.body;
  await prisma.communityPost.create({
    data: {
      authorId: req.user!.id,
      content: content || '',
      mediaUrls: '[]',
      repostOfId: req.params.id,
    },
  });
  await prisma.communityPost.update({ where: { id: req.params.id }, data: { repostCount: { increment: 1 } } });
  res.json({ ok: true });
});

// POST /api/community/posts/:id/report
router.post('/posts/:id/report', authenticate, async (req: AuthRequest, res: Response) => {
  const { reason } = req.body;
  await prisma.communityReport.create({ data: { postId: req.params.id, reporterId: req.user!.id, reason: reason || '부적절한 콘텐츠' } });
  res.json({ ok: true });
});

// GET /api/community/posts/:id — 글 하나 (게시판 상세)
router.get('/posts/:id', async (req: AuthRequest, res: Response) => {
  const uid = getUserId(req);
  const p = await prisma.communityPost.findUnique({
    where: { id: req.params.id },
    include: {
      author: { select: { id: true, nickname: true, avatarUrl: true, email: true, membershipTier: true, businessProfile: { select: { businessName: true } } } },
      ...(uid ? { likes: { where: { userId: uid }, select: { id: true } } } : {}),
    },
  });
  if (!p || !p.isActive) { res.status(404).json({ error: '글을 찾을 수 없어요' }); return; }
  if (p.board === 'VIP' && !(await canSeeVip(uid))) { res.status(403).json({ error: 'VIP 회원만 볼 수 있어요', code: 'VIP_ONLY' }); return; }
  prisma.communityPost.update({ where: { id: p.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});
  const a: any = p;
  res.json({
    id: p.id, board: p.board, tag: p.tag, title: p.title, is_notice: p.isNotice, content: p.content,
    media_urls: serializeMediaUrls(p.mediaUrls), like_count: p.likeCount, comment_count: p.commentCount, view_count: p.viewCount + 1,
    author_profile_id: p.authorId, author_name: displayName(a.author), author_avatar: a.author.avatarUrl, author_tier: a.author.membershipTier ?? null,
    created_at: p.createdAt.toISOString(), liked_by_me: uid ? (a.likes?.length ?? 0) > 0 : false, is_mine: uid === p.authorId,
  });
});

// GET /api/community/posts/:id/comments
router.get('/posts/:id/comments', async (req: AuthRequest, res: Response) => {
  const post = await prisma.communityPost.findUnique({ where: { id: req.params.id }, select: { board: true } });
  if (post?.board === 'VIP' && !(await canSeeVip(getUserId(req)))) { res.status(403).json({ error: 'VIP 회원만 볼 수 있어요' }); return; }
  const comments = await prisma.communityComment.findMany({
    where: { postId: req.params.id, deletedAt: null },
    include: { author: { select: { id: true, nickname: true, avatarUrl: true, email: true, businessProfile: { select: { businessName: true } } } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json({
    comments: comments.map((c: any) => ({
      id: c.id,
      post_id: c.postId,
      author_profile_id: c.authorId,
      author_name: displayName(c.author),
      author_avatar: c.author.avatarUrl,
      parent_comment_id: c.parentCommentId,
      content: c.content,
      image_url: c.imageUrl,
      created_at: c.createdAt.toISOString(),
    })),
  });
});

// POST /api/community/posts/:id/comments
router.post('/posts/:id/comments', authenticate, async (req: AuthRequest, res: Response) => {
  const { content, parent_comment_id, image_url } = req.body;
  const post = await prisma.communityPost.findUnique({ where: { id: req.params.id }, select: { board: true, isActive: true } });
  if (!post || !post.isActive) { res.status(404).json({ error: '글을 찾을 수 없어요' }); return; }
  if (post.board === 'VIP' && !(await canSeeVip(req.user!.id, true))) { res.status(403).json({ error: 'VIP 회원만 쓸 수 있어요' }); return; }
  if (!String(content ?? '').trim() || String(content).length > 1000) { res.status(400).json({ error: '댓글을 1~1000자로 적어 주세요' }); return; }
  const comment = await prisma.communityComment.create({
    data: {
      postId: req.params.id,
      authorId: req.user!.id,
      content: content || '',
      parentCommentId: parent_comment_id || null,
      imageUrl: image_url || null,
    },
  });
  await prisma.communityPost.update({ where: { id: req.params.id }, data: { commentCount: { increment: 1 } } });
  res.json({ data: { id: comment.id } });
});

// DELETE /api/community/comments/:id
router.delete('/comments/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const comment = await prisma.communityComment.findUnique({ where: { id: req.params.id } });
  if (!comment) { res.status(404).json({ error: 'Not found' }); return; }
  if (comment.authorId !== req.user!.id && req.user!.role !== 'ADMIN') { res.status(403).json({ error: 'Forbidden' }); return; }
  const r = await prisma.communityComment.updateMany({ where: { id: req.params.id, deletedAt: null }, data: { deletedAt: new Date() } });
  if (r.count > 0) {
    await prisma.communityPost.updateMany({ where: { id: comment.postId, commentCount: { gt: 0 } }, data: { commentCount: { decrement: 1 } } });
  }
  res.json({ ok: true });
});

// POST /api/community/block
router.post('/block', authenticate, async (req: AuthRequest, res: Response) => {
  const { blocked_id } = req.body;
  try {
    await prisma.communityBlock.create({ data: { blockerId: req.user!.id, blockedId: blocked_id } });
  } catch {}
  res.json({ ok: true });
});

// DELETE /api/community/block
router.delete('/block', authenticate, async (req: AuthRequest, res: Response) => {
  const { blocked_id } = req.body;
  await prisma.communityBlock.deleteMany({ where: { blockerId: req.user!.id, blockedId: blocked_id } });
  res.json({ ok: true });
});

// GET /api/community/block
router.get('/block', authenticate, async (req: AuthRequest, res: Response) => {
  const blocks = await prisma.communityBlock.findMany({
    where: { blockerId: req.user!.id },
    include: { blocked: { select: { id: true, nickname: true, email: true } } },
  });
  res.json({
    blocked_ids: blocks.map(b => b.blockedId),
    users: blocks.map(b => ({ blocked_id: b.blockedId, display_name: b.blocked.nickname || b.blocked.email.split('@')[0] })),
  });
});

// GET /api/community/me — current user profile for community (name, avatar)
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, nickname: true, avatarUrl: true, email: true, businessProfile: { select: { businessName: true } } },
  });
  if (!user) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ id: user.id, display_name: displayName(user), avatar_url: user.avatarUrl });
});

// PATCH /api/community/me
router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const { nickname, avatar_url } = req.body;
  const data: any = {};
  if (nickname !== undefined) {
    const n = typeof nickname === 'string' ? nickname.trim().slice(0, 20) : '';
    if (!n) { res.status(400).json({ error: '닉네임을 적어 주세요' }); return; }
    data.nickname = n;
  }
  if (avatar_url !== undefined) data.avatarUrl = avatar_url;
  await prisma.user.update({ where: { id: req.user!.id }, data });
  res.json({ ok: true });
});

export default router;
