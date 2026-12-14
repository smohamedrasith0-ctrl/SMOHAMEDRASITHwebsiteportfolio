const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function randomSecretHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `pbkdf2$${toHex(salt)}$${toHex(new Uint8Array(derivedBits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith('pbkdf2$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const salt = fromHex(parts[1]);
  const expected = fromHex(parts[2]);

  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return timingSafeEqual(new Uint8Array(derivedBits), expected);
}

export interface TokenPayload {
  sub: number;
  username: string;
  scope?: 'admin' | 'portfolio';
  pwdVer?: string;
  exp: number;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signAdminToken(payload: Omit<TokenPayload, 'exp'>, secret: string, ttlSeconds = 86400): Promise<string> {
  const fullPayload: TokenPayload = {
    scope: 'admin',
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = base64UrlEncode(textEncoder.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey(secret);
  const signature = await globalThis.crypto.subtle.sign('HMAC', key, textEncoder.encode(encodedPayload));
  return `${encodedPayload}.${base64UrlEncode(new Uint8Array(signature))}`;
}

export async function verifyAdminToken(token: string, secret: string): Promise<TokenPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, encodedSig] = parts;
    const key = await importHmacKey(secret);
    const sigBytes = base64UrlDecode(encodedSig);
    const valid = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes as unknown as BufferSource,
      textEncoder.encode(encodedPayload)
    );
    if (!valid) return null;
    const payload = JSON.parse(textDecoder.decode(base64UrlDecode(encodedPayload))) as TokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

const ALLOWED_IMAGE_EXTS: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

const ALLOWED_VIDEO_EXTS: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v',
  ogg: 'video/ogg',
};

export interface ParsedUpload {
  bytes: Uint8Array;
  ext: string;
  contentType: string;
  mediaType: 'image' | 'video';
  uniqueName: string;
}

export function parseAndValidateUpload(payload: string, filename?: string): ParsedUpload {
  let base64Data = payload;
  let ext = '';
  let mediaType: 'image' | 'video' = 'image';
  let contentType = 'application/octet-stream';

  const dataUrlMatch = payload.match(/^data:(image|video)\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    mediaType = dataUrlMatch[1] as 'image' | 'video';
    const rawSubtype = dataUrlMatch[2].toLowerCase();
    base64Data = dataUrlMatch[3];
    if (rawSubtype === 'quicktime') ext = 'mov';
    else if (rawSubtype === 'x-m4v') ext = 'm4v';
    else if (rawSubtype === 'svg+xml') ext = 'svg';
    else ext = rawSubtype.split('+')[0];
  } else if (filename && filename.includes('.')) {
    ext = filename.split('.').pop()!.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  if (ext in ALLOWED_IMAGE_EXTS) {
    mediaType = 'image';
    contentType = ALLOWED_IMAGE_EXTS[ext];
  } else if (ext in ALLOWED_VIDEO_EXTS) {
    mediaType = 'video';
    contentType = ALLOWED_VIDEO_EXTS[ext];
  } else {
    throw new Error('Unsupported file format. Please upload PNG, JPG, WebP, GIF, SVG, MP4, WebM, or MOV files.');
  }

  const bytes = base64ToUint8Array(base64Data);
  const maxSize = mediaType === 'video' ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (bytes.byteLength > maxSize) {
    throw new Error(mediaType === 'video' ? 'Video exceeds 50MB limit.' : 'Image exceeds 10MB limit.');
  }

  const prefix = mediaType === 'video' ? 'vid' : 'img';
  const rand = randomSecretHex(4);
  const uniqueName = `${prefix}_${Date.now()}_${rand}.${ext}`;

  return { bytes, ext, contentType, mediaType, uniqueName };
}

export function getContentTypeForKey(key: string): string {
  const ext = key.split('.').pop()?.toLowerCase() || '';
  return ALLOWED_IMAGE_EXTS[ext] || ALLOWED_VIDEO_EXTS[ext] || 'application/octet-stream';
}
