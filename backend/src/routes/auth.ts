import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';
import { isOurBlobUrl } from '../lib/storage';
import { verifyOlSso, olBalance } from '../lib/oneline';

// 아이디 로그인: '@' 없는 아이디는 내부 메일 주소로 바꿔 저장·조회
export const ID_DOMAIN = 'id.pocketalba';
export const toLoginEmail = (v: string) => (v.includes('@') ? v.trim().toLowerCase() : `${v.trim().toLowerCase()}@${ID_DOMAIN}`);

/** 만 나이 (생일 지났는지까지) */
export function ageOf(birth: string, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
  if (!m) return -1;
  const kst = new Date(now.getTime() + 9 * 3600e3);
  let age = kst.getUTCFullYear() - +m[1];
  const md = (kst.getUTCMonth() + 1) * 100 + kst.getUTCDate();
  if (md < +m[2] * 100 + +m[3]) age--;
  return age;
}
const ID_RE = /^[a-z0-9_]{4,20}$/;
const sign = (u: { id: string; role: string }) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET!, { expiresIn: '30d' });

const router = Router();

// ─── General User Register ────────────────────────────────────────────────────

router.post('/register/user', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ error: 'email과 password가 필요합니다' }); return; }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) { res.status(409).json({ error: '이미 사용 중인 이메일입니다' }); return; }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { email, passwordHash, role: 'USER' } });
  await prisma.creditBalance.create({ data: { userId: user.id, amount: 0 } });

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '30d' });
  res.status(201).json({ token, user: { id: user.id, role: user.role, email: user.email } });
});

// ─── Business User Register ───────────────────────────────────────────────────

router.post('/register/business', async (req: Request, res: Response) => {
  const {
    phone, emailId, emailDomain, password, confirmPassword,
    dateOfBirth, gender, industry,
    businessName, businessRegNumber, businessAddress, businessAddressDetail, contactNumber,
    kakaoId, lineId, wechatId, telegramId,
    referralCode,
  } = req.body;

  if (!phone || !emailId || !emailDomain || !password || !industry ||
      !kakaoId || !lineId || !wechatId || !telegramId) {
    res.status(400).json({ error: '필수 항목을 모두 입력하세요' }); return;
  }
  if (password !== confirmPassword) { res.status(400).json({ error: '비밀번호가 일치하지 않습니다' }); return; }
  if (password.length < 4 || password.length > 12) { res.status(400).json({ error: '비밀번호는 4~12자여야 합니다' }); return; }

  const email = `${emailId}@${emailDomain}`;

  const [existEmail, existPhone] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.businessProfile.findUnique({ where: { phone } }),
  ]);
  if (existEmail) { res.status(409).json({ error: '이미 사용 중인 이메일입니다' }); return; }
  if (existPhone) { res.status(409).json({ error: '이미 등록된 전화번호입니다' }); return; }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { email, passwordHash, role: 'BUSINESS' } });

  await prisma.businessProfile.create({
    data: {
      userId: user.id,
      phone,
      emailId,
      emailDomain,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      gender: gender || undefined,
      industry,
      businessName: businessName || undefined,
      businessRegNumber: businessRegNumber || undefined,
      businessAddress: businessAddress || undefined,
      businessAddressDetail: businessAddressDetail || undefined,
      contactNumber: contactNumber || undefined,
      kakaoId,
      lineId,
      wechatId,
      telegramId,
      referralCode: referralCode || undefined,
    },
  });

  await prisma.creditBalance.create({ data: { userId: user.id, amount: 0 } });

  // 추천 보상: 아무 문자열이나 넣으면 지급되던 구멍이 있어서 막아 둠.
  // 추천코드 표(누가 누구를 추천했는지)를 만들고 휴대폰 인증 뒤에 지급하도록 바꿀 때 다시 켤 것.

  await createNotification(user.id, 'WELCOME', '가입을 환영합니다', '포켓알바 사업자 회원으로 가입하셨습니다.');

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '30d' });
  res.status(201).json({ token, user: { id: user.id, role: user.role, email: user.email } });
});

// ─── Login ────────────────────────────────────────────────────────────────────

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ error: 'email과 password가 필요합니다' }); return; }

  const user = await prisma.user.findUnique({ where: { email: toLoginEmail(String(email)) } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: '이메일 또는 비밀번호가 올바르지 않습니다' }); return;
  }
  if (!user.isActive) { res.status(403).json({ error: '계정이 비활성화되었습니다' }); return; }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '30d' });
  res.json({ token, user: { id: user.id, role: user.role, email: user.email } });
});

