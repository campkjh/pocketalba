import prisma from './prisma';

export async function createNotification(
  userId: string,
  type: string,
  title: string,
  message: string,
) {
  return prisma.notification.create({ data: { userId, type, title, message } });
}

export async function createMessage(
  userId: string,
  type: string,
  title: string,
  content: string,
) {
  return prisma.message.create({ data: { userId, type, title, content } });
}
