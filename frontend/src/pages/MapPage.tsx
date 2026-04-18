import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MapPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // 페이지 진입 시 알림
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-5">
        <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
      </div>
      <h2 className="text-xl font-bold text-gray-800 mb-2">곧 서비스 예정입니다</h2>
      <p className="text-gray-500 text-sm mb-6">조금만 기다려주세요.<br />더 나은 서비스로 찾아뵙겠습니다.</p>
      <button
        onClick={() => navigate(-1)}
        className="px-6 py-2.5 bg-[#2B313D] text-white text-sm font-medium rounded-xl hover:bg-[#1a1f27] transition-colors"
      >
        돌아가기
      </button>
    </div>
  );
}
