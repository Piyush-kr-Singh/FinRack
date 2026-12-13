const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64e(buf) {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

export function b64d(str) {
  const s = atob(str);
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}

export async function deriveKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptJSON(obj, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(JSON.stringify(obj))
  );
  return {
    __enc: 1,
    alg: 'AES-GCM-256/PBKDF2-SHA256-250k',
    salt: b64e(salt),
    iv: b64e(iv),
    ct: b64e(ct),
  };
}

export async function decryptJSON(env, key) {
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64d(env.iv) },
    key,
    b64d(env.ct)
  );
  return JSON.parse(dec.decode(pt));
}
