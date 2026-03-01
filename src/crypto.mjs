import fs from 'node:fs/promises';
import path from 'node:path';
import b4a from 'b4a';
import sodium from 'sodium-universal';

const PUBLIC_KEY_BYTES = sodium.crypto_sign_PUBLICKEYBYTES;
const SECRET_KEY_BYTES = sodium.crypto_sign_SECRETKEYBYTES;
const SIGNATURE_BYTES = sodium.crypto_sign_BYTES;

function toBuffer(input, label) {
  if (b4a.isBuffer(input) || input instanceof Uint8Array) return b4a.from(input);
  if (typeof input === 'string') return b4a.from(input, 'utf8');
  throw new TypeError(`${label} must be a Buffer, Uint8Array, or string`);
}

function decodeHex(input, expectedBytes, label) {
  if (typeof input !== 'string') throw new TypeError(`${label} must be a hex string`);
  if (input.length !== expectedBytes * 2) {
    throw new Error(`${label} must be ${expectedBytes * 2} hex chars`);
  }

  const out = b4a.from(input, 'hex');
  if (out.length !== expectedBytes) throw new Error(`${label} has invalid length`);
  return out;
}

export function generateKeyPair() {
  const publicKey = b4a.alloc(PUBLIC_KEY_BYTES);
  const secretKey = b4a.alloc(SECRET_KEY_BYTES);
  sodium.crypto_sign_keypair(publicKey, secretKey);
  return { publicKey, secretKey };
}

export function signDetached(message, secretKey) {
  const msg = toBuffer(message, 'message');
  const sk = toBuffer(secretKey, 'secretKey');
  if (sk.length !== SECRET_KEY_BYTES) {
    throw new Error(`secretKey must be ${SECRET_KEY_BYTES} bytes`);
  }

  const signature = b4a.alloc(SIGNATURE_BYTES);
  sodium.crypto_sign_detached(signature, msg, sk);
  return signature;
}

export function verifyDetached(message, signature, publicKey) {
  try {
    const msg = toBuffer(message, 'message');
    const sig = toBuffer(signature, 'signature');
    const pk = toBuffer(publicKey, 'publicKey');

    if (sig.length !== SIGNATURE_BYTES) return false;
    if (pk.length !== PUBLIC_KEY_BYTES) return false;

    return sodium.crypto_sign_verify_detached(sig, msg, pk);
  } catch {
    return false;
  }
}

export function identityToJSON(identity) {
  return {
    publicKey: b4a.toString(identity.publicKey, 'hex'),
    secretKey: b4a.toString(identity.secretKey, 'hex')
  };
}

export function identityFromJSON(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Identity file must be a JSON object');

  return {
    publicKey: decodeHex(raw.publicKey, PUBLIC_KEY_BYTES, 'publicKey'),
    secretKey: decodeHex(raw.secretKey, SECRET_KEY_BYTES, 'secretKey')
  };
}

export async function loadOrCreateIdentity(identityPath = path.resolve(process.cwd(), '.identity.json')) {
  const resolvedPath = path.resolve(identityPath);

  try {
    const contents = await fs.readFile(resolvedPath, 'utf8');
    const parsed = JSON.parse(contents);
    return identityFromJSON(parsed);
  } catch (error) {
    if (error && error.code !== 'ENOENT') {
      throw new Error(`Failed to load identity from ${resolvedPath}: ${error.message}`);
    }
  }

  const identity = generateKeyPair();
  const serialized = `${JSON.stringify(identityToJSON(identity), null, 2)}\n`;
  await fs.writeFile(resolvedPath, serialized, { mode: 0o600 });
  return identity;
}

