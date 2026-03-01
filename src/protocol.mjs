import b4a from 'b4a';
import sodium from 'sodium-universal';
import { signDetached, verifyDetached } from './crypto.mjs';

const PUBLIC_KEY_BYTES = sodium.crypto_sign_PUBLICKEYBYTES;
const SECRET_KEY_BYTES = sodium.crypto_sign_SECRETKEYBYTES;
const SIGNATURE_BYTES = sodium.crypto_sign_BYTES;
export const MESSAGE_VERSION = 1;

function assertHexString(value, expectedBytes, label) {
  if (typeof value !== 'string') throw new TypeError(`${label} must be a hex string`);
  if (value.length !== expectedBytes * 2) {
    throw new Error(`${label} must be ${expectedBytes * 2} hex chars`);
  }
  const out = b4a.from(value, 'hex');
  if (out.length !== expectedBytes) throw new Error(`${label} is invalid`);
  return out;
}

function normalizePublicKey(publicKey) {
  if (typeof publicKey === 'string') return assertHexString(publicKey, PUBLIC_KEY_BYTES, 'publicKey');
  if (b4a.isBuffer(publicKey) || publicKey instanceof Uint8Array) {
    const out = b4a.from(publicKey);
    if (out.length !== PUBLIC_KEY_BYTES) {
      throw new Error(`publicKey must be ${PUBLIC_KEY_BYTES} bytes`);
    }
    return out;
  }
  throw new TypeError('publicKey must be a hex string, Buffer, or Uint8Array');
}

function normalizeSecretKey(secretKey) {
  if (typeof secretKey === 'string') return assertHexString(secretKey, SECRET_KEY_BYTES, 'secretKey');
  if (b4a.isBuffer(secretKey) || secretKey instanceof Uint8Array) {
    const out = b4a.from(secretKey);
    if (out.length !== SECRET_KEY_BYTES) {
      throw new Error(`secretKey must be ${SECRET_KEY_BYTES} bytes`);
    }
    return out;
  }
  throw new TypeError('secretKey must be a hex string, Buffer, or Uint8Array');
}

function messagePayload(message) {
  const fields = [message.v, message.ts, message.from, message.type, message.body];
  return b4a.from(JSON.stringify(fields));
}

export function createMessage({ publicKey, secretKey, type = 'text', body, ts = Date.now(), v = MESSAGE_VERSION }) {
  if (typeof type !== 'string' || type.length === 0) throw new Error('type must be a non-empty string');

  const pk = normalizePublicKey(publicKey);
  const sk = normalizeSecretKey(secretKey);
  const base = {
    v,
    ts,
    from: b4a.toString(pk, 'hex'),
    type,
    body
  };

  const sig = signDetached(messagePayload(base), sk);
  return { ...base, sig: b4a.toString(sig, 'hex') };
}

export function isValidMessageShape(message) {
  if (!message || typeof message !== 'object') return false;
  if (message.v !== MESSAGE_VERSION) return false;
  if (typeof message.ts !== 'number' || !Number.isFinite(message.ts)) return false;
  if (typeof message.from !== 'string') return false;
  if (typeof message.type !== 'string' || message.type.length === 0) return false;
  if (typeof message.sig !== 'string') return false;
  if (message.from.length !== PUBLIC_KEY_BYTES * 2) return false;
  if (message.sig.length !== SIGNATURE_BYTES * 2) return false;
  return true;
}

export function verifyMessage(message) {
  if (!isValidMessageShape(message)) return false;

  try {
    const publicKey = assertHexString(message.from, PUBLIC_KEY_BYTES, 'from');
    const signature = assertHexString(message.sig, SIGNATURE_BYTES, 'sig');
    return verifyDetached(messagePayload(message), signature, publicKey);
  } catch {
    return false;
  }
}

export function encodeMessage(message) {
  return b4a.from(`${JSON.stringify(message)}\n`);
}

export function decodeMessage(raw) {
  const str = b4a.isBuffer(raw) || raw instanceof Uint8Array ? b4a.toString(raw) : String(raw);
  const line = str.endsWith('\n') ? str.slice(0, -1) : str;
  if (line.length === 0) throw new Error('Cannot decode empty message');
  return JSON.parse(line);
}

export function decodeAndVerify(raw) {
  const message = decodeMessage(raw);
  return { message, valid: verifyMessage(message) };
}

