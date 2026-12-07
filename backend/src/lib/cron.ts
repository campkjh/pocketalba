import cron from 'node-cron';
import prisma from './prisma';
import { createNotification } from './notifications';
import { InsufficientCreditsError, runTx, spendCredits } from './credits';

// Runs every minute — checks if any active jump should fire at current HH:MM
export function startJumpScheduler() {
  cron.schedule('* * * * *', async () => {
    // 서버 시간대와 상관없이 한국 시각 기준
    const kst = new Date(Date.now() + 9 * 3600 * 1000);
    const hh = String(kst.getUTCHours()).padStart(2, '0');
    const mm = String(kst.getUTCMinutes()).padStart(2, '0');
    const currentTime = `${hh}:${mm}`;
    const today = kst.toISOString().slice(0, 10);
    const now = new Date();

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

        const slots: string[] = JSON.parse(jump.timeSlots);
        if (!slots.includes(currentTime)) continue;
        if (jump.todayCount >= jump.maxPerDay) continue;
        if (jump.jobPost.status !== 'APPROVED') continue;

        const config = await prisma.systemConfig.findUnique({ where: { key: 'jump_credit_cost' } });
        const cost = config ? parseInt(config.value) : 10;
        const userId = jump.businessProfile.userId;

        let newBalance: number;
        try {
          newBalance = await runTx(async tx => {
            const after = await spendCredits(tx, userId, cost, { type: 'JUMP', note: `Auto jump ${currentTime}`, jobPostId: jump.jobPostId });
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
            const after = await spendCredits(tx, userId, mapCost, { type: 'MAP', note: '지도 노출 크레딧 차감' });
            await tx.mapSetting.update({ where: { id: ms.id }, data: { lastChargedAt: now } });
            return after;
          });
        } catch (e) {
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
  });

  console.log('[Cron] Jump scheduler started');
}
