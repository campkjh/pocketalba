import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

declare global {
  interface Window { naver: any; }
}

function loadNaverMapScript(clientId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.naver?.maps) { resolve(); return; }
    const script = document.createElement('script');
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpClientId=${clientId}&submodules=geocoder`;
    script.onload = () => resolve();
    script.onerror = () => reject();
    document.head.appendChild(script);
  });
}

export default function MapSettings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const [setting, setSetting] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [costPerInterval, setCostPerInterval] = useState(5);
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [lat, setLat] = useState(37.5665);
  const [lng, setLng] = useState(126.9780);
  const [markerTitle, setMarkerTitle] = useState('');
  const [markerDesc, setMarkerDesc] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mapError, setMapError] = useState('');
  const [mapReady, setMapReady] = useState(false);

  const bp = user?.businessProfile;

  useEffect(() => {
    api.get('/map/my').then(r => {
      const { setting: s, balance: b, costPerInterval: c, intervalMinutes: im } = r.data;
      setBalance(b);
      setCostPerInterval(c);
      setIntervalMinutes(im);
      if (s) {
        setSetting(s);
        setLat(s.lat || 37.5665);
        setLng(s.lng || 126.9780);
        setMarkerTitle(s.markerTitle || '');
        setMarkerDesc(s.markerDesc || '');
        setIsActive(s.isActive || false);
      } else {
        setMarkerTitle(bp?.businessName || '');
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;
    if (!clientId || clientId === 'YOUR_NAVER_CLIENT_ID') {
      setMapError('VITE_NAVER_MAP_CLIENT_ID가 설정되지 않았습니다.');
      return;
    }
    loadNaverMapScript(clientId).then(() => {
      if (!mapRef.current) return;
      const center = new window.naver.maps.LatLng(lat, lng);
      const map = new window.naver.maps.Map(mapRef.current, {
        center,
        zoom: 15,
        mapTypeControl: false,
      });
      mapInstance.current = map;

      const marker = new window.naver.maps.Marker({
        position: center,
        map,
        draggable: true,
      });
      markerRef.current = marker;
      setMapReady(true);

      window.naver.maps.Event.addListener(marker, 'dragend', (e: any) => {
        setLat(e.coord.lat());
        setLng(e.coord.lng());
      });
      window.naver.maps.Event.addListener(map, 'click', (e: any) => {
        marker.setPosition(e.coord);
        setLat(e.coord.lat());
        setLng(e.coord.lng());
      });
    }).catch(() => setMapError('지도를 불러오는 데 실패했습니다.'));
  }, []);

  // Sync marker when lat/lng changes from geocode
  function moveMarker(newLat: number, newLng: number) {
    setLat(newLat);
    setLng(newLng);
    if (mapInstance.current && markerRef.current) {
      const pos = new window.naver.maps.LatLng(newLat, newLng);
      markerRef.current.setPosition(pos);
      mapInstance.current.setCenter(pos);
    }
  }

  function geocodeAddress() {
    const address = bp?.businessAddress;
    if (!address) { setError('사업자 프로필에 주소가 없습니다.'); return; }
    if (!window.naver?.maps?.Service) { setError('지도가 아직 로딩 중입니다.'); return; }
    window.naver.maps.Service.geocode({ query: address }, (status: any, response: any) => {
      if (status !== window.naver.maps.Service.Status.OK) {
        setError('주소를 찾을 수 없습니다. 지도를 직접 클릭해 위치를 설정하세요.');
        return;
      }
      const item = response.v2.addresses[0];
      if (item) {
        moveMarker(parseFloat(item.y), parseFloat(item.x));
        setError('');
      }
    });
  }

  async function handleSave() {
    setLoading(true); setError('');
    try {
      const r = await api.put('/map/my', { lat, lng, markerTitle, markerDesc, isActive });
      setSetting(r.data);
      alert('저장되었습니다.');
      navigate('/business/dashboard');
    } catch (e: any) {
      setError(e.response?.data?.error || '저장 실패');
    } finally { setLoading(false); }
  }

  const intervalLabel = intervalMinutes >= 60
    ? `${intervalMinutes / 60}시간`
    : `${intervalMinutes}분`;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/business/dashboard')} className="text-gray-400 hover:text-gray-600">← 뒤로</button>
        <h1 className="text-2xl font-bold">지도 노출 설정</h1>
      </div>

      {/* Credit info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-xs text-gray-500 mb-1">크레딧 잔액</p>
          <p className="text-xl font-bold text-rose-500">{balance.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">차감 단가</p>
          <p className="text-xl font-bold text-gray-700">{costPerInterval} CR</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">차감 주기</p>
          <p className="text-xl font-bold text-gray-700">{intervalLabel}마다</p>
        </div>
      </div>

      {/* Activate toggle */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold">지도 노출 {isActive ? '활성화됨' : '비활성화됨'}</p>
            <p className="text-xs text-gray-500 mt-0.5">{intervalLabel}마다 {costPerInterval} 크레딧 자동 차감</p>
          </div>
          <button
            onClick={() => setIsActive(p => !p)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${isActive ? 'bg-rose-500' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${isActive ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>

      {/* Marker info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5 space-y-3">
        <h2 className="font-semibold">마커 정보</h2>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">표시 이름</label>
          <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            value={markerTitle} onChange={e => setMarkerTitle(e.target.value)} placeholder="지도에 표시될 업체명" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">한줄 소개</label>
          <input className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            value={markerDesc} onChange={e => setMarkerDesc(e.target.value)} placeholder="마커 클릭 시 표시될 소개 문구" />
        </div>
      </div>

      {/* Map */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">위치 설정</h2>
          {bp?.businessAddress && mapReady && (
            <button onClick={geocodeAddress} className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg font-medium">
              📍 내 주소로 이동
            </button>
          )}
        </div>
        <p className="text-xs text-gray-400 mb-3">지도를 클릭하거나 마커를 드래그하여 위치를 설정하세요.</p>
        {mapError ? (
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-700">{mapError}</div>
        ) : (
          <div ref={mapRef} className="w-full rounded-xl overflow-hidden border border-gray-200" style={{ height: '360px' }} />
        )}
        <div className="flex gap-4 mt-3 text-xs text-gray-500">
          <span>위도: <span className="font-mono font-medium">{lat.toFixed(6)}</span></span>
          <span>경도: <span className="font-mono font-medium">{lng.toFixed(6)}</span></span>
        </div>
      </div>

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      <div className="flex gap-3">
        <button onClick={() => navigate('/business/dashboard')} className="flex-1 border border-gray-300 py-3 rounded-xl text-sm font-medium hover:bg-gray-50">취소</button>
        <button onClick={handleSave} disabled={loading} className="flex-1 bg-rose-500 text-white py-3 rounded-xl font-bold hover:bg-rose-600 transition disabled:opacity-50">
          {loading ? '저장 중...' : '설정 저장'}
        </button>
      </div>
    </div>
  );
}
