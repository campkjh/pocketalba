import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../lib/api';
import { Editor } from '@toast-ui/react-editor';
import '@toast-ui/editor/dist/toastui-editor.css';

const SALARY_TYPES = [
  { value: 'NEGOTIABLE', label: '협의' }, { value: 'HOURLY', label: '시급' },
  { value: 'MONTHLY', label: '월급' }, { value: 'SHORT_TERM', label: '단기' },
];
const EMP_TYPES = [
  { value: 'EMPLOYMENT', label: '정규직' }, { value: 'DISPATCH', label: '파견' },
  { value: 'CONTRACT', label: '계약직' }, { value: 'DELEGATION', label: '위임' },
];
const INDUSTRIES = [
  { value: 'ROOM_SALON', label: '룸살롱' }, { value: 'KARAOKE', label: '노래방' },
  { value: 'MASSAGE', label: '마사지' }, { value: 'OTHER', label: '기타' },
];
// 서버(/api/jobs/pricing)가 진짜 가격. 불러오기 전엔 기본값
const DEFAULT_DURATION_OPTS = [
  { days: 14, label: '14일', credits: 100 }, { days: 30, label: '30일', credits: 200 },
  { days: 60, label: '60일', credits: 360 }, { days: 90, label: '90일', credits: 500 },
];

