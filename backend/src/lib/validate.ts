// 입력값 검사 공통

/** 링크: 비었으면 null, http(s)면 그대로, 그 밖(javascript: 등)이면 undefined(거절) */
export function safeLinkUrl(v: unknown): string | null | undefined {
  if (v == null || v === '') return null;
  const s = String(v).trim();
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? s : undefined;
  } catch {
    return undefined;
  }
}

/** page/limit 쿼리를 안전한 정수로 (NaN·음수·과도한 값 막기) */
export function pageParams(page: unknown, limit: unknown, maxLimit = 50) {
  const p = Math.max(1, Math.min(10000, parseInt(String(page ?? '1'), 10) || 1));
  const l = Math.max(1, Math.min(maxLimit, parseInt(String(limit ?? '20'), 10) || 20));
  return { page: p, limit: l, skip: (p - 1) * l };
}

import sanitizeHtml from 'sanitize-html';

/** 공고 본문 HTML 정화 (스크립트·이벤트 속성·javascript: 링크 제거) */
export function cleanHtml(html: unknown): string {
  return sanitizeHtml(String(html ?? ''), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'u', 's', 'span']),
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'width', 'height'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer nofollow', target: '_blank' }) },
  });
}

/** 폼에서 온 id 목록: keywordIds(반복 필드) 또는 keywords(JSON 문자열) 둘 다 받음 */
export function idList(repeated: unknown, json: unknown): string[] {
  let out: unknown[] = [];
  if (repeated != null && repeated !== '') out = Array.isArray(repeated) ? repeated : [repeated];
  else if (typeof json === 'string' && json.trim()) {
    try { const v = JSON.parse(json); if (Array.isArray(v)) out = v; } catch { /* 무시 */ }
  }
  return [...new Set(out.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 64))].slice(0, 30);
}

import jwt from 'jsonwebtoken';

/** 로그인은 선택인 API 에서 토큰이 있으면 사용자 id */
export function optionalUserId(req: { headers: { authorization?: string } }): string | null {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  try {
    return (jwt.verify(h.slice(7), process.env.JWT_SECRET!) as { id: string }).id;
  } catch {
    return null;
  }
}
