import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';

interface Short {
  id: string;
  title: string;
  description?: string;
  linkUrl: string;
  videoUrl: string;
  likes: number;
  views: number;
  likedByUser?: boolean;
  user: { businessProfile?: { businessName: string } };
}

// ── Video Card ────────────────────────────────────────────────────────────────
function ShortCard({
  short,
  isActive,
  onLike,
}: {
  short: Short;
  isActive: boolean;
  onLike: (id: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(short.likedByUser ?? false);
  const [likeCount, setLikeCount] = useState(short.likes);
  const [likeAnim, setLikeAnim] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Auto-play / pause based on active state
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.play().then(() => setPlaying(true)).catch(() => {});
      // Increment view count once
      api.post(`/shorts/${short.id}/view`).catch(() => {});
    } else {
      v.pause();
      v.currentTime = 0;
      setPlaying(false);
    }
  }, [isActive, short.id]);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
  }

  async function handleLike() {
    if (!user) { navigate('/login'); return; }
    const next = !liked;
    setLiked(next);
    setLikeCount(c => next ? c + 1 : c - 1);
    setLikeAnim(true);
    setTimeout(() => setLikeAnim(false), 600);
    try {
      await api.post(`/shorts/${short.id}/like`);
      onLike(short.id);
    } catch {
      setLiked(!next);
      setLikeCount(c => next ? c - 1 : c + 1);
    }
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: short.title, url: short.linkUrl }).catch(() => {});
    } else {
      navigator.clipboard.writeText(short.linkUrl).then(() => alert('링크가 복사되었습니다'));
    }
  }

  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center">
      {/* Video */}
      <video
        ref={videoRef}
        src={short.videoUrl}
        loop
        muted={false}
        playsInline
        className="w-full h-full object-cover"
        onClick={togglePlay}
      />

      {/* Play/Pause overlay */}
      <AnimatePresence>
        {!playing && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="w-16 h-16 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent pointer-events-none" />

      {/* Bottom info */}
      <div className="absolute bottom-0 left-0 right-16 p-5 pb-6">
        {short.user.businessProfile?.businessName && (
          <p className="text-white/70 text-xs font-medium mb-1">
            @{short.user.businessProfile.businessName}
          </p>
        )}
        <h3 className="text-white font-bold text-base leading-tight mb-1 line-clamp-2">{short.title}</h3>
        {short.description && (
          <p className="text-white/80 text-sm line-clamp-2 mb-3">{short.description}</p>
        )}
        <a
          href={short.linkUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 bg-white text-[#111111] text-sm font-bold px-4 py-2 rounded-full hover:bg-gray-100 transition-colors active:scale-95"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
          </svg>
          바로가기
        </a>
      </div>

      {/* Right action buttons */}
      <div className="absolute right-3 bottom-20 flex flex-col items-center gap-5">
        {/* Like */}
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          <motion.div
            animate={likeAnim ? { scale: [1, 1.4, 1] } : {}}
            transition={{ duration: 0.4 }}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
              liked ? 'bg-red-500' : 'bg-black/40 backdrop-blur-sm'
            }`}
          >
            <svg className="w-5 h-5 text-white" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
            </svg>
          </motion.div>
          <span className="text-white text-xs font-semibold drop-shadow">{likeCount.toLocaleString()}</span>
        </button>

        {/* Share */}
        <button onClick={handleShare} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
            </svg>
          </div>
          <span className="text-white text-xs font-semibold drop-shadow">공유</span>
        </button>

        {/* View count */}
        <div className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
          </div>
          <span className="text-white text-xs font-semibold drop-shadow">{short.views.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

// ── Main Shorts Page ──────────────────────────────────────────────────────────
export default function Shorts() {
  const [shorts, setShorts] = useState<Short[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/shorts')
      .then(r => setShorts(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Detect current active card via scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function onScroll() {
      const h = container!.clientHeight;
      const idx = Math.round(container!.scrollTop / h);
      setActiveIndex(idx);
    }

    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  const handleLike = useCallback((_id: string) => {
    // optimistic update already done in ShortCard
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh] text-[#9CA3AF]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm">불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (shorts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center text-[#6B7280]">
        <div className="text-6xl mb-4">🔥</div>
        <h2 className="text-lg font-bold text-[#111111] mb-1">아직 꿀템이 없어요</h2>
        <p className="text-sm mb-6">첫 번째 꿀템을 공유해보세요!</p>
        {user?.role === 'BUSINESS' && (
          <button onClick={() => navigate('/business/shorts/new')} className="btn-primary">
            꿀템 등록하기
          </button>
        )}
      </div>
    );
  }

  return (
    /* Escape the layout max-width — full viewport */
    <div className="fixed inset-0 top-[60px] bottom-16 md:bottom-0 bg-black z-30">
      {/* Scrollable feed */}
      <div
        ref={containerRef}
        className="h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
        style={{ scrollSnapType: 'y mandatory' }}
      >
        {shorts.map((short, i) => (
          <div
            key={short.id}
            className="w-full snap-start"
            style={{ height: '100%', scrollSnapAlign: 'start' }}
          >
            <ShortCard
              short={short}
              isActive={i === activeIndex}
              onLike={handleLike}
            />
          </div>
        ))}
      </div>

      {/* Scroll hint on first load */}
      {shorts.length > 1 && activeIndex === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 0.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none"
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
          >
            <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7"/>
            </svg>
          </motion.div>
          <p className="text-white/60 text-xs">위로 스와이프</p>
        </motion.div>
      )}

      {/* Upload button — business only */}
      {user?.role === 'BUSINESS' && (
        <button
          onClick={() => navigate('/business/shorts/new')}
          className="absolute top-3 right-3 flex items-center gap-1.5 bg-white/20 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1.5 rounded-full border border-white/30 hover:bg-white/30 transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
          </svg>
          등록하기
        </button>
      )}
    </div>
  );
}
