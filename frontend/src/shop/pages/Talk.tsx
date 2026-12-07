// 포켓톡: 방문 후기·자유 이야기 (커뮤니티 API 재사용)
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { IconCamera, IconClose, IconEditSquare, IconEye, IconHeart, IconHeartFill, IconTalk } from '../icons';
import { Chip, Empty, PageHeader, Skeleton } from '../ui';

type Post = {
  id: string; author_name: string; author_avatar: string | null; content: string; media_urls: string[];
  like_count: number; comment_count: number; view_count: number; category_id: string | null; created_at: string;
  liked_by_me: boolean; author_profile_id: string;
};
type Cat = { id: string; name: string };

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return '방금';
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
  return new Date(iso).toLocaleDateString('ko-KR');
}

function Avatar({ name, src }: { name: string; src: string | null }) {
  if (src) return <img src={src} alt="" className="w-9 h-9 rounded-full object-cover" />;
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return <span className="w-9 h-9 rounded-full flex items-center justify-center text-white text-[14px] font-bold" style={{ background: `hsl(${hue} 55% 62%)` }}>{name.slice(0, 1)}</span>;
}

function Comments({ postId, onAdded }: { postId: string; onAdded: () => void }) {
  const { user } = useAuth();
  const [list, setList] = useState<any[] | null>(null);
  const [text, setText] = useState('');
  const load = () => api.get(`/community/posts/${postId}/comments`).then(r => setList(r.data.comments)).catch(() => setList([]));
  useEffect(() => { load(); }, [postId]); // eslint-disable-line react-hooks/exhaustive-deps
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await api.post(`/community/posts/${postId}/comments`, { content: text.trim() });
    setText(''); load(); onAdded();
  }
  return (
    <div className="mt-3 rounded-xl bg-[#F6F7F9] p-3">
      {list === null ? <p className="text-[13px] text-[#9AA0A8]">불러오는 중…</p> : list.length ? list.map(c => (
        <div key={c.id} className="py-1.5 text-[14px]"><b className="mr-1.5 text-[#333]">{c.author_name}</b><span className="text-[#444]">{c.content}</span>
          <span className="ml-1.5 text-[11.5px] text-[#9AA0A8]">{ago(c.created_at)}</span></div>
      )) : <p className="text-[13px] text-[#9AA0A8]">첫 댓글을 남겨 보세요</p>}
      {user ? (
        <form onSubmit={send} className="mt-2 flex gap-2">
          <input value={text} onChange={e => setText(e.target.value.slice(0, 300))} placeholder="댓글 달기" className="flex-1 h-10 rounded-lg bg-white px-3 text-[16px] outline-none" />
          <button disabled={!text.trim()} className="h-10 px-3.5 rounded-lg bg-[var(--pa-red)] text-white text-[14px] font-semibold disabled:bg-[#D9DCE1]">등록</button>
        </form>
      ) : <Link to="/login" className="mt-2 block text-[13px] text-[var(--pa-red)]">로그인하고 댓글 달기</Link>}
    </div>
  );
}

function PostCard({ p, cat }: { p: Post; cat?: string }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [liked, setLiked] = useState(p.liked_by_me);
  const [likes, setLikes] = useState(p.like_count);
  const [comments, setComments] = useState(p.comment_count);
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const long = p.content.length > 140;
  async function like() {
    if (!user) { nav('/login', { state: { from: '/talk' } }); return; }
    const next = !liked;
    setLiked(next); setLikes(n => n + (next ? 1 : -1));
    try { await (next ? api.post(`/community/posts/${p.id}/like`) : api.delete(`/community/posts/${p.id}/like`)); }
    catch { setLiked(!next); setLikes(n => n + (next ? -1 : 1)); }
  }
  return (
    <article className="bg-white px-4 py-4 border-b border-[#F0F1F4]">
      <div className="flex items-center gap-2.5">
        <Avatar name={p.author_name} src={p.author_avatar} />
        <div className="flex-1 min-w-0">
          <p className="text-[14.5px] font-semibold text-[#222] truncate">{p.author_name}</p>
          <p className="text-[12px] text-[#9AA0A8]">{cat && <span className="mr-1 text-[var(--pa-blue)]">{cat}</span>}{ago(p.created_at)}</p>
        </div>
      </div>
      <p className="mt-2.5 text-[15px] leading-[1.6] text-[#333] whitespace-pre-line break-words">
        {long && !more ? `${p.content.slice(0, 140)}…` : p.content}
        {long && !more && <button onClick={() => setMore(true)} className="ml-1 text-[#8B8F98]">더보기</button>}
      </p>
      {!!p.media_urls.length && (
        <div className={`mt-3 grid gap-1 rounded-xl overflow-hidden ${p.media_urls.length > 1 ? 'grid-cols-2' : ''}`}>
          {p.media_urls.slice(0, 4).map(u => <img key={u} src={u} alt="" className="w-full aspect-[4/3] object-cover bg-[#F2F3F6]" loading="lazy" />)}
        </div>
      )}
      <div className="mt-3 flex items-center gap-4 text-[13.5px] text-[#6B7280]">
        <button onClick={like} className={`flex items-center gap-1 ${liked ? 'text-[var(--pa-red)]' : ''}`}>{liked ? <IconHeartFill size={19} /> : <IconHeart size={19} />}{likes}</button>
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-1"><IconTalk size={19} />{comments}</button>
        <span className="flex items-center gap-1 ml-auto text-[#9AA0A8]"><IconEye size={17} />{p.view_count}</span>
      </div>
      {open && <Comments postId={p.id} onAdded={() => setComments(n => n + 1)} />}
    </article>
  );
}

