import cron from 'node-cron';
import prisma from './prisma';
import { createNotification } from './notifications';

// Runs every minute — checks if any active jump should fire at current HH:MM
export function startJumpScheduler() {
  cron.schedule('* * * * *', async () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const currentTime = `${hh}:${mm}`;
    const today = now.toISOString().split('T')[0];

    try {
      const activeJumps = await prisma.jumpSetting.findMany({
        where: { isActive: true },
        include: {
          jobPost: { select: { id: true, title: true, status: true } },
          businessProfile: {
            select: {
              userId: true,
              user: { select: { creditBalance: true } },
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
        const balance = jump.businessProfile.user.creditBalance;

        if (!balance || balance.amount < cost) {
          await prisma.jumpSetting.update({ where: { id: jump.id }, data: { isActive: false } });
          await createNotification(userId, 'CREDIT_ZERO', '크레딧 부족', '크레딧이 부족하여 자동 점프가 중지되었습니다. 충전 후 다시 활성화하세요.');
          continue;
        }

        const newBalance = balance.amount - cost;

        await prisma.$transaction([
          prisma.creditBalance.update({ where: { userId }, data: { amount: newBalance } }),
          prisma.creditLog.create({
            data: { userId, type: 'JUMP', amount: -cost, balanceAfter: newBalance, jobPostId: jump.jobPostId, note: `Auto jump ${currentTime}` },
          }),
          prisma.jobPost.update({ where: { id: jump.jobPostId }, data: { jumpedAt: new Date() } }),
          prisma.jumpSetting.update({ where: { id: jump.id }, data: { todayCount: jump.todayCount + 1 } }),
        ]);

        // Update balance reference for alert checks
        balance.amount = newBalance;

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
              user: { select: { creditBalance: true } },
            },
          },
        },
      });

      for (const ms of activeMapSettings) {
        const lastCharged = ms.lastChargedAt ? ms.lastChargedAt.getTime() : 0;
        if (now.getTime() - lastCharged < intervalMs) continue;

        const userId = ms.businessProfile.userId;
        const balance = ms.businessProfile.user.creditBalance;

        if (!balance || balance.amount < mapCost) {
          await prisma.mapSetting.update({ where: { id: ms.id }, data: { isActive: false } });
          await createNotification(userId, 'CREDIT_ZERO', '맵 노출 중지', '크레딧 부족으로 지도 노출이 중지되었습니다. 충전 후 다시 활성화하세요.');
          continue;
        }

        const newBalance = balance.amount - mapCost;
        await prisma.$transaction([
          prisma.creditBalance.update({ where: { userId }, data: { amount: newBalance } }),
          prisma.creditLog.create({
            data: { userId, type: 'MAP', amount: -mapCost, balanceAfter: newBalance, note: '지도 노출 크레딧 차감' },
          }),
          prisma.mapSetting.update({ where: { id: ms.id }, data: { lastChargedAt: now } }),
        ]);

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
