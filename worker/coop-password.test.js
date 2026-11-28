import { pbkdf2Sync, webcrypto } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import { derivePasswordKey } from './coop-password.js';

test('a Workers PBKDF2 cap preserves the existing 600,000-round password hash', async () => {
  const password = new TextEncoder().encode('abcd');
  const salt = new Uint8Array(16).fill(127);
  const expected = pbkdf2Sync(password, salt, 600_000, 32, 'sha256');
  const cappedSubtle = {
    importKey: webcrypto.subtle.importKey.bind(webcrypto.subtle),
    async deriveBits(parameters) {
      assert.equal(parameters.iterations, 600_000);
      throw new DOMException('PBKDF2 iteration counts above 100000 are not supported', 'NotSupportedError');
    },
  };

  const fallback = await derivePasswordKey(password, salt, cappedSubtle);
  assert.deepEqual(Buffer.from(fallback), expected);
  assert.deepEqual(Buffer.from(await derivePasswordKey(password, salt)), expected);
});
