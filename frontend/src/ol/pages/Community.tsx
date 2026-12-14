// 커뮤니티: ViP 커뮤니티 / 자유 커뮤니티 → 말머리 탭 → 글 목록 → 상세(댓글) → 글쓰기
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import * as Ic from '../icons';
import { ago, Empty, errMsg, LoginNeeded, OlHeader, VipBadge } from '../ui';

type Board = 'VIP' | 'FREE';
const TAGS: Record<Board, string[]> = {
  VIP: ['업장후기', '의전·예약', '멤버십', '제휴소식'],
  FREE: ['자유', '질문', '정보', '업장후기'],
};

interface Post {
  id: string; board: Board; tag: string | null; title: string; is_notice: boolean; content: string; media_urls: string[];
  like_count: number; comment_count: number; view_count: number; author_name: string; author_tier: string | null;
  created_at: string; liked_by_me: boolean; is_mine?: boolean;
}

function useCanVip() {
  const { user } = useAuth();
  // 월 500만·연 6,000만 원 이상 유료 멤버십만(서버 canSeeVip 와 같은 규칙). 부장(사업자)·일반 고객 X
  const u = user as (typeof user & { membershipTier?: string | null; membershipUntil?: string | null }) | null;
  if (!u) return false;
  if (u.role === 'ADMIN') return true;
  return ['GOLD', 'BLACK', 'SIGNATURE'].includes(u.membershipTier ?? '') && (!u.membershipUntil || new Date(u.membershipUntil) > new Date());
}

