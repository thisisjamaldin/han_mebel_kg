import { createHash } from 'node:crypto';

export const allowedTypes = new Set(['image/jpeg','image/png','image/webp','video/mp4','video/quicktime']);
export function validMedia(type, size) {
  return allowedTypes.has(type) && Number.isSafeInteger(size) && size > 0 && size <= 14 * 1024 * 1024;
}
export function postUrl(value) {
  let u;
  try { u = new URL(value); } catch { throw new Error('Enter a valid Instagram post URL.'); }
  if (u.protocol !== 'https:' || !['instagram.com','www.instagram.com'].includes(u.hostname) ||
      u.port || u.username || u.password || !/^\/(p|reel)\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))
    throw new Error('Use an https://www.instagram.com/p/ or /reel/ link.');
  return 'https://www.instagram.com' + u.pathname.replace(/\/?$/, '/');
}
export function fingerprint(thread, message) {
  return createHash('sha256').update(thread + '\0' + message).digest('hex');
}
export function captionText(s) {
  if (typeof s !== 'string' || !s.trim() || s.length > 2200) throw new Error('Caption must contain 1–2200 characters.');
  return s.trim();
}
export function localHost(host, port) {
  return host === '127.0.0.1:' + port || host === 'localhost:' + port;
}
