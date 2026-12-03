// @ts-nocheck
import crypto from 'crypto';
import { NextResponse } from 'next/server';

const globalForRateLimit = globalThis as typeof globalThis & {
  __twRateLimitStore?: Map<string, { count: number; resetAt: number }>;
};

const rateLimitStore =
  globalForRateLimit.__twRateLimitStore ||
  (globalForRateLimit.__twRateLimitStore = new Map<string, { count: number; resetAt: number }>());

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for') || '';
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = (req.headers.get('x-real-ip') || '').trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

export function checkRateLimit(
  req: Request,
  bucket: string,
  maxRequests: number,
  windowMs: number,
  extraKey = ''
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  if (rateLimitStore.size > 4000) {
    for (const [k, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) rateLimitStore.delete(k);
    }
  }

  const ip = getClientIp(req);
  const key = extraKey ? `${bucket}:${ip}:${extraKey}` : `${bucket}:${ip}`;
  const current = rateLimitStore.get(key);

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (current.count >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  current.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function rateLimitResponse(retryAfterSec: number, message = 'Zu viele Anfragen. Bitte kurz warten.') {
  return NextResponse.json(
    { ok: false, error: `${message} (erneut versuchen in ${retryAfterSec}s)` },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSec) }
    }
  );
}

export function isSameOriginRequest(req: Request): boolean {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();
  if (!host) return true;

  const origin = (req.headers.get('origin') || '').trim();
  const referer = (req.headers.get('referer') || '').trim();
  const secFetchSite = (req.headers.get('sec-fetch-site') || '').trim().toLowerCase();

  if (secFetchSite === 'cross-site') return false;

  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return true;
}

export function rejectCrossOriginResponse() {
  return NextResponse.json(
    { ok: false, error: 'Anfrage von externer Quelle nicht erlaubt.' },
    { status: 403 }
  );
}

export function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