export default function Community() {
  const [sp, setSp] = useSearchParams();
  const board: Board = sp.get('board') === 'FREE' ? 'FREE' : 'VIP';
  const tag = sp.get('tag') ?? '';
  const [sort, setSort] = useState<'latest' | 'popular'>('latest');
  const [data, setData] = useState<{ total: number; posts: Post[] } | null>(null);
  const [locked, setLocked] = useState(false);
  const canVip = useCanVip();
  const nav = useNavigate();

  useEffect(() => {
    setData(null); setLocked(false);
    const q = new URLSearchParams({ board, sort });
    if (tag) q.set('tag', tag);
    api.get(`/community/posts?${q}`)
      .then(r => setData({ total: r.data.total ?? r.data.posts.length, posts: r.data.posts }))
      .catch(e => { if (e?.response?.status === 403) setLocked(true); setData({ total: 0, posts: [] }); });
  }, [board, tag, sort]);

  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k === 'board') n.delete('tag'); setSp(n, { replace: true }); };

  return (
    <div>
      <OlHeader />
      <section className="px-5 pt-7">
        <p className="ol-serif text-[12px] tracking-[.34em] text-[var(--ol-gold)]">COMMUNITY</p>
        <h1 className="mt-1.5 ol-serif-kr text-[25px] font-semibold">커뮤니티</h1>
        <p className="mt-1 text-[13px] text-[var(--ol-sub)]">회원들만의 리얼한 정보와 소통 공간</p>
      </section>
      <div className="mx-4 mt-5 grid grid-cols-2 gap-2">
        {([['VIP', 'ViP 커뮤니티', Ic.Crown], ['FREE', '자유 커뮤니티', Ic.ChatPlain]] as const).map(([k, l, Icon]) => (
          <button key={k} onClick={() => set('board', k)}
            className={`h-[44px] rounded-[4px] text-[14px] font-semibold flex items-center justify-center gap-1.5 transition ${board === k ? 'bg-[rgba(216,183,126,.08)] text-[var(--ol-gold)] border border-[rgba(216,183,126,.6)]' : 'text-[var(--ol-mute)]'}`}>
            <Icon size={17} />{l}
          </button>
        ))}
      </div>
      <div className="sticky top-[60px] z-30 mt-3 bg-[#09090b]/95 backdrop-blur-md border-b border-[var(--ol-line2)] px-4 flex gap-5 ol-scroll-x">
        {['', ...TAGS[board]].map(t => (
          <button key={t || 'all'} onClick={() => set('tag', t)} className={`relative flex-shrink-0 h-[46px] text-[14px] ${tag === t ? 'text-[var(--ol-gold)] font-semibold ol-tab-on' : 'text-[var(--ol-mute)]'}`}>{t || '전체'}</button>
        ))}
      </div>

      {locked ? (
        <div className="px-6 py-14 text-center">
          <div className="mx-auto w-16 h-16 ol-tile-r border border-[var(--ol-gold)] flex items-center justify-center text-[var(--ol-gold)]"><Ic.Lock size={28} /></div>
          <p className="mt-5 ol-serif-kr text-[18px] font-semibold">ViP 회원 전용 공간입니다</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ol-sub)]">월 500만 원 · 연 6,000만 원 이상<br />멤버십 회원만 보고 쓸 수 있어요.</p>
          <div className="mt-6 mx-auto grid grid-cols-2 gap-2 max-w-[320px]">
            <Link to="/vip/apply/GOLD" className="h-[46px] ol-btn-gold text-[14px] flex items-center justify-center">멤버십 신청</Link>
            <button onClick={() => set('board', 'FREE')} className="h-[46px] ol-btn-line text-[14px]">자유 커뮤니티</button>
          </div>
        </div>
      ) : (
        <>
          <div className="px-4 pt-3 flex items-center justify-between">
            <p className="text-[13px] text-[var(--ol-sub)]">전체 게시글 <b className="text-[var(--ol-gold)]">{(data?.total ?? 0).toLocaleString()}</b></p>
            <button onClick={() => setSort(s => (s === 'latest' ? 'popular' : 'latest'))} className="text-[13px] text-[var(--ol-sub)] flex items-center gap-0.5">{sort === 'latest' ? '최신순' : '인기순'}<Ic.Down size={15} /></button>
          </div>
          <ul className="px-4 pb-24">
            {data == null ? [0, 1, 2, 3].map(i => <li key={i} className="h-[74px] my-2 rounded-[4px] bg-[#141417] animate-pulse" />)
              : data.posts.length === 0 ? <Empty text="아직 글이 없어요" sub="첫 글을 남겨 보세요" />
              : data.posts.map(p => (
                <li key={p.id}>
                  <Link to={`/community/${p.id}`} className="block py-4 border-b border-[var(--ol-line2)]">
                    <div className="flex items-start gap-2">
                      {p.is_notice && <span className="mt-0.5 flex-shrink-0 h-[20px] px-1.5 rounded-[4px] bg-[var(--ol-gold)] text-black text-[11px] font-bold flex items-center">공지</span>}
                      <p className={`flex-1 text-[15px] leading-snug line-clamp-2 ${p.is_notice ? 'font-semibold text-[var(--ol-gold3)]' : 'text-[var(--ol-text)]'}`}>{p.title || p.content.slice(0, 40)}</p>
                      {p.comment_count > 0 && <span className="text-[13px] text-[var(--ol-gold)] flex-shrink-0">[{p.comment_count}]</span>}
                      {p.media_urls.length > 0 && <img src={p.media_urls[0]} alt="" className="w-[46px] h-[46px] rounded-[4px] object-cover flex-shrink-0" />}
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-[12px] text-[var(--ol-mute)]">
                      {p.tag && <span className="h-[20px] px-1.5 rounded-[4px] border border-[var(--ol-line)] text-[var(--ol-gold)] text-[11px] flex items-center">{p.tag}</span>}
                      <span className="flex items-center gap-1 text-[var(--ol-sub)]">{p.author_name}{p.author_tier && <VipBadge tier={p.author_tier} />}</span>
                      <span>· {ago(p.created_at)}</span>
                      <span className="ml-auto flex items-center gap-1"><Ic.Eye size={14} />{p.view_count.toLocaleString()}</span>
                    </div>
                  </Link>
                </li>
              ))}
          </ul>
        </>
      )}
      {!locked && (board === 'FREE' || canVip) && (
        <button onClick={() => nav(`/community/write?board=${board}${tag ? `&tag=${encodeURIComponent(tag)}` : ''}`)}
          className="fixed z-40 bottom-[calc(88px+env(safe-area-inset-bottom))] right-[max(16px,calc(50vw_-_224px))] w-[56px] h-[56px] rounded-[4px] ol-btn-gold flex items-center justify-center " aria-label="글쓰기">
          <Ic.Pencil size={24} />
        </button>
      )}
    </div>
  );
}

interface Comment { id: string; author_name: string; content: string; created_at: string; author_profile_id: string }

