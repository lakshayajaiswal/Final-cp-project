/**
 * GramKalyan — monitor-official-sources Edge Function (TASK-5.2 / FEAT-18)
 * Scheduled crawler checking official Karnataka & Government of India portals
 * for updates, queuing detected diffs in `source_change_alerts` for human review.
 * Never auto-publishes or modifies live `schemes`.
 *
 * Security (TC-SEC-13 SSRF Guardrails):
 *  - Only pre-approved URLs stored in `monitored_sources` (never public user input).
 *  - Strict HTTPS-only, no embedded credentials, no non-443 ports.
 *  - Exact hostname allowlist check (no suffix regex bypass).
 *  - Private/loopback/link-local/metadata IPv4, IPv6 & IPv4-mapped IPv6 blocking.
 *  - DNS resolution check before every hop + manual redirect revalidation (max 3 hops).
 *  - Response size cap (2 MB), connect/read timeout (10s), content-type allowlist.
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const DEFAULT_ALLOWED_HOSTS = [
  'sevasindhuservices.karnataka.gov.in',
  'sevasindhu.karnataka.gov.in',
  'fruits.karnataka.gov.in',
  'nadakacheri.karnataka.gov.in',
  'ahara.kar.nic.in',
  'ssp.postmatric.karnataka.gov.in',
  'karunadu.karnataka.gov.in',
  'gramaone.karnataka.gov.in',
  'karnataka.gov.in',
  'raitamitra.karnataka.gov.in',
  'kaushalkar.com',
  'pmkisan.gov.in',
  'pmjay.gov.in',
  'sbm.gov.in'
];

const ALLOWED_CONTENT_TYPES = [
  'text/html',
  'text/plain',
  'application/xhtml+xml',
  'application/json',
  'application/pdf'
];

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_REDIRECTS = 3;

function getAllowedHosts(): Set<string> {
  const custom = (Deno.env.get('ALLOWED_SOURCE_HOSTS') || '')
    .split(',')
    .map(h => h.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_HOSTS, ...custom]);
}

export function isPrivateOrReservedIp(ipRaw: string): boolean {
  const ip = ipRaw.trim().toLowerCase().replace(/^\[|\]$/g, '');

  // Block IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (mapped.includes('.')) return isPrivateOrReservedIp(mapped);
    return true;
  }

  // IPv4 check
  const ipv4Parts = ip.split('.');
  if (ipv4Parts.length === 4 && ipv4Parts.every(p => /^\d+$/.test(p))) {
    const octets = ipv4Parts.map(Number);
    if (octets.some(o => o < 0 || o > 255)) return true;
    const [a, b] = octets;

    if (a === 0) return true; // 0.0.0.0/8 unspecified
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 192 && b === 0 && octets[2] === 0) return true; // 192.0.0.0/24
    if (a >= 224) return true; // Multicast & reserved (>= 224.0.0.0)
    return false;
  }

  // IPv6 check
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // fc00::/7 ULA
  if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) return true; // fe80::/10 link-local
  if (ip.startsWith('ff')) return true; // ff00::/8 multicast

  // Unknown non-IPv4 format
  return true;
}

export function validateSourceUrlStructure(rawUrl: string, allowedHosts: Set<string>): { ok: boolean; url?: URL; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Malformed URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTPS URLs are permitted' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Embedded URL credentials forbidden' };
  }

  if (parsed.port && parsed.port !== '443') {
    return { ok: false, reason: 'Non-standard ports forbidden' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return { ok: false, reason: 'Local or internal host forbidden' };
  }

  // Reject raw IP literals
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) {
    return { ok: false, reason: 'Direct IP hostnames forbidden' };
  }

  if (!allowedHosts.has(host)) {
    return { ok: false, reason: `Hostname ${host} is not in official allowlist` };
  }

  return { ok: true, url: parsed };
}

async function resolveAndVerifyPublicDns(hostname: string): Promise<boolean> {
  const ips: string[] = [];
  try {
    const aRecords = await Deno.resolveDns(hostname, 'A').catch(() => []);
    ips.push(...aRecords);
    const aaaaRecords = await Deno.resolveDns(hostname, 'AAAA').catch(() => []);
    ips.push(...aaaaRecords);
  } catch {
    return false;
  }

  if (ips.length === 0) return false;
  return ips.every(ip => !isPrivateOrReservedIp(ip));
}

async function safeFetchWithRedirectGuard(rawUrl: string, allowedHosts: Set<string>): Promise<{ ok: boolean; status?: number; bodyText?: string; error?: string }> {
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = validateSourceUrlStructure(currentUrl, allowedHosts);
    if (!check.ok || !check.url) {
      return { ok: false, error: check.reason };
    }

    const dnsSafe = await resolveAndVerifyPublicDns(check.url.hostname);
    if (!dnsSafe) {
      return { ok: false, error: 'DNS resolution blocked (non-public IP or unresolvable host)' };
    }

    const response = await fetch(check.url.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'GramKalyan-SourceMonitor/1.0 (+civic-verification)' }
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) {
        return { ok: false, error: 'Too many redirects or missing Location header' };
      }
      currentUrl = new URL(location, check.url).toString();
      continue;
    }

    if (!response.ok) {
      return { ok: false, status: response.status, error: `HTTP_${response.status}` };
    }

    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
      return { ok: false, error: `Disallowed content-type: ${contentType || 'unknown'}` };
    }

    const contentLen = Number(response.headers.get('content-length') || '0');
    if (contentLen > MAX_BODY_BYTES) {
      return { ok: false, error: 'Response exceeds 2MB size limit' };
    }

    const reader = response.body?.getReader();
    if (!reader) return { ok: false, error: 'Empty response body' };

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, error: 'Streamed response exceeds 2MB size limit' };
      }
      chunks.push(value);
    }

    const combined = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const bodyText = new TextDecoder().decode(combined)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return { ok: true, status: response.status, bodyText };
  }

  return { ok: false, error: 'Redirect loop exceeded' };
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const cronSecret = Deno.env.get('MONITOR_CRON_SECRET') || supabaseServiceKey;

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase server environment variables not set.');
    }

    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token || (token !== cronSecret && token !== supabaseServiceKey)) {
      return new Response(JSON.stringify({ error: 'Unauthorized scheduler request.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const allowedHosts = getAllowedHosts();

    const { data: sources, error: fetchErr } = await adminClient
      .from('monitored_sources')
      .select('id, scheme_id, source_name, monitoring_url, last_hash')
      .eq('is_active', true)
      .limit(50);

    if (fetchErr) throw fetchErr;

    let checked = 0;
    let alertsQueued = 0;

    for (const src of sources || []) {
      checked++;
      const res = await safeFetchWithRedirectGuard(src.monitoring_url, allowedHosts);

      if (!res.ok) {
        await adminClient.from('source_change_alerts').insert({
          monitored_source_id: src.id,
          scheme_id: src.scheme_id || null,
          change_type: 'broken_url',
          detected_diff: `Check failed: ${res.error || 'Unknown error'}`,
          review_status: 'pending'
        });
        await adminClient
          .from('monitored_sources')
          .update({ last_checked_at: new Date().toISOString() })
          .eq('id', src.id);
        alertsQueued++;
        continue;
      }

      const newHash = await sha256Hex(res.bodyText || '');
      if (src.last_hash && src.last_hash !== newHash) {
        await adminClient.from('source_change_alerts').insert({
          monitored_source_id: src.id,
          scheme_id: src.scheme_id || null,
          change_type: 'content_modified',
          detected_diff: `SHA-256 changed (${src.last_hash.slice(0, 12)} -> ${newHash.slice(0, 12)}). Excerpt: ${(res.bodyText || '').slice(0, 300)}`,
          review_status: 'pending'
        });
        alertsQueued++;
      }

      await adminClient
        .from('monitored_sources')
        .update({ last_hash: newHash, last_checked_at: new Date().toISOString() })
        .eq('id', src.id);
    }

    return new Response(JSON.stringify({
      success: true,
      checked,
      alerts_queued: alertsQueued,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('[monitor-official-sources] Error:', errMsg);
    return new Response(JSON.stringify({ error: 'Source monitoring run failed.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});
