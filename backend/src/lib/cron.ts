import cron from 'node-cron';
import prisma from './prisma';
import { createNotification } from './notifications';
import { InsufficientCreditsError, runTx, spendCredits } from './credits';

const kstParts = (ms: number) => {
  const k = new Date(ms + 9 * 3600 * 1000);
  return { date: k.toISOString().slice(0, 10), time: k.toISOString().slice(11, 16) };
};

// 1분마다 한 번: 로컬은 node-cron, 운영(Vercel)은 Vercel Cron 이 /api/cron/tick 을 부름
export function startJumpScheduler() {
  // 로컬도 운영 DB 를 같이 쓰므로 기본은 끔 (운영은 Vercel Cron). 로컬에서 돌려보려면 RUN_LOCAL_CRON=1
  if (process.env.RUN_LOCAL_CRON !== '1') { console.log('[Cron] local scheduler off (RUN_LOCAL_CRON=1 to enable)'); return; }
  cron.schedule('* * * * *', () => { runSchedulerTick().catch(e => console.error('[Cron]', e)); });
  console.log('[Cron] Jump scheduler started');
}

export async function runSchedulerTick() {
  {
    // 서버 시간대와 상관없이 한국 시각 기준
    const nowMs = Date.now();
    const { date: today, time: currentTime } = kstParts(nowMs);
    const now = new Date(nowMs);
    // 크론이 몇 분 늦거나 한 번 건너뛰어도 놓치지 않게 최근 5분 안의 시간대를 봄
    const recentKeys = new Set(Array.from({ length: 6 }, (_, i) => { const p = kstParts(nowMs - i * 60000); return `${p.date} ${p.time}`; }));

    try {
      const activeJumps = await prisma.jumpSetting.findMany({
        where: { isActive: true },
        include: {
          jobPost: { select: { id: true, title: true, status: true } },
          businessProfile: {
            select: {
              userId: true,
            },
          },
        },
      });

      for (const jump of activeJumps) {
        // Reset daily count on new day
        if (jump.lastResetDate !== today) {
          await prisma.jumpSetting.update({
            where: { id: jump.id },
            data: { todayCount: 0, lastResetDate: today },
          });
          jump.todayCount = 0;
        }

        let slots: string[] = [];
        try { slots = JSON.parse(jump.timeSlots); } catch { continue; }
        // 오늘 날짜의 시간대 중 최근 5분 안에 있고 아직 안 쏜 것 (가장 늦은 것 하나)
        const due = slots.map(s => `${today} ${s}`).filter(k => recentKeys.has(k) && k > (jump.lastSlotKey ?? '')).sort().pop();
        if (!due) continue;
        if (jump.todayCount >= jump.maxPerDay) continue;
        if (jump.jobPost.status !== 'APPROVED') continue;
        // 같은 시간대를 두 번 쏘지 않게 먼저 선점 (크론 두 번 겹쳐도 하나만 통과)
        const claim = await prisma.jumpSetting.updateMany({
          where: { id: jump.id, OR: [{ lastSlotKey: null }, { lastSlotKey: { lt: due } }] },
          data: { lastSlotKey: due },
        });
        if (claim.count === 0) continue;

        const config = await prisma.systemConfig.findUnique({ where: { key: 'jump_credit_cost' } });
        const cost = config ? parseInt(config.value) : 10;
        const userId = jump.businessProfile.userId;

        let newBalance: number;
        try {
          newBalance = await runTx(async tx => {
            const after = await spendCredits(tx, userId, cost, { type: 'JUMP', note: `Auto jump ${due.slice(11)}`, jobPostId: jump.jobPostId });
            await tx.jobPost.update({ where: { id: jump.jobPostId }, data: { jumpedAt: new Date() } });
            await tx.jumpSetting.update({ where: { id: jump.id }, data: { todayCount: { increment: 1 } } });
            return after;
          });
        } catch (e) {
          if (!(e instanceof InsufficientCreditsError)) throw e;
          await prisma.jumpSetting.update({ where: { id: jump.id }, data: { isActive: false } });
          await createNotification(userId, 'CREDIT_ZERO', '크레딧 부족', '크레딧이 부족하여 자동 점프가 중지되었습니다. 충전 후 다시 활성화하세요.');
          continue;
        }

        // Alert logic
        const alertCfg = await prisma.systemConfig.findUnique({ where: { key: 'credit_alert_threshold' } });
        const threshold = alertCfg ? parseInt(alertCfg.value) : 20;

        if (newBalance === 0) {
          await createNotification(userId, 'CREDIT_ZERO', '크레딧 소진', '크레딧이 모두 소진되었습니다. 자동 점프가 중지됩니다.');
          await prisma.jumpSetting.update({ where: { id: jump.id }, data: { isActive: false } });
        } else if (newBalance <= threshold) {
          await createNotification(userId, 'CREDIT_LOW', '크레딧 부족 경고', `크레딧 잔액이 ${newBalance}개 남았습니다. 충전을 권장합니다.`);
        }
      }
    } catch (err) {
      console.error('[Cron] Jump scheduler error:', err);
    }

    // ── Map billing ──────────────────────────────────────────────────────────
    try {
      const mapCostCfg = await prisma.systemConfig.findUnique({ where: { key: 'map_credit_cost_per_hour' } });
      const intervalCfg = await prisma.systemConfig.findUnique({ where: { key: 'map_billing_interval_minutes' } });
      const mapCost = mapCostCfg ? parseInt(mapCostCfg.value) : 5;
      const intervalMs = (intervalCfg ? parseInt(intervalCfg.value) : 60) * 60 * 1000;

      const activeMapSettings = await prisma.mapSetting.findMany({
        where: { isActive: true },
        include: {
          businessProfile: {
            select: {
              userId: true,
            },
          },
        },
      });

      for (const ms of activeMapSettings) {
        const lastCharged = ms.lastChargedAt ? ms.lastChargedAt.getTime() : 0;
        if (now.getTime() - lastCharged < intervalMs) continue;

        const userId = ms.businessProfile.userId;

        let newBalance: number;
        try {
          newBalance = await runTx(async tx => {
            // 크론이 겹쳐 돌아도 한 번만 과금 (마지막 과금 시각이 그대로일 때만 통과)
            const claim = await tx.mapSetting.updateMany({
              where: { id: ms.id, lastChargedAt: ms.lastChargedAt },
              data: { lastChargedAt: now },
            });
            if (claim.count === 0) throw new Error('MAP_ALREADY_CHARGED');
            return spendCredits(tx, userId, mapCost, { type: 'MAP', note: '지도 노출 크레딧 차감' });
          });
        } catch (e: any) {
          if (e?.message === 'MAP_ALREADY_CHARGED') continue;
          if (!(e instanceof InsufficientCreditsError)) throw e;
          await prisma.mapSetting.update({ where: { id: ms.id }, data: { isActive: false } });
          await createNotification(userId, 'CREDIT_ZERO', '맵 노출 중지', '크레딧 부족으로 지도 노출이 중지되었습니다. 충전 후 다시 활성화하세요.');
          continue;
        }

        if (newBalance === 0) {
          await prisma.mapSetting.update({ where: { id: ms.id }, data: { isActive: false } });
          await createNotification(userId, 'CREDIT_ZERO', '크레딧 소진', '크레딧이 소진되어 지도 노출이 중지되었습니다.');
        } else if (newBalance <= 20) {
          await createNotification(userId, 'CREDIT_LOW', '크레딧 부족 경고', `크레딧 잔액이 ${newBalance}개 남았습니다. 충전을 권장합니다.`);
        }
      }
    } catch (mapErr) {
      console.error('[Cron] Map billing error:', mapErr);
    }

    // ── 게시 기간 끝난 공고 만료 ───────────────────────────────────────────────
    try {
      const expired = await prisma.jobPost.findMany({
        where: { status: 'APPROVED', expiresAt: { lt: now } },
        select: { id: true, title: true, businessProfile: { select: { userId: true } } },
        take: 200,
      });
      for (const j of expired) {
        const r = await prisma.jobPost.updateMany({ where: { id: j.id, status: 'APPROVED' }, data: { status: 'EXPIRED' } });
        if (r.count === 0) continue;
        await prisma.jumpSetting.updateMany({ where: { jobPostId: j.id }, data: { isActive: false } });
        await createNotification(j.businessProfile.userId, 'JOB_EXPIRED', '공고 기간 만료', `'${j.title}' 공고의 게시 기간이 끝났습니다.`);
      }
    } catch (expErr) {
      console.error('[Cron] Expire error:', expErr);
    }
    // ── 개인정보: 예약일 다음날 지난 예약의 휴대폰 번호 지우기 ─────────────────
    try {
      await prisma.reservation.updateMany({
        where: { phone: { not: null }, startsAt: { lt: new Date(nowMs - 36 * 3600 * 1000) } },
        data: { phone: null },
      });
    } catch (e) {
      console.error('[Cron] phone cleanup error:', e);
    }
    void currentTime;
  }
}
