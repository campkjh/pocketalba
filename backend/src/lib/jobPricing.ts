// 공고 게시 기간별 크레딧. 14일 가격 = 관리자 설정 job_post_credit_cost (0 이면 무료),
// 긴 기간은 그 배수(30일 2배, 60일 3.6배, 90일 5배 — 기존 화면 표와 같음)
import prisma from './prisma';

const MULT: { days: number; mult: number }[] = [
  { days: 14, mult: 1 }, { days: 30, mult: 2 }, { days: 60, mult: 3.6 }, { days: 90, mult: 5 },
];

export async function jobPricing(): Promise<{ days: number; credits: number }[]> {
  const cfg = await prisma.systemConfig.findUnique({ where: { key: 'job_post_credit_cost' } });
  const n = cfg ? parseInt(cfg.value) : NaN;
  const base = Number.isFinite(n) && n >= 0 ? n : 100;
  return MULT.map(m => ({ days: m.days, credits: Math.round(base * m.mult) }));
}
