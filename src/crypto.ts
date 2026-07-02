import type { DiaryEntry } from './types';

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const iterations = 210_000;

const bytesToBase64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes));

const base64ToBytes = (value: string) =>
  Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

export const randomId = () => crypto.randomUUID();

export const randomSalt = () => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
};

const importPassword = (secret: string) =>
  crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, [
    'deriveBits',
    'deriveKey',
  ]);

export async function hashSecret(secret: string, salt: string) {
  const key = await importPassword(secret);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(salt),
      iterations,
      hash: 'SHA-256',
    },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

export async function deriveDiaryKey(password: string, salt: string) {
  const key = await importPassword(password);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(salt),
      iterations,
      hash: 'SHA-256',
    },
    key,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function createDiaryDataKey() {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
}

export async function wrapDiaryDataKey(dataKey: CryptoKey, secret: string, salt: string) {
  const wrappingKey = await deriveDiaryKey(secret, salt);
  const rawKey = await crypto.subtle.exportKey('raw', dataKey);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, wrappingKey, rawKey);
  return {
    cipherText: bytesToBase64(new Uint8Array(wrapped)),
    iv: bytesToBase64(iv),
  };
}

export async function unwrapDiaryDataKey(cipherText: string, iv: string, secret: string, salt: string) {
  const wrappingKey = await deriveDiaryKey(secret, salt);
  const rawKey = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(iv) },
    wrappingKey,
    base64ToBytes(cipherText),
  );
  return crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM' }, true, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptEntry(entry: DiaryEntry, key: CryptoKey) {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(JSON.stringify(entry)),
  );

  return {
    cipherText: bytesToBase64(new Uint8Array(cipher)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptEntry(cipherText: string, iv: string, key: CryptoKey) {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(iv) },
    key,
    base64ToBytes(cipherText),
  );
  return JSON.parse(decoder.decode(plain)) as DiaryEntry;
}