export default function Talk() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [cat, setCat] = useState('');
  const [posts, setPosts] = useState<Post[] | null>(null);
  useEffect(() => { api.get('/community/categories').then(r => setCats(r.data.categories)).catch(() => {}); }, []);
  useEffect(() => {
    setPosts(null);
    api.get(`/community/posts${cat ? `?categoryId=${cat}` : ''}`).then(r => setPosts(r.data.posts)).catch(() => setPosts([]));
  }, [cat]);
  const name = (id: string | null) => cats.find(c => c.id === id)?.name;
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 bg-white">
        <div className="h-[56px] px-4 flex items-center justify-between">
          <h1 className="text-[20px] font-bold">포켓톡</h1>
          <Link to="/talk/write" className="flex items-center gap-1 h-9 px-3 rounded-full bg-[#F2F3F6] text-[14px] font-semibold"><IconEditSquare size={18} />글쓰기</Link>
        </div>
        {!!cats.length && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-2.5 border-b border-[#F0F1F4]">
            <Chip active={!cat} onClick={() => setCat('')}>전체</Chip>
            {cats.map(c => <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Chip>)}
          </div>
        )}
      </header>
      {posts === null ? <div className="p-4 space-y-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-32" />)}</div>
        : posts.length ? posts.map(p => <PostCard key={p.id} p={p} cat={cat ? undefined : name(p.category_id)} />)
          : <Empty icon={<IconTalk size={28} />} title="아직 글이 없어요" desc="다녀온 샵 이야기를 처음으로 남겨 보세요" action={<Link to="/talk/write" className="h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white font-semibold flex items-center">글쓰기</Link>} />}
    </div>
  );
}

export function TalkWrite() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [cats, setCats] = useState<Cat[]>([]);
  const [cat, setCat] = useState('');
  const [text, setText] = useState('');
  const [media, setMedia] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { api.get('/community/categories').then(r => setCats(r.data.categories)).catch(() => {}); }, []);
  useEffect(() => { if (!loading && !user) nav('/login', { replace: true, state: { from: '/talk/write' } }); }, [loading, user, nav]);

  async function addImage(f: File) {
    if (!f.type.startsWith('image/')) return;
    setBusy(true); setErr('');
    try {
      const fd = new FormData(); fd.append('image', f);
      const r = await api.post('/community/upload', fd);
      setMedia(m => [...m, r.data.url].slice(0, 4));
    } catch (e: any) { setErr(e?.response?.data?.error || '사진을 올리지 못했어요'); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setErr('');
    try { await api.post('/community/posts', { content: text.trim(), media_urls: media, category_id: cat || undefined }); nav('/talk', { replace: true }); }
    catch (e: any) { setErr(e?.response?.data?.error || '올리지 못했어요'); setBusy(false); }
  }
  return (
    <div className="min-h-screen bg-white">
      <PageHeader title="글쓰기" right={<button disabled={busy || text.trim().length < 2} onClick={save} className="pr-3 text-[15px] font-bold text-[var(--pa-red)] disabled:text-[#C4C8CF]">올리기</button>} />
      {!!cats.length && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-3">
          {cats.map(c => <Chip key={c.id} active={cat === c.id} onClick={() => setCat(cat === c.id ? '' : c.id)}>{c.name}</Chip>)}
        </div>
      )}
      <textarea value={text} onChange={e => setText(e.target.value.slice(0, 2000))} rows={10} autoFocus
        placeholder={'다녀온 샵 이야기, 궁금한 점을 자유롭게 남겨 주세요.\n욕설·전화번호·홍보 글은 지워질 수 있어요.'}
        className="w-full px-4 py-2 text-[16px] leading-[1.6] outline-none resize-none placeholder:text-[#B0B4BC]" />
      <div className="px-4 flex flex-wrap gap-2">
        {media.map(u => (
          <div key={u} className="relative w-[76px] h-[76px]">
            <img src={u} alt="" className="w-full h-full rounded-xl object-cover" />
            <button onClick={() => setMedia(m => m.filter(x => x !== u))} className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#2B2F36] text-white flex items-center justify-center" aria-label="사진 빼기"><IconClose size={14} /></button>
          </div>
        ))}
        {media.length < 4 && (
          <button onClick={() => file.current?.click()} disabled={busy} className="w-[76px] h-[76px] rounded-xl border border-dashed border-[#D9DCE1] flex flex-col items-center justify-center text-[#8B8F98] text-[12px]">
            <IconCamera size={22} />{media.length}/4
          </button>
        )}
        <input ref={file} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }} />
      </div>
      <p className="px-4 mt-2 text-right text-[12px] text-[#9AA0A8]">{text.length}/2000</p>
      {err && <p className="px-4 text-[13.5px] text-[var(--pa-red)]">{err}</p>}
    </div>
  );
}
