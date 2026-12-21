import { afterEach, describe, expect, it, vi } from 'vitest';
import { encryptCredentials, decryptCredentials, checkSolis } from '@/lib/solis.server';
describe('Solis encryption and safe connection errors', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('round-trips authenticated encryption', async () => { const data = { keyId: 'test-only', keySecret: 'test-only' }; const encrypted = await encryptCredentials(data, 'test-only-encryption'); expect(encrypted).not.toContain('test-only'); expect(await decryptCredentials(encrypted, 'test-only-encryption')).toEqual(data); await expect(decryptCredentials(encrypted, 'different-test-key')).rejects.toThrow(); });
  it('does not expose provider bodies', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private-provider-error', { status: 401 }))); const result = await checkSolis({ keyId: 'test-only', keySecret: 'test-only' }); expect(result.ok).toBe(false); expect(JSON.stringify(result)).not.toContain('private-provider-error'); });
  it('recognizes successful read-only connection checks', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, code: '0' }))); expect((await checkSolis({ keyId: 'test-only', keySecret: 'test-only' })).ok).toBe(true); });
  it('does not treat a provider rejection as connected', async () => { vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: false, code: '1' }))); expect((await checkSolis({ keyId: 'test-only', keySecret: 'test-only' })).ok).toBe(false); });
});