export default function JobForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: '', salaryType: 'NEGOTIABLE', salaryMin: '', salaryMax: '',
    employmentType: 'EMPLOYMENT',
    regionCity: '', regionDetail: '', industry: 'ROOM_SALON', description: '',
  });
  const [durationDays, setDurationDays] = useState(14);
  const [DURATION_OPTS, setDurationOpts] = useState(DEFAULT_DURATION_OPTS);
  useEffect(() => {
    api.get('/jobs/pricing').then(r => {
      setDurationOpts((r.data as { days: number; credits: number }[]).map(p => ({ days: p.days, label: `${p.days}일`, credits: p.credits })));
    }).catch(() => {});
  }, []);
  const [keywords, setKeywords] = useState<any[]>([]);
  const [benefitKeywords, setBenefitKeywords] = useState<any[]>([]);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([]);
  const [mainImage, setMainImage] = useState<File | null>(null);
  const [mainImagePreview, setMainImagePreview] = useState('');
  const [companyImages, setCompanyImages] = useState<File[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const editorRef = useRef<any>(null);

  useEffect(() => {
    api.get('/jobs/keywords').then(r => {
      const all = r.data;
      setKeywords(all.filter((k: any) => k.type === 'JOB'));
      setBenefitKeywords(all.filter((k: any) => k.type === 'BENEFIT'));
    }).catch(() => {});

    if (isEdit && id) {
      api.get(`/jobs/my/posts/${id}`).then(r => {
        const j = r.data;
        setForm({
          title: j.title, salaryType: j.salaryType,
          salaryMin: j.salaryMin ? String(j.salaryMin) : '',
          salaryMax: j.salaryMax ? String(j.salaryMax) : '',
          employmentType: j.employmentType,
          regionCity: j.regionCity || '', regionDetail: j.regionDetail || '',
          industry: j.industry, description: j.description || '',
        });
        setDurationDays(j.durationDays || 14);
        setSelectedKeywords(j.keywords?.map((k: any) => k.keywordId) || []);
        setSelectedBenefits(j.benefits?.map((b: any) => b.keywordId) || []);
        if (j.mainImage) setMainImagePreview(j.mainImage);
      }).catch(() => {});
    }
  }, [id]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  function toggleKeyword(kid: string, type: 'job' | 'benefit') {
    if (type === 'job') {
      setSelectedKeywords(prev => prev.includes(kid) ? prev.filter(k => k !== kid) : [...prev, kid]);
    } else {
      setSelectedBenefits(prev => prev.includes(kid) ? prev.filter(k => k !== kid) : [...prev, kid]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) { setError('동의란을 체크해주세요'); return; }
    setLoading(true);
    setError('');

    const editorHtml = editorRef.current?.getInstance().getHTML() ?? form.description;
    const fd = new FormData();
    Object.entries({ ...form, description: editorHtml }).forEach(([k, v]) => fd.append(k, String(v)));
    fd.append('durationDays', String(durationDays));
    if (form.salaryMin) fd.append('salaryMin', form.salaryMin);
    if (form.salaryMax) fd.append('salaryMax', form.salaryMax);
    fd.append('keywords', JSON.stringify(selectedKeywords));
    fd.append('benefits', JSON.stringify(selectedBenefits));
    if (mainImage) fd.append('mainImage', mainImage);
    companyImages.forEach((f: File) => fd.append('companyImages', f));

    try {
      if (isEdit) {
        await api.patch(`/jobs/${id}`, fd);
      } else {
        await api.post('/jobs', fd);
      }
      navigate('/business/dashboard');
    } catch (e: any) {
      setError(e.response?.data?.error || '저장 실패');
    } finally {
      setLoading(false);
    }
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400';
  const lbl = 'block text-sm font-medium text-gray-700 mb-1';
  const durationInfo = DURATION_OPTS.find(d => d.days === durationDays) || DURATION_OPTS[0];

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">{isEdit ? '공고 수정' : '공고 등록'}</h1>
      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-semibold">기본 정보</h2>
          <div>
            <label className={lbl}>공고 제목 *</label>
            <input className={inp} name="title" value={form.title} onChange={handleChange} required placeholder="공고 제목을 입력하세요" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>업종 *</label>
              <select className={inp} name="industry" value={form.industry} onChange={handleChange}>
                {INDUSTRIES.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>고용형태 *</label>
              <select className={inp} name="employmentType" value={form.employmentType} onChange={handleChange}>
                {EMP_TYPES.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={lbl}>급여 유형 *</label>
            <select className={inp} name="salaryType" value={form.salaryType} onChange={handleChange}>
              {SALARY_TYPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>급여 최소 (원)</label>
              <input className={inp} name="salaryMin" type="number" min="0" value={form.salaryMin} onChange={handleChange} placeholder="예: 150000" />
            </div>
            <div>
              <label className={lbl}>급여 최대 (원)</label>
              <input className={inp} name="salaryMax" type="number" min="0" value={form.salaryMax} onChange={handleChange} placeholder="예: 300000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>지역 (시/도) *</label>
              <input className={inp} name="regionCity" value={form.regionCity} onChange={handleChange} placeholder="서울, 부산..." required />
            </div>
            <div>
              <label className={lbl}>상세 지역</label>
              <input className={inp} name="regionDetail" value={form.regionDetail} onChange={handleChange} placeholder="강남구, 해운대구..." />
            </div>
          </div>
        </div>

        {/* Duration */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold mb-3">게시 기간</h2>
          <div className="grid grid-cols-4 gap-2">
            {DURATION_OPTS.map(opt => (
              <button key={opt.days} type="button" onClick={() => setDurationDays(opt.days)}
                className={`rounded-lg border p-3 text-center text-sm transition ${durationDays === opt.days ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-gray-200 hover:border-gray-300'}`}>
                <div className="font-semibold">{opt.label}</div>
                <div className="text-xs text-gray-500">{opt.credits} 크레딧</div>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-lg">
            선택: {durationInfo.label} 게시 — {durationInfo.credits} 크레딧 차감 (제출 시)
          </p>
        </div>

        {/* Keywords */}
        {keywords.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold mb-3">키워드 (최대 5개)</h2>
            <div className="flex flex-wrap gap-2">
              {keywords.map((k: any) => (
                <button key={k.id} type="button" onClick={() => toggleKeyword(k.id, 'job')}
                  className={`px-3 py-1.5 rounded-full text-sm border transition ${selectedKeywords.includes(k.id) ? 'bg-blue-500 text-white border-blue-500' : 'border-gray-300 text-gray-600 hover:border-blue-300'}`}>
                  {k.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Benefit Keywords */}
        {benefitKeywords.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold mb-3">복리후생 키워드</h2>
            <div className="flex flex-wrap gap-2">
              {benefitKeywords.map((k: any) => (
                <button key={k.id} type="button" onClick={() => toggleKeyword(k.id, 'benefit')}
                  className={`px-3 py-1.5 rounded-full text-sm border transition ${selectedBenefits.includes(k.id) ? 'bg-green-500 text-white border-green-500' : 'border-gray-300 text-gray-600 hover:border-green-300'}`}>
                  ✓ {k.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold mb-3">공고 내용 *</h2>
          <div className="border border-gray-300 rounded-lg overflow-hidden">
            <Editor
              ref={editorRef}
              initialValue={form.description || ' '}
              previewStyle="tab"
              height="400px"
              initialEditType="wysiwyg"
              useCommandShortcut={true}
              language="ko-KR"
              placeholder="공고 내용을 입력하세요. 업무 내용, 근무 조건, 급여 상세 등을 포함해 주세요."
              toolbarItems={[
                ['heading', 'bold', 'italic', 'strike'],
                ['hr', 'quote'],
                ['ul', 'ol', 'task'],
                ['table', 'image', 'link'],
              ]}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">업체명·주소는 공고 하단에 자동 삽입됩니다.</p>
        </div>

        {/* Images */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-semibold">이미지</h2>
          <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 text-xs text-amber-700 space-y-1">
            <p className="font-semibold">이미지 가이드라인</p>
            <p>• 대표 이미지: 권장 크기 800×400px 이상, JPG/PNG</p>
            <p>• 업체 이미지: 최대 5장, 각 5MB 이하</p>
            <p>• 선정적이거나 부적절한 이미지는 반려될 수 있습니다</p>
          </div>
          <div>
            <label className={lbl}>대표 이미지</label>
            {mainImagePreview && <img src={mainImagePreview} alt="" className="w-full h-40 object-cover rounded-lg mb-2" />}
            <input type="file" accept="image/*" className="text-sm" onChange={e => {
              const file = e.target.files?.[0];
              if (file) { setMainImage(file); setMainImagePreview(URL.createObjectURL(file)); }
            }} />
          </div>
          <div>
            <label className={lbl}>업체 이미지 (최대 5장)</label>
            <input type="file" accept="image/*" multiple className="text-sm" onChange={e => {
              setCompanyImages(Array.from(e.target.files || []).slice(0, 5));
            }} />
            {companyImages.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mt-2">
                {companyImages.map((f, i) => <img key={i} src={URL.createObjectURL(f)} alt="" className="h-16 w-full object-cover rounded" />)}
              </div>
            )}
          </div>
        </div>

        <label className="flex items-start gap-2 cursor-pointer bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <input type="checkbox" className="mt-0.5" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
          <span className="text-sm text-gray-600">
            게시하는 공고의 내용이 사실임을 확인하며, 허위 공고 게시 시 서비스 이용이 제한될 수 있음에 동의합니다.
          </span>
        </label>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="flex gap-3">
          <button type="button" className="flex-1 border border-gray-300 py-3 rounded-xl text-sm font-medium hover:bg-gray-50" onClick={() => navigate('/business/dashboard')}>취소</button>
          <button type="submit" className="flex-1 bg-rose-500 text-white py-3 rounded-xl font-bold hover:bg-rose-600 transition disabled:opacity-50" disabled={loading}>
            {loading ? '처리 중...' : isEdit ? '수정 제출' : '공고 등록'}
          </button>
        </div>
      </form>
    </div>
  );
}
