// 사장님: 샵 등록·수정 (긴 폼 한 장, 회색 틈으로 칸 나눔)
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../../lib/api';
import { toast } from '../../../lib/toast';
import { useAuth } from '../../../contexts/AuthContext';
import ShopMap from '../../ShopMap';
import { IconCamera, IconPin, IconPlus, IconStore, IconTrash } from '../../icons';
import { CATEGORY_LIST, REGION_LIST, useHere } from '../../lib';
import { BottomBar, Chip, Empty, PageHeader, Skeleton } from '../../ui';

// 서버(shopUtil.ts)의 허용 목록과 같게
const THERAPISTS = ['한국', '중국', '태국', '베트남'];
const FACILITIES = ['주차가능', '샤워가능', '커플실', '단체예약', '수면가능', '24시간'];
const EVENT_TAGS = ['첫방문', '앱할인', '단체할인', '코스할인', '후기할인'];
const GENDERS = [{ v: 'ALL', label: '전체' }, { v: 'MALE', label: '남성' }, { v: 'FEMALE', label: '여성' }];
const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const MAX_IMAGES = 20;

interface CourseRow { key: number; group: string; name: string; minutes: string; price: string; salePrice: string }

interface Form {
  name: string; region: string; district: string; area: string; address: string; addressDetail: string;
  station: string; phone: string; lat: number | null; lng: number | null;
  openTime: string; closeTime: string; is24h: boolean;
  categories: string[]; mainType: string; therapist: string; customerGender: string;
  images: string[]; benefits: string[]; eventTags: string[]; appDiscountPct: number; facilities: string[];
  intro: string; notice: string; rules: string;
}

const EMPTY: Form = {
  name: '', region: '서울', district: '', area: '', address: '', addressDetail: '', station: '', phone: '', lat: null, lng: null,
  openTime: '10:00', closeTime: '05:00', is24h: false,
  categories: [], mainType: '', therapist: '한국', customerGender: 'ALL',
  images: [], benefits: [], eventTags: [], appDiscountPct: 0, facilities: [],
  intro: '', notice: '', rules: '',
};

let rowKey = 1;
const newRow = (c?: Partial<CourseRow>): CourseRow => ({ key: rowKey++, group: '', name: '', minutes: '', price: '', salePrice: '', ...c });

