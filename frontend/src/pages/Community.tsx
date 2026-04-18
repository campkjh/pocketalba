import { useState, useEffect, useCallback, useRef } from 'react';
import { Heart, MessageCircle, Repeat2, Send, Image as ImageIcon, ChevronLeft, User, Loader2, Search, MoreHorizontal, Camera, X, Trash2, Copy } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../lib/toast';

interface Post {
  id: string; author_profile_id: string; content: string; media_urls: string[];
  like_count: number; comment_count: number; repost_count: number; view_count: number; created_at: string;
  author_name: string; author_avatar: string | null; liked_by_me: boolean; reposted_by_me: boolean;
  is_blurred?: boolean;
  category_id?: string | null;
  repost_of?: { id: string; author_name: string; author_avatar: string | null; content: string; media_urls: string[] } | null;
}
interface Comment {
  id: string; post_id: string; author_profile_id: string; content: string;
  parent_comment_id: string | null; created_at: string; image_url?: string | null;
  author_name: string; author_avatar: string | null; replies?: Comment[];
}

const STOP_WORDS = new Set(['그리고','하지만','그래서','때문에','이것','저것','그것','여기','저기','거기','우리','너희','이런','저런','그런','하는','되는','있는','없는','같은','다른','모든','어떤','이번','그때','지금','오늘','내일','어제','정말','진짜','너무','매우','아주','완전','되게','엄청','좀','잘','못','안','다','더','또','좋아','싫어','했다','한다','이다','있다','없다','같다','된다','했어','해요','합니다','입니다','거야','거임','했는데','이거','저거','뭐','왜','어떻게']);

function extractTags(text: string): string[] {
  if (text.includes('#')) return [];
  const words = text.match(/[가-힣]{2,6}/g) || [];
  const unique = [...new Set(words)].filter((w) => !STOP_WORDS.has(w) && w.length >= 2);
  return unique.slice(0, 3);
}