// ─── 카카오 로그인(261212) ─────────────────────────────────────────────────────
// 환경변수 KAKAO_REST_KEY(카카오 디벨로퍼스 REST API 키)가 있어야 켜짐. 없으면 /kakao/config 가 enabled:false → 화면은 '준비 중' 안내.
// 흐름: /kakao/start → 카카오 동의 → /kakao/callback(code) → 토큰 교환·내 정보 → 계정 찾기/만들기 → /login?token= 로 돌려보냄.
// 카카오 계정은 email = kakao_<카카오 회원번호>@kakao.manwol (아이디 로그인 주소와 안 겹침), 비밀번호는 무작위(아이디 로그인 불가).
const kakaoRedirect = (req: Request) => `${req.protocol === 'http' && !/localhost|127\.0\.0\.1/.test(req.get('host') || '') ? 'https' : req.protocol}://${req.get('host')}/api/auth/kakao/callback`;
router.get('/kakao/config', (_req, res) => { res.json({ enabled: !!process.env.KAKAO_REST_KEY }); });
router.get('/kakao/start', (req, res) => {
  const key = process.env.KAKAO_REST_KEY;
  if (!key) { res.redirect('/login?kakao=off'); return; }
  const u = new URL('https://kauth.kakao.com/oauth/authorize');
  u.searchParams.set('client_id', key); u.searchParams.set('redirect_uri', kakaoRedirect(req)); u.searchParams.set('response_type', 'code');
  res.redirect(u.toString());
});
router.get('/kakao/callback', async (req, res) => {
  const key = process.env.KAKAO_REST_KEY; const code = String(req.query.code || '');
  if (!key || !code) { res.redirect('/login?kakao=fail'); return; }
  try {
    const body = new URLSearchParams({ grant_type: 'authorization_code', client_id: key, redirect_uri: kakaoRedirect(req), code });
    if (process.env.KAKAO_CLIENT_SECRET) body.set('client_secret', process.env.KAKAO_CLIENT_SECRET);
    const tk = await fetch('https://kauth.kakao.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body }).then(r => r.json()) as { access_token?: string };
    if (!tk.access_token) throw new Error('no token');
    const me = await fetch('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: `Bearer ${tk.access_token}` } }).then(r => r.json()) as { id?: number; properties?: { nickname?: string; profile_image?: string } };
    if (!me.id) throw new Error('no id');
    const email = `kakao_${me.id}@kakao.manwol`;
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const passwordHash = await bcrypt.hash(require('crypto').randomBytes(24).toString('hex'), 10);
      user = await prisma.user.create({ data: { email, passwordHash, role: 'USER', nickname: me.properties?.nickname?.slice(0, 20) || '카카오 회원', avatarUrl: me.properties?.profile_image || null } });
    }
    if (!user.isActive) { res.redirect('/login?kakao=blocked'); return; }
    res.redirect(`/login?token=${encodeURIComponent(sign(user))}`);
  } catch {
    res.redirect('/login?kakao=fail');
  }
});

// ─── 원라인 계정으로 들어오기(261216 한 지갑 · lib/oneline ①) ─────────────────────
// 원라인 라운지 마켓 → https://nightking.kr/?ol=<3분 표> → 화면이 이리로 → 원라인 직원 한 명 = 회원 한 명(olEmployeeId)
// 메일 = ol_<직원id>@oneline.nightking(아이디 로그인과 안 겹침) · 비밀번호 무작위(아이디 로그인 불가) · 표의 n 은 한 번만.
router.post('/oneline', async (req: Request, res: Response) => {
  const v = verifyOlSso(String(req.body?.token || ''));
  if (!v) { res.status(401).json({ error: '원라인에서 다시 열어 주세요' }); return; }
  try { await prisma.olSsoNonce.create({ data: { nonce: v.n } }); }
  catch { res.status(401).json({ error: '원라인에서 다시 열어 주세요' }); return; }
  let user = await prisma.user.findUnique({ where: { olEmployeeId: v.eid } });
  if (!user) {
    const passwordHash = await bcrypt.hash(require('crypto').randomBytes(24).toString('hex'), 10);
    user = await prisma.user.create({ data: {
      email: `ol_${v.eid}@oneline.nightking`, passwordHash, role: 'USER',
      nickname: (v.nick || '원라인 회원').slice(0, 20), olEmployeeId: v.eid, olCompanyId: v.cid || null,
      adultVerifiedAt: new Date(),
    } });
    await prisma.creditBalance.create({ data: { userId: user.id, amount: 0 } }).catch(() => {});
  }
  if (!user.isActive) { res.status(403).json({ error: '이용이 정지된 계정이에요' }); return; }
  // 원라인은 만 19세 이상만 쓰는 앱 — 원라인 계정은 성인 인증 된 것으로(261217 사장 "19세 인증 필요없음")
  if (!user.adultVerifiedAt) user = await prisma.user.update({ where: { id: user.id }, data: { adultVerifiedAt: new Date() } });
  // 오래된 표 흔적 정리(하루 지난 것)
  prisma.olSsoNonce.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600e3) } } }).catch(() => {});
  // 마스터 전환으로 온 표(vm) = 보기만 JWT(olvm) — 포인트 쓰기는 index.ts olViewScope 가 막는다
  const token = v.vm ? jwt.sign({ id: user.id, role: user.role, olvm: true }, process.env.JWT_SECRET!, { expiresIn: '1d' }) : sign(user);
  res.json({ token, user: { id: user.id, role: user.role, email: user.email } });
});

