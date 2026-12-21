import { createHash, createHmac } from 'node:crypto';

export type SolisCredentials = { keyId: string; keySecret: string };
async function encryptionKey(secret: string) {
  if (!secret) throw new Error('Raktų saugojimas neparuoštas. Bandykite vėliau.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function encryptCredentials(data: SolisCredentials, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await encryptionKey(secret), new TextEncoder().encode(JSON.stringify(data)));
  return `${Buffer.from(iv).toString('base64')}.${Buffer.from(encrypted).toString('base64')}`;
}
export async function decryptCredentials(value: string, secret: string): Promise<SolisCredentials> {
  const [iv, ciphertext] = value.split('.');
  if (!iv || !ciphertext) throw new Error('Nepavyko perskaityti raktų. Įveskite juos iš naujo.');
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(iv, 'base64') }, await encryptionKey(secret), Buffer.from(ciphertext, 'base64'));
  return JSON.parse(new TextDecoder().decode(decrypted));
}
/** One read-only request; never echo provider bodies or credentials. */
export async function checkSolis(data: SolisCredentials): Promise<{ ok: boolean; message: string }> {
  const path = '/v1/api/userStationList';
  const body = JSON.stringify({ pageNo: 1, pageSize: 1 });
  const date = new Date().toUTCString();
  const md5 = createHash('md5').update(body).digest('base64');
  const signature = createHmac('sha1', data.keySecret).update(['POST', md5, 'application/json', date, path].join('\n')).digest('base64');
  try {
    const response = await fetch(`https://www.soliscloud.com:13333${path}`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json', 'Content-MD5': md5, Date: date, Authorization: `API ${data.keyId}:${signature}` }, body });
    if (!response.ok) return { ok: false, message: response.status === 429 ? 'Solis užklausų limitas pasiektas. Bandykite vėliau.' : 'Solis ryšio patikrinti nepavyko. Patikrinkite raktus ir API prieigą.' };
    const result = await response.json() as { success?: boolean; code?: string | number };
    if (!result.success || (result.code != null && String(result.code) !== '0')) return { ok: false, message: 'Solis nepatvirtino prieigos. Patikrinkite abu raktus ir ar API aktyvuota.' };
    return { ok: true, message: 'Ryšys su SolisCloud patvirtintas. Automatinis gamybos duomenų nuskaitymas dar neįjungtas.' };
  } catch { return { ok: false, message: 'Solis šiuo metu nepasiekiamas. Bandykite dar kartą vėliau.' }; }
}