async function uploadImage(file: File): Promise<string | null> {
  // Compress if > 2MB
  const src = await (file.size < 2 * 1024 * 1024 ? Promise.resolve(file) : compressFile(file));
  const form = new FormData();
  form.append('image', src, file.name);
  try {
    const { data } = await api.post('/community/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return data.url || null;
  } catch (e) { console.error('upload', e); return null; }
}

function compressFile(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let w = img.width, h = img.height;
          const max = 1200;
          if (w > max || h > max) {
            if (w > h) { h = Math.round(h * max / w); w = max; }
            else { w = Math.round(w * max / h); h = max; }
          }
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
          canvas.toBlob((blob) => {
            if (!blob) { reject(new Error('compress failed')); return; }
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
          }, 'image/jpeg', 0.7);
        } catch (e) { reject(e); }
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

function timeAgo(d: string) {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간`;
  return `${Math.floor(h / 24)}일`;
}

function Av({ name, url, size = 36 }: { name: string; url: string | null; size?: number }) {
  if (url) return <img src={url} alt={name} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  return <div className="flex items-center justify-center rounded-full bg-[#e4e4e4]" style={{ width: size, height: size }}><User className="text-[#aaa]" style={{ width: size * 0.45, height: size * 0.45 }} /></div>;
}

export default function Community() {
  const { user } = useAuth();
  const uid = user?.id || null;
  const [myName, setMyName] = useState('');
  const [myAvatar, setMyAvatar] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCompose, setShowCompose] = useState(false);
  const [composeText, setComposeText] = useState('');
  const [composeImages, setComposeImages] = useState<Array<{ file: File; preview: string }>>([]);
  const [composeBlur, setComposeBlur] = useState(false);
  const [composeCatId, setComposeCatId] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [detail, setDetail] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [cmtText, setCmtText] = useState('');
  const [loadingCmt, setLoadingCmt] = useState(false);
  const cmtRef = useRef<HTMLInputElement>(null);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [cmtImage, setCmtImage] = useState<{ file: File; preview: string } | null>(null);
  const cmtFileRef = useRef<HTMLInputElement>(null);
  const [cmtSort, setCmtSort] = useState<'popular' | 'latest'>('popular');

  const [menu, setMenu] = useState<string | null>(null);
  const [cmtMenu, setCmtMenu] = useState<string | null>(null);
  const [viewer, setViewer] = useState<{ urls: string[]; idx: number } | null>(null);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [reportDialog, setReportDialog] = useState<{ postId: string; authorName: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [revealedImages, setRevealedImages] = useState<Set<string>>(new Set());
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [editText, setEditText] = useState('');
  const [repostTarget, setRepostTarget] = useState<Post | null>(null);
  const [repostText, setRepostText] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [filterCatId, setFilterCatId] = useState<string | null>(null);

  useEffect(() => { api.get('/community/categories').then(r => setCategories(r.data.categories || [])).catch(() => {}); }, []);

  useEffect(() => {
    if (!uid) return;
    api.get('/community/me').then(r => { setMyName(r.data.display_name || ''); setMyAvatar(r.data.avatar_url || null); }).catch(() => {});
    api.get('/community/block').then(r => setBlockedIds(new Set(r.data.blocked_ids || []))).catch(() => {});
  }, [uid]);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/community/posts', { params: { categoryId: filterCatId || undefined } });
      const filtered = (data.posts || []).filter((p: Post) => !blockedIds.has(p.author_profile_id));
      setPosts(filtered);
    } catch {}
    setLoading(false);
  }, [blockedIds, filterCatId]);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  async function toggleLike(post: Post) {
    if (!uid) { toast.error('로그인 필요'); return; }
    const next = !post.liked_by_me;
    const up = (p: Post) => p.id === post.id ? { ...p, liked_by_me: next, like_count: next ? p.like_count + 1 : Math.max(0, p.like_count - 1) } : p;
    setPosts(prev => prev.map(up));
    if (detail?.id === post.id) setDetail(prev => prev ? up(prev) : null);
    try {
      if (next) await api.post(`/community/posts/${post.id}/like`);
      else await api.delete(`/community/posts/${post.id}/like`);
    } catch {}
  }

  async function delPost(id: string) {
    await api.delete(`/community/posts/${id}`);
    setPosts(prev => prev.filter(p => p.id !== id));
    if (detail?.id === id) setDetail(null);
    setMenu(null); toast.success('삭제됨');
  }

  function openEdit(post: Post) {
    setEditPost(post);
    const lines = post.content.split('\n');
    const textLines = lines.filter(l => !l.startsWith('#'));
    setEditText(textLines.join('\n').trim());
    setMenu(null);
  }

  async function saveEdit() {
    if (!editPost || !editText.trim()) return;
    const raw = editText.trim();
    const tags = extractTags(raw);
    const content = tags.length > 0 ? `${raw}\n\n${tags.map(t => `#${t}`).join(' ')}` : raw;
    const updater = (p: Post) => p.id === editPost.id ? { ...p, content } : p;
    setPosts(prev => prev.map(updater));
    if (detail?.id === editPost.id) setDetail(prev => prev ? updater(prev) : null);
    setEditPost(null); setEditText('');
    toast.success('수정됨');
    await api.patch(`/community/posts/${editPost.id}`, { content });
  }

  function openRepost(post: Post) {
    if (!uid) { toast.error('로그인 필요'); return; }
    setRepostTarget(post); setRepostText(''); setMenu(null);
  }

  async function doRepost() {
    if (!repostTarget || !uid) return;
    const raw = repostText.trim();
    const tags = extractTags(raw);
    const content = tags.length > 0 ? `${raw}\n\n${tags.map(t => `#${t}`).join(' ')}` : raw;
    setRepostTarget(null); setRepostText('');
    try {
      await api.post(`/community/posts/${repostTarget.id}/repost`, { content });
      toast.success('리포스트됨');
      loadPosts();
    } catch { toast.error('리포스트 실패'); }
  }

  async function delComment(cid: string) {
    if (!detail) return;
    await api.delete(`/community/comments/${cid}`);
    const updated = { ...detail, comment_count: Math.max(0, detail.comment_count - 1) };
    setPosts(prev => prev.map(p => p.id === detail.id ? updated : p));
    setCmtMenu(null); toast.success('댓글 삭제');
    openDetail(updated);
  }

  function share(post: Post) {
    const t = `${post.author_name}: ${post.content.slice(0, 100)}`;
    if (navigator.share) navigator.share({ text: t }).catch(() => {});
    else { navigator.clipboard.writeText(t); toast.success('복사됨'); }
    setMenu(null);
  }

  async function reportPost(postId: string, reason: string) {
    if (!uid) return;
    await api.post(`/community/posts/${postId}/report`, { reason });
    toast.success('신고가 접수되었습니다');
    setReportDialog(null); setReportReason(''); setMenu(null);
  }

  async function blockUser(blockedId: string, name: string) {
    if (!uid) return;
    await api.post('/community/block', { blocked_id: blockedId });
    setBlockedIds(prev => new Set([...prev, blockedId]));
    setPosts(prev => prev.filter(p => p.author_profile_id !== blockedId));
    if (detail?.author_profile_id === blockedId) setDetail(null);
    toast.success(`${name}님을 차단했습니다`);
    setMenu(null);
  }

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files) return;
    const imgs = Array.from(e.target.files).slice(0, 4 - composeImages.length).map(f => ({ file: f, preview: URL.createObjectURL(f) }));
    setComposeImages(prev => [...prev, ...imgs].slice(0, 4));
    e.target.value = '';
  }

  function rmImg(i: number) { setComposeImages(prev => { URL.revokeObjectURL(prev[i].preview); return prev.filter((_, j) => j !== i); }); }

  async function doPost() {
    if (!uid) { toast.error('로그인이 필요합니다'); return; }
    if (!composeText.trim() && composeImages.length === 0) { toast.error('내용을 입력해주세요'); return; }
    setPosting(true);
    const urls: string[] = [];
    for (const img of composeImages) {
      const u = await uploadImage(img.file);
      if (u) urls.push(u);
    }
    if (urls.length === 0 && composeImages.length > 0) toast.error('이미지 업로드 실패. 텍스트만 게시합니다.');
    const raw = composeText.trim();
    const tags = extractTags(raw);
    const content = tags.length > 0 ? `${raw}\n\n${tags.map(t => `#${t}`).join(' ')}` : raw;
    const blur = composeBlur;
    composeImages.forEach(img => URL.revokeObjectURL(img.preview));
    setComposeText(''); setComposeImages([]); setComposeBlur(false); setShowCompose(false);
    try {
      await api.post('/community/posts', { content, media_urls: urls, is_blurred: blur, category_id: composeCatId || undefined });
      toast.success('게시됨');
    } catch { toast.error('게시 실패'); }
    setPosting(false);
    loadPosts();
  }

  async function openDetail(post: Post) {
    const viewed = { ...post, view_count: (post.view_count || 0) + 1 };
    setDetail(viewed); setCmtText(''); setReplyTo(null); setLoadingCmt(true);
    setPosts(prev => prev.map(p => p.id === post.id ? viewed : p));
    api.post(`/community/posts/${post.id}/view`).catch(() => {});
    try {
      const { data } = await api.get(`/community/posts/${post.id}/comments`);
      const flat: Comment[] = data.comments || [];
      const top: Comment[] = []; const rm: Record<string, Comment[]> = {};
      for (const c of flat) { if (c.parent_comment_id) { if (!rm[c.parent_comment_id]) rm[c.parent_comment_id] = []; rm[c.parent_comment_id].push(c); } else top.push(c); }
      for (const c of top) c.replies = rm[c.id] || [];
      setComments(top);
    } catch {}
    setLoadingCmt(false);
  }

  async function doCmt() {
    if ((!cmtText.trim() && !cmtImage) || !detail || !uid) return;
    const text = cmtText.trim();
    const parentId = replyTo?.id || null;
    let imgUrl: string | null = null;
    if (cmtImage) {
      imgUrl = await uploadImage(cmtImage.file);
      URL.revokeObjectURL(cmtImage.preview);
      setCmtImage(null);
    }
    const tempCmt: Comment = { id: `temp_${Date.now()}`, post_id: detail.id, author_profile_id: uid, content: text, parent_comment_id: parentId, created_at: new Date().toISOString(), author_name: myName || '나', author_avatar: myAvatar, image_url: imgUrl };
    if (parentId) setComments(prev => prev.map(c => c.id === parentId ? { ...c, replies: [...(c.replies || []), tempCmt] } : c));
    else setComments(prev => [...prev, tempCmt]);
    const updated = { ...detail, comment_count: detail.comment_count + 1 };
    setDetail(updated);
    setPosts(prev => prev.map(p => p.id === detail.id ? updated : p));
    setCmtText(''); setReplyTo(null);
    try {
      await api.post(`/community/posts/${detail.id}/comments`, { content: text, parent_comment_id: parentId, image_url: imgUrl });
      openDetail(updated);
    } catch {}
  }

  function doReply(c: Comment) { setReplyTo(c); setCmtText(`@${c.author_name} `); cmtRef.current?.focus(); }

  function Acts({ post, s = 18 }: { post: Post; s?: number }) {
    return (
      <div className="flex items-center gap-[18px]">
        <button onClick={(e) => { e.stopPropagation(); toggleLike(post); }} className="flex items-center gap-1">
          <Heart className={post.liked_by_me ? 'fill-red-500 text-red-500' : 'text-[#111]'} style={{ width: s, height: s }} />
          {post.like_count > 0 && <span className="text-[13px] text-[#999]">{post.like_count.toLocaleString()}</span>}
        </button>
        <button onClick={(e) => { e.stopPropagation(); openDetail(post); }} className="flex items-center gap-1">
          <MessageCircle style={{ width: s, height: s }} className="text-[#111]" />
          {post.comment_count > 0 && <span className="text-[13px] text-[#999]">{post.comment_count}</span>}
        </button>
        <button onClick={(e) => { e.stopPropagation(); openRepost(post); }} className="flex items-center gap-1">
          <Repeat2 style={{ width: s, height: s }} className={post.reposted_by_me ? 'text-[#22C55E]' : 'text-[#111]'} />
          {post.repost_count > 0 && <span className="text-[13px] text-[#999]">{post.repost_count}</span>}
        </button>
        <button onClick={(e) => { e.stopPropagation(); share(post); }}><Send style={{ width: s - 2, height: s - 2 }} className="text-[#111]" /></button>
      </div>
    );
  }

  function RenderContent({ text, truncate }: { text: string; truncate?: boolean }) {
    const parts = text.split(/(#[가-힣a-zA-Z0-9_]+)/g);
    const lineCount = text.split('\n').length;
    const shouldTruncate = truncate && lineCount > 10;
    return (
      <div className={`relative ${shouldTruncate ? 'max-h-[15em] overflow-hidden' : ''}`}>
        <p className="mt-1 whitespace-pre-wrap break-words text-[16px] leading-[1.45] text-[#111]">
          {parts.map((part, i) =>
            part.startsWith('#') ? (
              <span key={i} className="inline-block rounded-full bg-[#111]/5 px-2 py-0.5 text-[14px] font-medium text-[#666]">{part}</span>
            ) : part
          )}
        </p>
        {shouldTruncate && <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />}
      </div>
    );
  }

  function Imgs({ urls, postId, blurred }: { urls: string[]; postId: string; blurred?: boolean }) {
    if (!urls.length) return null;
    const needsBlur = blurred && !revealedImages.has(postId);
    const multi = urls.length > 1;
    return (
      <div className="relative mt-2.5" onClick={(e) => e.stopPropagation()}>
        {multi ? (
          <div className="mt-2 mb-2">
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-2 pb-3 pt-1 scrollbar-hide" style={{ touchAction: 'pan-x' }}>
              {urls.map((u, i) => (
                <div key={i} className="shrink-0 snap-center">
                  <img src={u} alt="" className={`cursor-pointer rounded-xl object-cover transition-all duration-300 ${needsBlur ? 'blur-[20px] scale-[1.02]' : ''}`}
                    style={{ width: 220, aspectRatio: '3/4', boxShadow: '0 3px 10px rgba(0,0,0,0.12)' }}
                    onClick={() => needsBlur ? setRevealedImages(prev => new Set([...prev, postId])) : setViewer({ urls, idx: i })}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
              ))}
            </div>
            <div className="-mt-2 flex justify-center gap-1">
              {urls.map((_, i) => <div key={i} className="h-[5px] w-[5px] rounded-full bg-[#111]/20" />)}
            </div>
          </div>
        ) : (
          <div className="mt-2 mb-3 px-2">
            <img src={urls[0]} alt="" className={`cursor-pointer rounded-xl object-cover transition-all duration-300 ${needsBlur ? 'blur-[20px] scale-[1.02]' : ''}`}
              style={{ width: 220, aspectRatio: '3/4', boxShadow: '0 3px 10px rgba(0,0,0,0.12)' }}
              onClick={() => needsBlur ? setRevealedImages(prev => new Set([...prev, postId])) : setViewer({ urls, idx: 0 })}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          </div>
        )}
        {needsBlur && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl" onClick={() => setRevealedImages(prev => new Set([...prev, postId]))}>
            <span className="rounded-full bg-black/50 px-4 py-2 text-[14px] font-bold text-white backdrop-blur-sm">터치하여 보기</span>
          </div>
        )}
      </div>
    );
  }

  function Menu({ items }: { items: Array<{ icon: React.ReactNode; label: string; color?: string; onClick: () => void }> }) {
    return (
      <div className="absolute right-4 z-20 mt-1 overflow-hidden rounded-xl border border-[#e8e8e8] bg-white shadow-lg" onClick={(e) => e.stopPropagation()}>
        {items.map((it, i) => <button key={i} className={`flex w-full items-center gap-2 px-4 py-2.5 text-[16px] hover:bg-[#f5f5f5] ${it.color || 'text-[#111]'} ${i > 0 && it.color ? 'border-t border-[#f0f0f0]' : ''}`} onClick={it.onClick}>{it.icon}{it.label}</button>)}
      </div>
    );
  }

  const viewerTouchStart = useRef(0);
  const Viewer = viewer && (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black" style={{ touchAction: 'none' }} onClick={() => setViewer(null)}
      onTouchStart={(e) => { viewerTouchStart.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - viewerTouchStart.current;
        if (Math.abs(dx) > 50) {
          if (dx < 0 && viewer.idx < viewer.urls.length - 1) setViewer({ ...viewer, idx: viewer.idx + 1 });
          else if (dx > 0 && viewer.idx > 0) setViewer({ ...viewer, idx: viewer.idx - 1 });
        }
      }}>
      <button className="absolute right-4 top-4 z-10"><X className="h-7 w-7 text-white" /></button>
      <img src={viewer.urls[viewer.idx]} alt="" className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
      {viewer.urls.length > 1 && <div className="absolute bottom-6 flex gap-1.5">{viewer.urls.map((_, i) => <div key={i} className={`h-2 w-2 rounded-full ${i === viewer.idx ? 'bg-white' : 'bg-white/40'}`} />)}</div>}
      {viewer.idx > 0 && <button className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2" onClick={(e) => { e.stopPropagation(); setViewer({ ...viewer, idx: viewer.idx - 1 }); }}><ChevronLeft className="h-6 w-6 text-white" /></button>}
      {viewer.idx < viewer.urls.length - 1 && <button className="absolute right-2 top-1/2 -translate-y-1/2 rotate-180 rounded-full bg-white/20 p-2" onClick={(e) => { e.stopPropagation(); setViewer({ ...viewer, idx: viewer.idx + 1 }); }}><ChevronLeft className="h-6 w-6 text-white" /></button>}
    </div>
  );

  // ═══════════════════ FEED VIEW ═══════════════════
  if (!detail) return (
    <div className="flex min-h-screen flex-col bg-white pb-24 md:pb-8">
      <div className="flex h-[52px] shrink-0 items-center justify-between px-4 border-b border-[#f0f0f0]">
        <span className="w-6" />
        <span className="text-[18px] font-extrabold tracking-tight text-[#111]">커뮤니티</span>
        <button onClick={() => { setShowSearch(!showSearch); setTimeout(() => searchRef.current?.focus(), 100); }}><Search className="h-[22px] w-[22px] text-[#111]" /></button>
      </div>
      {showSearch && (
        <div className="flex items-center gap-2 border-b border-[#f0f0f0] px-4 py-2">
          <Search className="h-4 w-4 shrink-0 text-[#999]" />
          <input ref={searchRef} className="h-[36px] flex-1 bg-transparent text-[16px] text-[#111] placeholder-[#999] outline-none" placeholder="게시물, 태그, 사용자 검색..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} autoFocus />
          {searchQuery && <button onClick={() => setSearchQuery('')} className="text-[14px] text-[#999]">✕</button>}
          <button onClick={() => { setShowSearch(false); setSearchQuery(''); }} className="text-[14px] text-[#999]">취소</button>
        </div>
      )}
      {!showSearch && (
        <div className="flex items-center gap-3 border-b border-[#f0f0f0] px-4 py-3 cursor-pointer" onClick={() => uid ? setShowCompose(true) : toast.error('로그인이 필요합니다')}>
          <Av name={myName} url={myAvatar} size={38} />
          <span className="flex-1 text-[16px] text-[#999]">새로운 소식이 있나요?</span>
        </div>
      )}

      {categories.length > 0 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-black/5 px-4 py-2">
          <button onClick={() => setFilterCatId(null)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${!filterCatId ? 'bg-black text-white' : 'text-black/40'}`}>전체</button>
          {categories.map(c => (
            <button key={c.id} onClick={() => setFilterCatId(filterCatId === c.id ? null : c.id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${filterCatId === c.id ? 'bg-black text-white' : 'text-black/40'}`}>{c.name}</button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-auto" onClick={() => setMenu(null)}>
        {loading && <div className="space-y-4 px-4 py-4">
          {[1,2,3].map(i => (
            <div key={i} className="flex gap-3 animate-pulse">
              <div className="h-[38px] w-[38px] shrink-0 rounded-full bg-black/5" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-24 rounded bg-black/5" />
                <div className="h-3 w-full rounded bg-black/5" />
                <div className="h-3 w-3/4 rounded bg-black/5" />
              </div>
            </div>
          ))}
        </div>}
        {!loading && posts.length === 0 && <p className="py-16 text-center text-[16px] text-[#999]">아직 게시물이 없습니다.<br />첫 번째 글을 작성해보세요!</p>}
        {posts.filter(p => !searchQuery || p.content.toLowerCase().includes(searchQuery.toLowerCase()) || p.author_name.toLowerCase().includes(searchQuery.toLowerCase())).map(p => (
          <div key={p.id} className="relative border-b border-[#f0f0f0] px-4 pt-3 pb-3 active:bg-[#f9f9f9]" onClick={() => openDetail(p)}>
            {p.repost_of && <div className="mb-1.5 flex items-center gap-1.5 pl-[50px] text-[13px] text-[#999]"><Repeat2 className="h-3.5 w-3.5" />{p.author_name}님이 리포스트</div>}
            <div className="flex gap-3">
              <div className="flex shrink-0 flex-col items-center">
                <div className="relative"><Av name={p.author_name} url={p.author_avatar} size={38} /></div>
                <div className="mt-2 w-[2px] flex-1 rounded-full bg-[#e8e8e8]" />
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[16px] font-bold text-[#111]">{p.author_name}</span>
                    {p.category_id && (() => { const cat = categories.find(c => c.id === p.category_id); return cat ? <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold text-black/50">{cat.name}</span> : null; })()}
                    <span className="text-[14px] text-[#999]">{timeAgo(p.created_at)}</span>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setMenu(menu === p.id ? null : p.id); }}><MoreHorizontal className="h-4 w-4 text-[#999]" /></button>
                </div>
                {menu === p.id && <Menu items={[
                  { icon: <Copy className="h-4 w-4" />, label: '복사', onClick: () => { navigator.clipboard.writeText(p.content); toast.success('복사됨'); setMenu(null); } },
                  { icon: <Send className="h-4 w-4" />, label: '공유', onClick: () => share(p) },
                  ...(p.author_profile_id === uid
                    ? [
                      { icon: <span className="text-[14px]">✏️</span>, label: '수정', onClick: () => openEdit(p) },
                      { icon: <Trash2 className="h-4 w-4" />, label: '삭제', color: 'text-red-500', onClick: () => delPost(p.id) },
                    ]
                    : [
                      { icon: <span className="text-[14px]">🚨</span>, label: '신고하기', color: 'text-orange-500', onClick: () => { setReportDialog({ postId: p.id, authorName: p.author_name }); setMenu(null); } },
                      { icon: <span className="text-[14px]">🚫</span>, label: `${p.author_name} 차단`, color: 'text-red-500', onClick: () => blockUser(p.author_profile_id, p.author_name) },
                    ]),
                ]} />}
                {p.content && <RenderContent text={p.content} truncate />}
                <Imgs urls={p.media_urls} postId={p.id} blurred={p.is_blurred} />
                {p.repost_of && (
                  <div className="mt-2 rounded-xl border border-[#e8e8e8] p-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <Av name={p.repost_of.author_name} url={p.repost_of.author_avatar} size={20} />
                      <span className="text-[13px] font-bold text-[#111]">{p.repost_of.author_name}</span>
                    </div>
                    <p className="mt-1 line-clamp-3 text-[14px] text-[#666]">{p.repost_of.content}</p>
                    {p.repost_of.media_urls?.length > 0 && <div className="mt-1.5 flex gap-1">{p.repost_of.media_urls.slice(0, 3).map((u, i) => <img key={i} src={u} alt="" className="h-[48px] w-[48px] rounded-lg object-cover" />)}</div>}
                  </div>
                )}
                <div className="mt-3"><Acts post={p} /></div>
              </div>
            </div>
          </div>
        ))}
        {!loading && posts.length > 0 && <button className="w-full py-4 text-center text-[14px] text-[#999]" onClick={loadPosts}>새로고침</button>}
      </div>

      {showCompose && (
        <div className="fixed inset-0 z-[90] flex flex-col bg-white" style={{ animation: 'su .3s ease-out' }}>
          <div className="flex h-[50px] shrink-0 items-center justify-between border-b border-[#e8e8e8] px-4">
            <button className="text-[16px] text-[#111]" onClick={() => { setShowCompose(false); composeImages.forEach(i => URL.revokeObjectURL(i.preview)); setComposeImages([]); }}>취소</button>
            <span className="text-[16px] font-bold text-[#111]">새 게시물</span>
            <span className="w-[32px]" />
          </div>
          <div className="bg-[#f0f2f5] px-4 py-2"><p className="text-[13px] text-[#65676b]">주제를 추가하여 관심 있는 다른 사람들과 소통해보세요.</p></div>
          <div className="flex-1 overflow-auto px-4 pt-4">
            <div className="flex gap-3">
              <div className="flex flex-col items-center"><Av name={myName} url={myAvatar} size={38} /><div className="mt-2 w-[2px] flex-1 rounded-full bg-[#e8e8e8]" /></div>
              <div className="flex-1 pb-4">
                <p className="text-[16px] font-bold text-[#111]">{myName || '나'}</p>
                {categories.length > 0 && (
                  <div className="mt-1 flex gap-1.5 overflow-x-auto">
                    {categories.map(c => (
                      <button key={c.id} type="button" onClick={() => setComposeCatId(composeCatId === c.id ? null : c.id)}
                        className={`shrink-0 rounded-full border px-3 py-1 text-[12px] font-bold transition-colors ${composeCatId === c.id ? 'border-black bg-black text-white' : 'border-black/15 text-black/50'}`}>{c.name}</button>
                    ))}
                  </div>
                )}
                <textarea className="mt-2 w-full resize-none bg-transparent text-[16px] leading-[1.4] text-[#111] placeholder-[#999] outline-none" placeholder="새로운 소식이 있나요?" rows={5} value={composeText} onChange={(e) => setComposeText(e.target.value)} autoFocus />
                {composeImages.length > 0 && (
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                    {composeImages.map((img, i) => (
                      <div key={i} className="relative shrink-0"><img src={img.preview} alt="" className="h-[160px] w-[120px] rounded-xl object-cover" /><button onClick={() => rmImg(i)} className="absolute right-1 top-1 flex h-[24px] w-[24px] items-center justify-center rounded-full bg-black/70"><X className="h-3.5 w-3.5 text-white" /></button></div>
                    ))}
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
                <div className="mt-2 flex items-center gap-3">
                  <button type="button" onClick={() => fileRef.current?.click()}><ImageIcon className="h-[20px] w-[20px] text-[#999]" /></button>
                  <button type="button" onClick={() => fileRef.current?.click()}><Camera className="h-[20px] w-[20px] text-[#999]" /></button>
                  {composeImages.length > 0 && (
                    <button type="button" onClick={() => setComposeBlur(!composeBlur)} className={`flex h-[26px] items-center gap-1 rounded-full border px-2.5 text-[12px] font-bold transition-colors ${composeBlur ? 'border-[#2979FF] bg-[#2979FF]/10 text-black' : 'border-[#ccc] text-[#999]'}`}>
                      🔒 블러
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-between border-t border-[#e8e8e8] px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
            <span className="text-[14px] text-[#999]">옵션</span>
            <button className={`rounded-2xl px-5 py-2 text-[16px] font-bold ${(composeText.trim() || composeImages.length > 0) ? 'bg-[#111] text-white' : 'bg-[#e8e8e8] text-[#bbb]'}`} disabled={(!composeText.trim() && composeImages.length === 0) || posting} onClick={doPost}>
              {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : '게시'}
            </button>
          </div>
        </div>
      )}
      {repostTarget && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40" onClick={() => setRepostTarget(null)}>
          <div className="w-full max-w-[500px] rounded-t-2xl bg-white px-5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-4" style={{ animation: 'su .25s ease-out' }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[17px] font-bold text-[#111]">리포스트</span>
              <button onClick={() => setRepostTarget(null)} className="text-[16px] text-[#999]">✕</button>
            </div>
            <div className="mb-3 rounded-xl border border-[#e8e8e8] p-3">
              <div className="flex items-center gap-2">
                <Av name={repostTarget.author_name} url={repostTarget.author_avatar} size={24} />
                <span className="text-[14px] font-bold text-[#111]">{repostTarget.author_name}</span>
              </div>
              <p className="mt-1.5 line-clamp-3 text-[14px] text-[#666]">{repostTarget.content}</p>
              {repostTarget.media_urls.length > 0 && <div className="mt-1.5 flex gap-1">{repostTarget.media_urls.slice(0, 2).map((u, i) => <img key={i} src={u} alt="" className="h-[48px] w-[48px] rounded-lg object-cover" />)}</div>}
            </div>
            <textarea className="w-full resize-none rounded-xl border border-[#e8e8e8] p-3 text-[16px] text-[#111] placeholder-[#999] outline-none focus:border-[#111]" rows={3} placeholder="내 생각을 추가해보세요..." value={repostText} onChange={(e) => setRepostText(e.target.value)} autoFocus />
            <button className="mt-3 h-[46px] w-full rounded-xl bg-[#111] text-[16px] font-bold text-white active:bg-[#333]" onClick={doRepost}>리포스트</button>
          </div>
        </div>
      )}
      {editPost && (
        <div className="fixed inset-0 z-[90] flex flex-col bg-white" style={{ animation: 'su .3s ease-out' }}>
          <div className="flex h-[50px] shrink-0 items-center justify-between border-b border-[#e8e8e8] px-4">
            <button className="text-[16px] text-[#111]" onClick={() => setEditPost(null)}>취소</button>
            <span className="text-[16px] font-bold text-[#111]">게시물 수정</span>
            <button className={`text-[16px] font-bold ${editText.trim() ? 'text-black' : 'text-[#ccc]'}`} disabled={!editText.trim()} onClick={saveEdit}>완료</button>
          </div>
          <div className="flex-1 overflow-auto px-4 pt-4">
            <div className="flex gap-3">
              <Av name={myName} url={myAvatar} size={38} />
              <div className="flex-1">
                <p className="text-[16px] font-bold text-[#111]">{myName}</p>
                <textarea className="mt-1 w-full resize-none bg-transparent text-[16px] leading-[1.4] text-[#111] placeholder-[#999] outline-none" rows={8} value={editText} onChange={(e) => setEditText(e.target.value)} autoFocus />
              </div>
            </div>
          </div>
        </div>
      )}
      {reportDialog && <ReportDialog />}
      {Viewer}
      <style>{`@keyframes su { from { transform: translateY(100%); } to { transform: translateY(0); } }
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
    </div>
  );

  // ═══════════════════ DETAIL VIEW ═══════════════════
  function ReportDialog() {
    if (!reportDialog) return null;
    return (
      <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50" onClick={() => setReportDialog(null)}>
        <div className="mx-4 w-full max-w-[360px] rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h3 className="text-[18px] font-bold text-[#111]">게시물 신고</h3>
          <p className="mt-1 text-[14px] text-[#999]">{reportDialog.authorName}의 게시물</p>
          <div className="mt-4 space-y-2">
            {['스팸', '혐오 발언', '괴롭힘', '허위 정보', '폭력적 콘텐츠', '기타'].map((r) => (
              <button key={r} className={`w-full rounded-lg border px-4 py-2.5 text-left text-[16px] ${reportReason === r ? 'border-[#2979FF] bg-[#2979FF]/5 text-black font-bold' : 'border-[#e8e8e8] text-[#111]'}`}
                onClick={() => setReportReason(r)}>{r}</button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button className="flex-1 rounded-lg border border-[#e8e8e8] py-2.5 text-[16px] text-[#999]" onClick={() => setReportDialog(null)}>취소</button>
            <button className={`flex-1 rounded-lg py-2.5 text-[16px] font-bold text-white ${reportReason ? 'bg-red-500' : 'bg-[#ccc]'}`} disabled={!reportReason} onClick={() => reportPost(reportDialog.postId, reportReason)}>신고</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-white">
      <div className="flex h-[48px] shrink-0 items-center border-b border-[#f0f0f0] px-4">
        <button onClick={() => { setDetail(null); setReplyTo(null); setMenu(null); }} className="mr-3"><ChevronLeft className="h-6 w-6 text-black" /></button>
        <div className="flex-1 text-center"><p className="text-[16px] font-bold text-black">게시물</p><p className="text-[12px] text-[#999]">조회 {(detail.view_count || 0).toLocaleString()}회</p></div>
        <button onClick={() => setMenu(menu ? null : detail.id)}><MoreHorizontal className="h-5 w-5 text-[#111]" /></button>
      </div>

      {menu === detail.id && <div className="relative"><Menu items={[
        { icon: <Copy className="h-4 w-4" />, label: '복사', onClick: () => { navigator.clipboard.writeText(detail.content); toast.success('복사됨'); setMenu(null); } },
        { icon: <Send className="h-4 w-4" />, label: '공유', onClick: () => share(detail) },
        ...(detail.author_profile_id === uid
          ? [
            { icon: <span className="text-[14px]">✏️</span>, label: '수정', onClick: () => openEdit(detail) },
            { icon: <Trash2 className="h-4 w-4" />, label: '삭제', color: 'text-red-500', onClick: () => delPost(detail.id) },
          ]
          : [
            { icon: <span className="text-[14px]">🚨</span>, label: '신고하기', color: 'text-orange-500', onClick: () => { setReportDialog({ postId: detail.id, authorName: detail.author_name }); setMenu(null); } },
            { icon: <span className="text-[14px]">🚫</span>, label: `${detail.author_name} 차단`, color: 'text-red-500', onClick: () => blockUser(detail.author_profile_id, detail.author_name) },
          ]),
      ]} /></div>}

      <div className="flex-1 overflow-auto" onClick={() => { setMenu(null); setCmtMenu(null); }}>
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <Av name={detail.author_name} url={detail.author_avatar} size={40} />
            <div className="flex flex-1 items-center justify-between">
              <div className="flex items-baseline gap-1.5"><span className="text-[16px] font-bold text-[#111]">{detail.author_name}</span><span className="text-[14px] text-[#999]">{timeAgo(detail.created_at)}</span></div>
            </div>
          </div>
          <div className="mt-3"><RenderContent text={detail.content} /></div>
          <Imgs urls={detail.media_urls} postId={detail.id} blurred={detail.is_blurred} />
          <div className="mt-3"><Acts post={detail} s={20} /></div>
        </div>

        <div className="flex items-center justify-between border-y border-[#f0f0f0] px-4 py-2.5">
          <button className="text-[14px] font-bold text-[#111]" onClick={() => setCmtSort(cmtSort === 'popular' ? 'latest' : 'popular')}>
            {cmtSort === 'popular' ? '인기순' : '최신순'} <span className="text-[#999]">∨</span>
          </button>
          <span className="text-[13px] text-[#999]">{comments.length}개 댓글</span>
        </div>

        {loadingCmt && <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-[#ccc]" /></div>}
        {[...comments].sort((a, b) => cmtSort === 'latest' ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime() : (b.replies?.length || 0) - (a.replies?.length || 0)).map(c => (
          <div key={c.id} className="relative border-b border-[#f0f0f0] px-4 py-3">
            <div className="flex gap-3">
              <div className="flex shrink-0 flex-col items-center">
                <Av name={c.author_name} url={c.author_avatar} size={34} />
                {(c.replies && c.replies.length > 0) && <div className="mt-2 w-[2px] flex-1 rounded-full bg-[#e8e8e8]" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-1.5"><span className="text-[14px] font-bold text-[#111]">{c.author_name}</span><span className="text-[13px] text-[#999]">{timeAgo(c.created_at)}</span></div>
                  <button onClick={(e) => { e.stopPropagation(); setCmtMenu(cmtMenu === c.id ? null : c.id); }}><MoreHorizontal className="h-4 w-4 text-[#999]" /></button>
                </div>
                {cmtMenu === c.id && <Menu items={[
                  { icon: <Copy className="h-4 w-4" />, label: '복사', onClick: () => { navigator.clipboard.writeText(c.content); toast.success('복사됨'); setCmtMenu(null); } },
                  { icon: <MessageCircle className="h-4 w-4" />, label: '답글', onClick: () => { doReply(c); setCmtMenu(null); } },
                  ...(c.author_profile_id === uid
                    ? [{ icon: <Trash2 className="h-4 w-4" />, label: '삭제', color: 'text-red-500', onClick: () => delComment(c.id) }]
                    : [
                      { icon: <span className="text-[14px]">🚨</span>, label: '신고', color: 'text-orange-500', onClick: () => { if (detail) { setReportDialog({ postId: detail.id, authorName: c.author_name }); setCmtMenu(null); } } },
                      { icon: <span className="text-[14px]">🚫</span>, label: `${c.author_name} 차단`, color: 'text-red-500', onClick: () => { blockUser(c.author_profile_id, c.author_name); setCmtMenu(null); } },
                    ]),
                ]} />}
                {c.content && <p className="mt-0.5 whitespace-pre-wrap break-words text-[16px] leading-[1.4] text-[#111]">{c.content}</p>}
                {c.image_url && <img src={c.image_url} alt="" className="mt-1.5 max-h-[200px] rounded-xl object-cover cursor-pointer" onClick={() => setViewer({ urls: [c.image_url!], idx: 0 })} />}
                <div className="mt-2 flex items-center gap-[18px]">
                  <Heart className="h-4 w-4 text-[#111]" />
                  <button onClick={() => doReply(c)}><MessageCircle className="h-4 w-4 text-[#111]" /></button>
                  <Repeat2 className="h-4 w-4 text-[#111]" />
                  <Send className="h-3.5 w-3.5 text-[#111]" />
                </div>
                {c.replies && c.replies.length > 0 && (
                  <div className="mt-3 space-y-2.5 border-l-2 border-[#e8e8e8] pl-3">
                    {c.replies.map(r => (
                      <div key={r.id} className="flex gap-2.5">
                        <Av name={r.author_name} url={r.author_avatar} size={24} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-1.5"><span className="text-[13px] font-bold text-[#111]">{r.author_name}</span><span className="text-[12px] text-[#999]">{timeAgo(r.created_at)}</span></div>
                          <p className="mt-0.5 text-[15px] text-[#111]">{r.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {!loadingCmt && comments.length === 0 && <p className="py-10 text-center text-[16px] text-[#999]">아직 댓글이 없습니다</p>}
      </div>

      {replyTo && (
        <div className="flex items-center justify-between border-t border-[#e8e8e8] bg-[#f5f5f5] px-4 py-1.5">
          <span className="text-[14px] text-[#999]">{replyTo.author_name}님에게 답글</span>
          <button onClick={() => { setReplyTo(null); setCmtText(''); }} className="text-[14px] font-bold text-[#111]">취소</button>
        </div>
      )}
      {cmtImage && (
        <div className="flex items-center gap-2 border-t border-[#e8e8e8] bg-[#f5f5f5] px-4 py-2">
          <img src={cmtImage.preview} alt="" className="h-[50px] w-[50px] rounded-lg object-cover" />
          <span className="flex-1 text-[13px] text-[#999]">이미지 첨부됨</span>
          <button onClick={() => { URL.revokeObjectURL(cmtImage.preview); setCmtImage(null); }} className="text-[14px] font-bold text-red-500">삭제</button>
        </div>
      )}
      <input ref={cmtFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) { setCmtImage({ file: e.target.files[0], preview: URL.createObjectURL(e.target.files[0]) }); e.target.value = ''; } }} />
      <div className="flex shrink-0 items-center gap-2.5 border-t border-[#e8e8e8] px-4 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))]">
        <Av name={myName} url={myAvatar} size={30} />
        <input ref={cmtRef} className="h-[40px] flex-1 rounded-full border border-[#ddd] bg-white px-4 text-[16px] text-[#111] placeholder-[#999] outline-none focus:border-[#111]"
          placeholder={replyTo ? `${replyTo.author_name}님에게 답글...` : '댓글 달기...'} value={cmtText} onChange={(e) => setCmtText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); doCmt(); } }} />
        {(cmtText.trim() || cmtImage) ? <button onClick={doCmt} className="text-[16px] font-bold text-black">게시</button>
          : <button type="button" onClick={() => cmtFileRef.current?.click()}><ImageIcon className="h-5 w-5 text-[#999]" /></button>}
      </div>
      {reportDialog && <ReportDialog />}
      {Viewer}
    </div>
  );
}