// ─── Me ──────────────────────────────────────────────────────────────────────

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { businessProfile: true, creditBalance: true },
  });
  if (!user) { res.status(404).json({ error: '사용자를 찾을 수 없습니다' }); return; }
  const { passwordHash, ...safe } = user;
  // 원라인 계정 = 포인트는 원라인 포인트(한 지갑) · 못 읽으면 null(화면은 '-')
  if (user.olEmployeeId) {
    const amount = await olBalance(user.olEmployeeId).catch(() => null);
    res.json({ ...safe, oneline: true, creditBalance: amount == null ? null : { ...(user.creditBalance || {}), amount } });
    return;
  }
  res.json(safe);
});

// ─── 새 가입(개인·사업자) + 성인 확인 ─────────────────────────────────────────

function checkIdPw(id: unknown, pw: unknown, pw2: unknown): string | null {
  if (typeof id !== 'string' || !ID_RE.test(id.trim().toLowerCase())) return '아이디는 영문 소문자·숫자·_ 4~20자로 만들어 주세요';
  if (typeof pw !== 'string' || pw.length < 6 || pw.length > 40) return '비밀번호는 6자 이상이에요';
  if (pw !== pw2) return '비밀번호가 서로 달라요';
  return null;
}

// 개인회원: 생년월일로 만 19세 확인 → 가입
router.post('/join/user', async (req: Request, res: Response) => {
  const { loginId, password, confirmPassword, nickname, birthDate, phone, agreeAdult } = req.body ?? {};
  const bad = checkIdPw(loginId, password, confirmPassword);
  if (bad) { res.status(400).json({ error: bad }); return; }
  if (agreeAdult !== true || typeof birthDate !== 'string' || ageOf(birthDate) < 19) { res.status(400).json({ error: '만 19세 이상만 가입할 수 있어요' }); return; }
  const email = toLoginEmail(loginId);
  if (await prisma.user.findUnique({ where: { email } })) { res.status(409).json({ error: '이미 쓰는 아이디예요' }); return; }
  const user = await prisma.user.create({
    data: {
      email, role: 'USER', passwordHash: await bcrypt.hash(password, 10),
      nickname: typeof nickname === 'string' && nickname.trim() ? nickname.trim().slice(0, 20) : null,
      phone: typeof phone === 'string' ? phone.replace(/\D/g, '').slice(0, 11) || null : null,
      birthDate, adultVerifiedAt: new Date(),
    },
  });
  await prisma.creditBalance.create({ data: { userId: user.id, amount: 0 } });
  res.status(201).json({ token: sign(user), user: { id: user.id, role: user.role, email: user.email } });
});

