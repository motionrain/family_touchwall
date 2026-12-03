// @ts-nocheck
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { safeEqualString } from './_security';

export function getCleanSupabaseUrl() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '')
    .trim()
    .replace(/^["']|["']$/g, '');

  if (!rawUrl) {
    throw new Error('SUPABASE_URL fehlt in den Vercel-Umgebungsvariablen.');
  }

  let cleanUrl = rawUrl;
  try {
    cleanUrl = new URL(rawUrl).origin;
  } catch {
    throw new Error(`Ungültige SUPABASE_URL in Vercel: "${rawUrl}"`);
  }

  if (!cleanUrl.includes('supabase.co')) {
    throw new Error(`SUPABASE_URL zeigt nicht auf *.supabase.co, sondern auf: ${cleanUrl}`);
  }
  return cleanUrl;
}

export function getPublicAnonKey() {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  )
    .trim()
    .replace(/^["']|["']$/g, '');
}

export function getSupabaseAdmin() {
  const cleanUrl = getCleanSupabaseUrl();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '');

  if (!key) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY fehlt in den Vercel-Umgebungsvariablen.');
  }
  return createClient(cleanUrl, key, { auth: { persistSession: false } });
}

export function sha256(val: string) {
  return crypto.createHash('sha256').update(String(val || '').trim()).digest('hex');
}

export const hashAuthKey = sha256;

export function normalizeRecoveryCode(raw: string) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function generateReadableRecoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return `TW-${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}

export function verifySignedSessionToken(token: string, expectedAccountId: string, storedHash: string) {
  const cleanKey = String(token || '').trim();
  if (!cleanKey || !cleanKey.startsWith('tws_')) return false;
  const secret = (process.env.OAUTH_STATE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!secret) return false;

  const parts = cleanKey.slice(4).split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  if (!safeEqualString(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (parsed.a !== expectedAccountId) return false;
    if (parsed.h && storedHash && !safeEqualString(String(parsed.h), String(storedHash).slice(0, 12))) return false;
    return true;
  } catch {
    return false;
  }
}

export function verifyAccountAuth(authKey: string, accountId: string, storedHash: string) {
  const cleanKey = String(authKey || '').trim();
  if (!cleanKey || !storedHash) return false;
  if (safeEqualString(sha256(cleanKey), storedHash)) return true;
  return verifySignedSessionToken(cleanKey, accountId, storedHash);
}
