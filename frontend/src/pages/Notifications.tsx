import { useEffect, useState } from 'react';
import api from '../lib/api';

export default function Notifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [tab, setTab] = useState<'notifications' | 'messages'>('notifications');

  useEffect(() => {
    api.get('/notifications').then(r => setNotifications(r.data.notifications ?? [])).catch(() => {});
    api.get('/messages').then(r => setMessages(r.data.messages ?? [])).catch(() => {});
  }, []);

  async function markAllRead() {
    if (tab === 'notifications') {
      await api.patch('/notifications/read-all').catch(() => {});
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } else {
      await api.patch('/messages/read-all').catch(() => {});
      setMessages(prev => prev.map(m => ({ ...m, isRead: true })));
    }
  }

  async function markRead(id: string) {
    if (tab === 'notifications') {
      await api.patch(`/notifications/${id}/read`).catch(() => {});
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } else {
      await api.patch(`/messages/${id}/read`).catch(() => {});
      setMessages(prev => prev.map(m => m.id === id ? { ...m, isRead: true } : m));
    }
  }

  const items = tab === 'notifications' ? notifications : messages;
  const unreadCount = items.filter(i => !i.isRead).length;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">알림 & 메시지</h1>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-sm text-rose-500 hover:underline">
            모두 읽음 처리
          </button>
        )}
      </div>

      {/* Tab */}
      <div className="flex border-b border-gray-200 mb-6">
        {(['notifications', 'messages'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition ${tab === t ? 'border-rose-500 text-rose-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            {t === 'notifications' ? '알림' : '메시지'}
            {t === 'notifications' && notifications.filter(n => !n.isRead).length > 0 && (
              <span className="ml-2 bg-rose-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {notifications.filter(n => !n.isRead).length}
              </span>
            )}
            {t === 'messages' && messages.filter(m => !m.isRead).length > 0 && (
              <span className="ml-2 bg-rose-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {messages.filter(m => !m.isRead).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          {tab === 'notifications' ? '알림이 없습니다' : '메시지가 없습니다'}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <div
              key={item.id}
              onClick={() => !item.isRead && markRead(item.id)}
              className={`bg-white rounded-xl border shadow-sm p-4 cursor-pointer transition ${!item.isRead ? 'border-rose-200 bg-rose-50' : 'border-gray-100 hover:shadow-md'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  {!item.isRead && (
                    <span className="inline-block w-2 h-2 bg-rose-500 rounded-full mr-2 mb-0.5" />
                  )}
                  <p className={`text-sm ${!item.isRead ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                    {item.title || item.subject}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{item.body || item.content}</p>
                </div>
                <p className="text-xs text-gray-400 whitespace-nowrap">
                  {new Date(item.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
