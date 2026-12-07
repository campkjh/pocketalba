import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';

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

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: '이메일 또는 비밀번호가 올바르지 않습니다' }); return;
  }
  if (!user.isActive) { res.status(403).json({ error: '계정이 비활성화되었습니다' }); return; }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: '30d' });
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
  res.json(safe);
});

// ─── Verify Referral Code ─────────────────────────────────────────────────────

router.post('/verify-referral', async (req: Request, res: Response) => {
  const { code } = req.body;
  if (!code) { res.status(400).json({ error: '코드를 입력하세요' }); return; }

  // 추천 보상은 현재 중지 (위 register/business 주석 참고)
  res.json({ valid: false, reward: 0, message: '추천코드 보상은 준비 중이에요.' });
});

export default router;
