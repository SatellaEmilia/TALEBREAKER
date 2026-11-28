import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

const ITERATIONS = 600_000;
const KEY_BYTES = 32;

/**
 * @param {Uint8Array<ArrayBuffer>} password
 * @param {Uint8Array<ArrayBuffer>} salt
 * @param {Pick<SubtleCrypto, 'importKey' | 'deriveBits'>} subtle
 */
export async function derivePasswordKey(password, salt, subtle = crypto.subtle) {
  const key = await subtle.importKey('raw', password, 'PBKDF2', false, ['deriveBits']);
  try {
    const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, KEY_BYTES * 8);
    return new Uint8Array(bits);
  } catch (error) {
    if (error?.name !== 'NotSupportedError') throw error;
    // Hosted Workers can cap native PBKDF2 iterations. Keep the same work factor
    // and output so accounts can authenticate across both runtimes.
    return pbkdf2(sha256, password, salt, { c: ITERATIONS, dkLen: KEY_BYTES });
  }
}