export function CommunityPost() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [p, setP] = useState<Post | null>(null);
  const [err, setErr] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);

  const loadComments = () => api.get(`/community/posts/${id}/comments`).then(r => setComments(r.data.comments)).catch(() => {});
  useEffect(() => {
    api.get(`/community/posts/${id}`).then(r => { setP(r.data); setLiked(r.data.liked_by_me); setLikes(r.data.like_count); loadComments(); })
      .catch(e => setErr(errMsg(e, '글을 찾을 수 없어요')));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function like() {
    if (!user) { nav('/login'); return; }
    const on = !liked; setLiked(on); setLikes(n => n + (on ? 1 : -1));
    try { if (on) await api.post(`/community/posts/${id}/like`); else await api.delete(`/community/posts/${id}/like`); }
    catch { setLiked(!on); setLikes(n => n + (on ? -1 : 1)); }
  }
  async function send() {
    if (!user) { nav('/login'); return; }
    const c = text.trim(); if (!c) return;
    try { await api.post(`/community/posts/${id}/comments`, { content: c }); setText(''); loadComments(); }
    catch (e) { setErr(errMsg(e)); }
  }
  async function remove() {
    if (!confirm('이 글을 지울까요?')) return;
    await api.delete(`/community/posts/${id}`).catch(() => {});
    nav(-1);
  }

  if (err && !p) return <div><OlHeader back title="커뮤니티" /><Empty text={err} action={<Link to="/community" className="h-[44px] px-6 ol-btn-line text-[14px] inline-flex items-center">목록으로</Link>} /></div>;
  if (!p) return <div><OlHeader back title="" /><div className="m-5 h-[200px] rounded-[4px] bg-[#141417] animate-pulse" /></div>;

  return (
    <div className="pb-[calc(84px+env(safe-area-inset-bottom))]">
      <OlHeader back title={p.board === 'VIP' ? 'ViP 커뮤니티' : '자유 커뮤니티'} right={p.is_mine ? <button onClick={remove} className="text-[13px] text-[var(--ol-mute)]">삭제</button> : <span />} />
      <article className="px-5 pt-5">
        <div className="flex items-center gap-2">
          {p.is_notice && <span className="h-[20px] px-1.5 rounded-[4px] bg-[var(--ol-gold)] text-black text-[11px] font-bold flex items-center">공지</span>}
          {p.tag && <span className="h-[20px] px-1.5 rounded-[4px] border border-[var(--ol-line)] text-[var(--ol-gold)] text-[11px] flex items-center">{p.tag}</span>}
        </div>
        <h1 className="mt-2.5 ol-serif-kr text-[21px] font-semibold leading-snug">{p.title}</h1>
        <div className="mt-3 pb-4 border-b border-[var(--ol-line2)] flex items-center gap-2 text-[12.5px] text-[var(--ol-mute)]">
          <span className="flex items-center gap-1 text-[var(--ol-sub)]">{p.author_name}{p.author_tier && <VipBadge tier={p.author_tier} />}</span>
          <span>· {ago(p.created_at)}</span>
          <span className="ml-auto flex items-center gap-1"><Ic.Eye size={14} />{p.view_count.toLocaleString()}</span>
        </div>
        <p className="mt-5 text-[15px] leading-[1.8] text-[#e3ddd2] whitespace-pre-line break-words">{p.content}</p>
        {p.media_urls.map(u => <img key={u} src={u} alt="" className="mt-4 w-full rounded-[4px]" />)}
        <div className="mt-8 flex justify-center">
          <button onClick={like} className={`h-[42px] px-5 rounded-[4px] border flex items-center gap-1.5 text-[14px] ${liked ? 'border-[var(--ol-gold)] text-[var(--ol-gold)] bg-[var(--ol-gold)]/10' : 'border-[var(--ol-line2)] text-[var(--ol-sub)]'}`}>
            <Ic.Heart size={18} />공감 {likes}
          </button>
        </div>
      </article>
      <section className="mt-8 px-5 border-t border-[var(--ol-line2)]">
        <p className="pt-4 text-[14px] font-semibold">댓글 <span className="text-[var(--ol-gold)]">{comments.length}</span></p>
        <ul>
          {comments.map(c => (
            <li key={c.id} className="py-3.5 border-b border-[var(--ol-line2)] last:border-0">
              <p className="text-[13px] text-[var(--ol-sub)]">{c.author_name} <span className="text-[var(--ol-mute)]">· {ago(c.created_at)}</span></p>
              <p className="mt-1 text-[14.5px] leading-relaxed whitespace-pre-line">{c.content}</p>
            </li>
          ))}
          {comments.length === 0 && <li className="py-8 text-center text-[13px] text-[var(--ol-mute)]">첫 댓글을 남겨 보세요</li>}
        </ul>
      </section>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-[#0b0b0d]/95 backdrop-blur-md border-t border-[var(--ol-line2)] px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] flex gap-2">
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) send(); }}
          placeholder={user ? '댓글을 남겨 주세요' : '로그인 후 댓글을 쓸 수 있어요'} maxLength={1000} className="ol-input !h-[46px] flex-1" />
        <button onClick={send} className="h-[46px] px-4 ol-btn-gold text-[14px]">등록</button>
      </div>
    </div>
  );
}