function errMsg(e: unknown, fallback: string) {
  return (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);
const num = (s: string) => parseInt(s.replace(/\D/g, ''), 10);

/** 서버 readBody/readCourses 와 같은 검사. 문제 있으면 메시지 */
function check(f: Form, courses: CourseRow[]): string | null {
  if (!f.name.trim()) return '샵 이름을 입력해 주세요';
  if (!REGION_LIST.includes(f.region)) return '지역(시·도)을 골라 주세요';
  if (!f.district.trim() || !f.area.trim()) return '구·동을 입력해 주세요';
  if (!f.address.trim()) return '주소를 입력해 주세요';
  if (f.lat == null || f.lng == null || !(f.lat > 32 && f.lat < 39 && f.lng > 124 && f.lng < 132)) return '지도에서 샵 위치를 찍어 주세요';
  const d = f.phone.replace(/\D/g, '');
  if (!/^01[016789]\d{7,8}$/.test(d) && !/^0\d{1,2}\d{3,4}\d{4}$/.test(d)) return '예약 전화번호를 확인해 주세요';
  if (!f.categories.length) return '관리 종류를 하나 이상 골라 주세요';
  if (!courses.length) return '코스를 하나 이상 넣어 주세요';
  for (const [i, c] of courses.entries()) {
    const minutes = num(c.minutes), price = num(c.price), sale = c.salePrice.trim() ? num(c.salePrice) : price;
    if (!(minutes >= 10 && minutes <= 600 && price >= 1000 && price <= 5000000 && sale >= 1000 && sale <= price)) {
      return `코스 ${i + 1}번의 시간·가격을 확인해 주세요 (회원가는 정가 이하)`;
    }
  }
  return null;
}

function Section({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <section className="bg-white px-4 py-5">
      <h2 className="text-[17px] font-bold text-[#111]">{title}</h2>
      {desc && <p className="mt-1 text-[13.5px] text-[#8B8F98] leading-relaxed">{desc}</p>}
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block mb-1.5 text-[14px] font-semibold text-[#333]">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-[12.5px] text-[#8B8F98]">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full h-12 px-3.5 rounded-xl border border-[#E3E5E9] bg-white text-[16px] text-[#111] placeholder:text-[#B0B4BC] focus:outline-none focus:border-[#2B2F36]';
const areaCls = 'w-full px-3.5 py-3 rounded-xl border border-[#E3E5E9] bg-white text-[16px] text-[#111] placeholder:text-[#B0B4BC] focus:outline-none focus:border-[#2B2F36] leading-relaxed';

export default function OwnerShopForm() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isOwner = user?.role === 'BUSINESS';
  const { here } = useHere();

  const [f, setF] = useState<Form>(EMPTY);
  const [courses, setCourses] = useState<CourseRow[]>(() => [newRow()]);
  const [loaded, setLoaded] = useState(!editing);
  const [loadErr, setLoadErr] = useState('');
  const [uploading, setUploading] = useState(0);
  const [saving, setSaving] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!editing || !isOwner) return;
    api.get(`/owner/shops/${id}`).then(r => {
      const s = r.data;
      setF({
        name: s.name ?? '', region: s.region ?? '서울', district: s.district ?? '', area: s.area ?? '',
        address: s.address ?? '', addressDetail: s.addressDetail ?? '', station: s.station ?? '', phone: s.phone ?? '',
        lat: s.lat ?? null, lng: s.lng ?? null,
        openTime: s.is24h ? '10:00' : s.openTime ?? '10:00', closeTime: s.is24h ? '05:00' : s.closeTime ?? '05:00', is24h: !!s.is24h,
        categories: s.categories ?? [], mainType: s.mainType ?? '', therapist: s.therapist ?? '한국', customerGender: s.customerGender ?? 'ALL',
        images: s.images ?? [], benefits: s.benefits ?? [], eventTags: s.eventTags ?? [], appDiscountPct: s.appDiscountPct ?? 0,
        facilities: s.facilities ?? [], intro: s.intro ?? '', notice: s.notice ?? '', rules: s.rules ?? '',
      });
      const cs = (s.courses ?? []).filter((c: { isActive?: boolean }) => c.isActive !== false);
      setCourses(cs.length
        ? cs.map((c: { group: string; name: string; minutes: number; price: number; salePrice: number }) =>
          newRow({ group: c.group ?? '', name: c.name ?? '', minutes: String(c.minutes), price: String(c.price), salePrice: String(c.salePrice) }))
        : [newRow()]);
      setLoaded(true);
      setRecenter(k => k + 1);
    }).catch(e => setLoadErr(errMsg(e, '샵 정보를 불러오지 못했어요')));
  }, [editing, id, isOwner]);

  // 위치를 아직 안 찍었으면 내 위치(없으면 강남역)를 보여 줌
  const center = f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : { lat: here.lat, lng: here.lng };

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_IMAGES - f.images.length;
    const list = Array.from(files).slice(0, room);
    if (files.length > room) toast.info(`사진은 ${MAX_IMAGES}장까지 올릴 수 있어요`);
    setUploading(n => n + list.length);
    for (const file of list) {
      try {
        const fd = new FormData();
        fd.append('image', file);
        const { data } = await api.post('/uploads/image', fd);
        if (data?.url) setF(p => (p.images.length >= MAX_IMAGES ? p : { ...p, images: [...p.images, data.url] }));
      } catch (e) {
        toast.error(errMsg(e, '사진을 올리지 못했어요'));
      } finally {
        setUploading(n => n - 1);
      }
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  function setCourse(key: number, k: keyof Omit<CourseRow, 'key'>, v: string) {
    setCourses(cs => cs.map(c => (c.key === key ? { ...c, [k]: v } : c)));
  }

  async function save() {
    const problem = check(f, courses);
    if (problem) { toast.error(problem); return; }
    setSaving(true);
    const categories = f.categories;
    const body = {
      ...f,
      name: f.name.trim(), district: f.district.trim(), area: f.area.trim(), address: f.address.trim(),
      phone: f.phone.replace(/\D/g, ''),
      mainType: categories.includes(f.mainType) ? f.mainType : categories[0],
      benefits: f.benefits.map(b => b.trim()).filter(Boolean),
      courses: courses.map(c => ({
        group: c.group.trim(), name: c.name.trim(), minutes: num(c.minutes), price: num(c.price),
        salePrice: c.salePrice.trim() ? num(c.salePrice) : num(c.price),
      })),
    };
    try {
      if (editing) {
        await api.put(`/owner/shops/${id}`, body);
        toast.success('저장했어요');
      } else {
        await api.post('/owner/shops', body);
        toast.success('등록 신청했어요. 관리자 확인 후 손님에게 보여요');
      }
      nav('/business/shops');
    } catch (e) {
      toast.error(errMsg(e, '저장하지 못했어요. 잠시 후 다시 시도해 주세요'));
    } finally {
      setSaving(false);
    }
  }

  const title = editing ? '샵 정보 수정' : '샵 등록하기';

  if (authLoading) return <div className="bg-white min-h-screen"><PageHeader title={title} /><div className="p-4"><Skeleton className="h-64" /></div></div>;
  if (!isOwner) {
    return (
      <div className="bg-white min-h-screen">
        <PageHeader title={title} />
        <Empty icon={<IconStore size={30} />} title="사장님 전용 화면이에요" desc="사장님 회원으로 가입하면 샵을 등록할 수 있어요." />
      </div>
    );
  }
  if (loadErr) return <div className="bg-white min-h-screen"><PageHeader title={title} /><Empty title={loadErr} /></div>;
  if (!loaded) return <div className="bg-white min-h-screen"><PageHeader title={title} /><div className="p-4 space-y-3"><Skeleton className="h-48" /><Skeleton className="h-64" /></div></div>;

  const categoryChoices = [...CATEGORY_LIST, ...f.categories.filter(c => !CATEGORY_LIST.includes(c))];
  const mainType = f.categories.includes(f.mainType) ? f.mainType : f.categories[0] ?? '';

  return (
    <div className="bg-[var(--pa-bg)] min-h-screen pb-[calc(96px+env(safe-area-inset-bottom))]">
      <PageHeader title={title} />
      <div className="space-y-2">
        {!editing && (
          <p className="bg-white px-4 py-3.5 text-[13.5px] text-[#6B7280] leading-relaxed">
            등록하면 관리자가 내용을 확인한 뒤 손님에게 보여 드려요. 보통 하루 안에 확인해요.
          </p>
        )}

        <Section title="기본 정보">
          <Field label="샵 이름"><input className={inputCls} value={f.name} maxLength={40} onChange={e => set('name', e.target.value)} placeholder="예) 힐링스웨디시 강남점" /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="시·도">
              <select className={inputCls} value={f.region} onChange={e => set('region', e.target.value)}>
                {REGION_LIST.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="구"><input className={inputCls} value={f.district} maxLength={20} onChange={e => set('district', e.target.value)} placeholder="강남구" /></Field>
            <Field label="동"><input className={inputCls} value={f.area} maxLength={20} onChange={e => set('area', e.target.value)} placeholder="역삼동" /></Field>
          </div>
          <Field label="주소"><input className={inputCls} value={f.address} maxLength={120} onChange={e => set('address', e.target.value)} placeholder="서울 강남구 강남대로 000" /></Field>
          <Field label="상세 주소 (선택)"><input className={inputCls} value={f.addressDetail} maxLength={60} onChange={e => set('addressDetail', e.target.value)} placeholder="3층 301호" /></Field>
          <Field label="찾아오는 길 (선택)" hint="손님 목록에 동네 대신 보여요">
            <input className={inputCls} value={f.station} maxLength={40} onChange={e => set('station', e.target.value)} placeholder="신논현역 3번출구 도보 5분" />
          </Field>
          <Field label="예약 전화번호"><input className={inputCls} value={f.phone} inputMode="tel" maxLength={20} onChange={e => set('phone', e.target.value)} placeholder="010-1234-5678" /></Field>
        </Section>

        <Section title="위치" desc="지도를 눌러서 샵이 있는 곳에 핀을 꽂아 주세요. 손님 지도에 이 자리로 보여요.">
          <div className="relative rounded-2xl overflow-hidden border border-[#EEF0F3]">
            <ShopMap
              center={center}
              zoom={16}
              single
              pins={f.lat != null && f.lng != null ? [{ id: 'me', lat: f.lat, lng: f.lng, name: f.name || '내 샵' }] : []}
              onClickMap={p => setF(prev => ({ ...prev, lat: p.lat, lng: p.lng }))}
              recenterKey={recenter}
              className="w-full h-[260px]"
            />
          </div>
          <p className={`flex items-center gap-1 text-[13.5px] ${f.lat != null ? 'text-[#1E8E3E]' : 'text-[var(--pa-red)]'}`}>
            <IconPin size={16} /> {f.lat != null ? '위치를 찍었어요. 다시 누르면 옮길 수 있어요' : '아직 위치를 안 찍었어요'}
          </p>
        </Section>

        <Section title="영업시간" desc="닫는 시간이 여는 시간보다 이르면 다음날 새벽까지 영업하는 걸로 봐요. (예: 10:00 ~ 05:00)">
          <button type="button" onClick={() => set('is24h', !f.is24h)} className="flex items-center justify-between w-full h-12 px-3.5 rounded-xl border border-[#E3E5E9]">
            <span className="text-[15px] text-[#333]">24시간 영업해요</span>
            <span className={`w-11 h-6 rounded-full p-0.5 transition ${f.is24h ? 'bg-[var(--pa-red)]' : 'bg-[#D5D8DE]'}`}>
              <span className={`block w-5 h-5 rounded-full bg-white transition ${f.is24h ? 'translate-x-5' : ''}`} />
            </span>
          </button>
          {!f.is24h && (
            <div className="flex items-center gap-2">
              <select className={inputCls} value={f.openTime} onChange={e => set('openTime', e.target.value)}>
                {TIMES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <span className="text-[#8B8F98]">~</span>
              <select className={inputCls} value={f.closeTime} onChange={e => set('closeTime', e.target.value)}>
                {TIMES.map(t => <option key={t} value={t}>{f.closeTime === t && t <= f.openTime ? `${t} (다음날)` : t}</option>)}
              </select>
            </div>
          )}
        </Section>

        <Section title="관리 종류" desc="하는 관리를 모두 골라 주세요. 그중 하나를 대표로 정해요.">
          <div className="flex flex-wrap gap-2">
            {categoryChoices.map(c => <Chip key={c} active={f.categories.includes(c)} onClick={() => set('categories', toggle(f.categories, c))}>{c}</Chip>)}
          </div>
          {f.categories.length > 0 && (
            <div>
              <p className="mb-2 text-[14px] font-semibold text-[#333]">대표 관리</p>
              <div className="flex flex-wrap gap-2">
                {f.categories.map(c => (
                  <button key={c} type="button" onClick={() => set('mainType', c)}
                    className={`h-9 px-3.5 rounded-full text-[14px] border ${mainType === c ? 'border-[var(--pa-red)] bg-[#FFF1F2] text-[var(--pa-red)] font-semibold' : 'border-[#E3E5E9] text-[#333]'}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Section>

        <Section title="관리사">
          <div className="flex flex-wrap gap-2">
            {THERAPISTS.map(t => <Chip key={t} active={f.therapist === t} onClick={() => set('therapist', t)}>{t}</Chip>)}
          </div>
        </Section>

        <Section title="손님 구분" desc="받는 손님을 골라 주세요.">
          <div className="flex flex-wrap gap-2">
            {GENDERS.map(g => <Chip key={g.v} active={f.customerGender === g.v} onClick={() => set('customerGender', g.v)}>{g.label}</Chip>)}
          </div>
        </Section>

        <Section title={`사진 (${f.images.length}/${MAX_IMAGES})`} desc="첫 번째 사진이 대표 사진이에요. 매장 안이 잘 보이는 사진이 좋아요.">
          <div className="grid grid-cols-3 gap-2">
            {f.images.map((src, i) => (
              <div key={src + i} className="relative aspect-square rounded-xl overflow-hidden bg-[#EEF0F3]">
                <img src={src} alt={`사진 ${i + 1}`} className="w-full h-full object-cover" />
                {i === 0
                  ? <span className="absolute left-1.5 top-1.5 px-1.5 py-[2px] rounded bg-[var(--pa-red)] text-white text-[11px] font-semibold">대표</span>
                  : (
                    <button type="button" onClick={() => set('images', [src, ...f.images.filter((_, j) => j !== i)])}
                      className="absolute left-1.5 top-1.5 px-1.5 py-[2px] rounded bg-black/55 text-white text-[11px]">대표로</button>
                  )}
                <button type="button" aria-label="사진 지우기" onClick={() => set('images', f.images.filter((_, j) => j !== i))}
                  className="absolute right-1.5 top-1.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center">
                  <IconTrash size={15} />
                </button>
              </div>
            ))}
            {Array.from({ length: uploading }).map((_, i) => <Skeleton key={`u${i}`} className="aspect-square" />)}
            {f.images.length + uploading < MAX_IMAGES && (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="aspect-square rounded-xl border border-dashed border-[#D5D8DE] flex flex-col items-center justify-center gap-1 text-[#8B8F98] text-[13px]">
                <IconCamera size={24} /> 사진 추가
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={e => onPick(e.target.files)} />
        </Section>

        <Section title="코스" desc="코스마다 시간과 가격을 넣어 주세요. 회원가는 정가보다 같거나 낮아야 해요.">
          {courses.map((c, i) => {
            const price = num(c.price), sale = num(c.salePrice);
            const pct = price > 0 && sale > 0 && sale < price ? Math.round((1 - sale / price) * 100) : 0;
            return (
              <div key={c.key} className="rounded-2xl border border-[#EEF0F3] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-[#333]">코스 {i + 1}</span>
                  {courses.length > 1 && (
                    <button type="button" onClick={() => setCourses(cs => cs.filter(x => x.key !== c.key))} className="flex items-center gap-0.5 text-[13px] text-[#8B8F98]">
                      <IconTrash size={15} /> 빼기
                    </button>
                  )}
                </div>
                <input className={inputCls} value={c.group} maxLength={30} onChange={e => setCourse(c.key, 'group', e.target.value)} placeholder="코스 묶음 (선택) 예) 스웨디시 관리" />
                <div className="grid grid-cols-2 gap-2">
                  <input className={inputCls} value={c.name} maxLength={30} onChange={e => setCourse(c.key, 'name', e.target.value)} placeholder="코스 이름 예) 60분" />
                  <div className="relative">
                    <input className={`${inputCls} pr-9`} value={c.minutes} inputMode="numeric" onChange={e => setCourse(c.key, 'minutes', e.target.value.replace(/\D/g, ''))} placeholder="시간" />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#8B8F98]">분</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <input className={`${inputCls} pr-9`} value={c.price ? num(c.price).toLocaleString() : ''} inputMode="numeric" onChange={e => setCourse(c.key, 'price', e.target.value.replace(/\D/g, ''))} placeholder="정가" />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#8B8F98]">원</span>
                  </div>
                  <div className="relative">
                    <input className={`${inputCls} pr-9`} value={c.salePrice ? num(c.salePrice).toLocaleString() : ''} inputMode="numeric" onChange={e => setCourse(c.key, 'salePrice', e.target.value.replace(/\D/g, ''))} placeholder="회원가" />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#8B8F98]">원</span>
                  </div>
                </div>
                <p className="text-[13px] text-[#8B8F98]">
                  {pct > 0 ? <>회원가는 정가보다 <b className="text-[var(--pa-red)] font-semibold">{pct}%</b> 싸요</> : '회원가를 비우면 정가로 받아요'}
                </p>
              </div>
            );
          })}
          {courses.length < 30 && (
            <button type="button" onClick={() => setCourses(cs => [...cs, newRow({ group: cs[cs.length - 1]?.group ?? '' })])}
              className="w-full h-12 rounded-xl border border-[#E3E5E9] text-[15px] font-semibold text-[#333] flex items-center justify-center gap-1">
              <IconPlus size={17} /> 코스 추가
            </button>
          )}
        </Section>

        <Section title="혜택·이벤트" desc="손님에게 보여 줄 혜택을 한 줄씩 적어 주세요. 6개까지 넣을 수 있어요.">
          {f.benefits.map((b, i) => (
            <div key={i} className="flex gap-2">
              <input className={inputCls} value={b} maxLength={60} onChange={e => set('benefits', f.benefits.map((x, j) => (j === i ? e.target.value : x)))} placeholder="예) 첫 방문 10% 할인" />
              <button type="button" aria-label="혜택 지우기" onClick={() => set('benefits', f.benefits.filter((_, j) => j !== i))}
                className="w-12 h-12 flex-shrink-0 rounded-xl border border-[#E3E5E9] flex items-center justify-center text-[#8B8F98]">
                <IconTrash size={17} />
              </button>
            </div>
          ))}
          {f.benefits.length < 6 && (
            <button type="button" onClick={() => set('benefits', [...f.benefits, ''])}
              className="w-full h-11 rounded-xl border border-dashed border-[#D5D8DE] text-[14px] text-[#6B7280] flex items-center justify-center gap-1">
              <IconPlus size={16} /> 혜택 추가
            </button>
          )}
          <div>
            <p className="mb-2 text-[14px] font-semibold text-[#333]">이벤트 표시</p>
            <div className="flex flex-wrap gap-2">
              {EVENT_TAGS.map(t => <Chip key={t} active={f.eventTags.includes(t)} onClick={() => set('eventTags', toggle(f.eventTags, t))}>{t}</Chip>)}
            </div>
          </div>
          <Field label={`앱 예약 할인 ${f.appDiscountPct}%`} hint="앱으로 예약한 손님에게 회원가에서 더 깎아 드려요. 0~20% 사이로 정할 수 있어요.">
            <input type="range" min={0} max={20} step={1} value={f.appDiscountPct} onChange={e => set('appDiscountPct', Number(e.target.value))} className="w-full accent-[var(--pa-red)]" />
          </Field>
        </Section>

        <Section title="시설">
          <div className="flex flex-wrap gap-2">
            {FACILITIES.map(t => <Chip key={t} active={f.facilities.includes(t)} onClick={() => set('facilities', toggle(f.facilities, t))}>{t}</Chip>)}
          </div>
        </Section>

        <Section title="소개·공지·이용규칙">
          <Field label="샵 소개"><textarea className={areaCls} rows={5} maxLength={2000} value={f.intro} onChange={e => set('intro', e.target.value)} placeholder="샵 분위기, 관리 특징 등을 편하게 적어 주세요" /></Field>
          <Field label="공지"><textarea className={areaCls} rows={3} maxLength={1000} value={f.notice} onChange={e => set('notice', e.target.value)} placeholder="예) 12월 25일은 쉬어요" /></Field>
          <Field label="이용규칙"><textarea className={areaCls} rows={3} maxLength={1000} value={f.rules} onChange={e => set('rules', e.target.value)} placeholder="예) 예약 시간 10분 지나면 자동 취소돼요" /></Field>
        </Section>
      </div>

      <BottomBar>
        <button type="button" onClick={save} disabled={saving || uploading > 0}
          className="flex-1 h-12 rounded-xl bg-[var(--pa-red)] text-white text-[16px] font-bold disabled:opacity-50">
          {saving ? '저장하는 중…' : uploading > 0 ? '사진 올리는 중…' : editing ? '저장하기' : '등록 신청하기'}
        </button>
      </BottomBar>
    </div>
  );
}
