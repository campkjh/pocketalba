export interface PostcodeResult {
  zonecode: string;       // 우편번호
  address: string;        // 도로명 주소
  roadAddress: string;    // 도로명 주소
  jibunAddress: string;   // 지번 주소
  sido: string;           // 시/도 (예: 서울, 부산)
  sigungu: string;        // 시/군/구
  bname: string;          // 법정동/읍면
}

declare global {
  interface Window {
    daum: {
      Postcode: new (options: {
        oncomplete: (data: PostcodeResult) => void;
        width?: string | number;
        height?: string | number;
      }) => { open: () => void };
    };
  }
}

export function openPostcode(onComplete: (result: PostcodeResult) => void) {
  if (!window.daum?.Postcode) {
    alert('주소 검색 서비스를 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
    return;
  }
  new window.daum.Postcode({ oncomplete: onComplete }).open();
}