export function CommunityWrite() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const board: Board = sp.get('board') === 'VIP' ? 'VIP' : 'FREE';
  const [tag, setTag] = useState(sp.get('tag') || TAGS[board][0]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imgs, setImgs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!user) return <div><OlHeader back title="글쓰기" /><LoginNeeded /></div>;

  async function upload(f: File) {
    const fd = new FormData(); fd.append('image', f);
    try { const r = await api.post('/community/upload', fd); setImgs(a => [...a, r.data.url].slice(0, 4)); }
    catch (e) { setErr(errMsg(e, '사진을 올리지 못했어요')); }
  }
  async function submit() {
    setErr('');
    if (!title.trim()) { setErr('제목을 적어 주세요'); return; }
    if (content.trim().length < 5) { setErr('내용을 5자 이상 적어 주세요'); return; }
    setBusy(true);
    try { const r = await api.post('/community/posts', { board, tag, title, content, media_urls: imgs }); nav(`/community/${r.data.data.id}`, { replace: true }); }
    catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <OlHeader back title={board === 'VIP' ? 'ViP 글쓰기' : '글쓰기'} right={<button disabled={busy} onClick={submit} className="text-[15px] font-semibold text-[var(--ol-gold)]">등록</button>} />
      <div className="px-5 pt-5 pb-10">
        <div className="flex gap-2 flex-wrap">
          {TAGS[board].map(t => (
            <button key={t} onClick={() => setTag(t)} className={`h-[34px] px-3.5 rounded-[4px] text-[13px] border ${tag === t ? 'border-[var(--ol-gold)] text-[var(--ol-gold)] bg-[var(--ol-gold)]/10' : 'border-[var(--ol-line2)] text-[var(--ol-sub)]'}`}>{t}</button>
          ))}
        </div>
        <input value={title} onChange={e => setTitle(e.target.value)} maxLength={60} placeholder="제목" className="mt-5 w-full h-[54px] bg-transparent border-b border-[var(--ol-line2)] text-[18px] font-semibold outline-none placeholder:text-[#5d5952] focus:border-[var(--ol-gold)]" />
        <textarea value={content} onChange={e => setContent(e.target.value)} maxLength={5000} rows={12}
          placeholder={'회원들과 나누고 싶은 이야기를 적어 주세요.\n연락처·개인정보·광고성 글은 숨김 처리될 수 있어요.'}
          className="mt-4 w-full bg-transparent outline-none text-[15.5px] leading-[1.8] placeholder:text-[#5d5952] resize-none" />
        <div className="mt-2 flex gap-2">
          {imgs.map(u => (
            <div key={u} className="relative w-[72px] h-[72px]">
              <img src={u} alt="" className="w-full h-full rounded-[4px] object-cover" />
              <button onClick={() => setImgs(a => a.filter(x => x !== u))} className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-black border border-[var(--ol-line)] flex items-center justify-center" aria-label="사진 빼기"><Ic.Close size={12} /></button>
            </div>
          ))}
          {imgs.length < 4 && (
            <label className="w-[72px] h-[72px] rounded-[4px] border border-dashed border-[var(--ol-line)] text-[var(--ol-gold)] flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer">
              <Ic.Plus size={20} />사진 {imgs.length}/4
              <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
            </label>
          )}
        </div>
        {err && <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p>}
        <button disabled={busy} onClick={submit} className="mt-8 w-full h-[54px] ol-btn-gold text-[16px]">{busy ? '올리는 중…' : '등록하기'}</button>
      </div>
    </div>
  );
}