// 사업자회원(업장·부장): 아이디·비번·담당자·연락처·사업자등록증
router.post('/join/business', async (req: Request, res: Response) => {
  const { loginId, password, confirmPassword, managerName, phone, licenseUrl, businessName } = req.body ?? {};
  const bad = checkIdPw(loginId, password, confirmPassword);
  if (bad) { res.status(400).json({ error: bad }); return; }
  const tel = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';
  if (typeof managerName !== 'string' || !managerName.trim()) { res.status(400).json({ error: '담당자명을 적어 주세요' }); return; }
  if (!/^0\d{8,10}$/.test(tel)) { res.status(400).json({ error: '연락처를 확인해 주세요' }); return; }
  if (licenseUrl != null && licenseUrl !== '' && !isOurBlobUrl(licenseUrl, 'image') && !(typeof licenseUrl === 'string' && /^\/uploads\/[\w.-]+$/.test(licenseUrl))) {
    res.status(400).json({ error: '사업자등록증 파일을 다시 올려 주세요' }); return;
  }
  const email = toLoginEmail(loginId);
  const [e1, e2] = await Promise.all([prisma.user.findUnique({ where: { email } }), prisma.businessProfile.findUnique({ where: { phone: tel } })]);
  if (e1) { res.status(409).json({ error: '이미 쓰는 아이디예요' }); return; }
  if (e2) { res.status(409).json({ error: '이미 가입된 연락처예요' }); return; }
  const user = await prisma.user.create({
    data: { email, role: 'BUSINESS', passwordHash: await bcrypt.hash(password, 10), nickname: managerName.trim().slice(0, 20), phone: tel, adultVerifiedAt: new Date() },
  });
  await prisma.businessProfile.create({
    data: {
      userId: user.id, phone: tel, emailId: loginId.trim().toLowerCase(), emailDomain: ID_DOMAIN, industry: 'PARTNER',
      managerName: managerName.trim().slice(0, 20), contactNumber: tel, licenseUrl: licenseUrl || null,
      businessName: typeof businessName === 'string' ? businessName.trim().slice(0, 40) || null : null,
      kakaoId: '', lineId: '', wechatId: '', telegramId: '',
    },
  });
  await prisma.creditBalance.create({ data: { userId: user.id, amount: 0 } });
  await createNotification(user.id, 'WELCOME', '가입을 환영합니다', '사업자 회원으로 가입하셨어요. 업장 등록이나 부장 공고를 올려 보세요.');
  res.status(201).json({ token: sign(user), user: { id: user.id, role: user.role, email: user.email } });
});

// 이미 있는 계정의 성인 확인 (생년월일)
router.post('/adult', authenticate, async (req: AuthRequest, res: Response) => {
  const { birthDate, agree } = req.body ?? {};
  if (agree !== true || typeof birthDate !== 'string' || ageOf(birthDate) < 19) { res.status(400).json({ error: '만 19세 이상만 이용할 수 있어요' }); return; }
  await prisma.user.update({ where: { id: req.user!.id }, data: { birthDate, adultVerifiedAt: new Date() } });
  res.json({ ok: true });
});

// 사업자등록증 사진 (가입 직후 올림)
router.post('/business-license', authenticate, async (req: AuthRequest, res: Response) => {
  const url = req.body?.licenseUrl;
  if (!isOurBlobUrl(url, 'image') && !(typeof url === 'string' && /^\/uploads\/[\w.-]+$/.test(url))) { res.status(400).json({ error: '파일을 다시 올려 주세요' }); return; }
  const r = await prisma.businessProfile.updateMany({ where: { userId: req.user!.id }, data: { licenseUrl: url } });
  if (r.count === 0) { res.status(404).json({ error: '사업자회원이 아니에요' }); return; }
  res.json({ ok: true });
});

router.get('/id-check', async (req: Request, res: Response) => {
  const id = String(req.query.id ?? '').trim().toLowerCase();
  if (!ID_RE.test(id)) { res.json({ ok: false, reason: '영문 소문자·숫자·_ 4~20자' }); return; }
  const used = await prisma.user.findUnique({ where: { email: toLoginEmail(id) }, select: { id: true } });
  res.json({ ok: !used, reason: used ? '이미 쓰는 아이디예요' : '' });
});

// ─── Verify Referral Code ─────────────────────────────────────────────────────

router.post('/verify-referral', async (req: Request, res: Response) => {
  const { code } = req.body;
  if (!code) { res.status(400).json({ error: '코드를 입력하세요' }); return; }

  // 추천 보상은 현재 중지 (위 register/business 주석 참고)
  res.json({ valid: false, reward: 0, message: '추천코드 보상은 준비 중이에요.' });
});

export default router;
