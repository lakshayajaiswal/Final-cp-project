/**
 * GramKalyan — submit-feedback Edge Function (TASK-4.2)
 * Protected Feedback Ingestion Gateway enforcing persistent atomic IP rate-limiting.
 * Directly writing to feedback_reports is blocked via RLS for anon and authenticated;
 * submissions must flow through this validated endpoint using service_role.
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const MAX_REQUESTS_PER_HOUR = Number(Deno.env.get('FEEDBACK_RATE_LIMIT_MAX') || '3');
const WINDOW_DURATION_MINUTES = 60;
const ALLOWED_FIELDS = new Set(['report_type', 'message', 'scheme_id', 'reporter_phone']);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '') // Strip HTML tags
    .replace(/[\u0000-\u001F\u007F]/g, ' ') // Strip ASCII control characters
    .trim()
    .slice(0, maxLen);
}

async function hmacIp(ip: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(ip));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const hmacSecret = Deno.env.get('RATE_LIMIT_HMAC_SECRET') || supabaseServiceKey;

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase server environment variables not configured.');
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Prefer platform-provided IP headers; avoid trusting arbitrary client X-Forwarded-For chains
    const clientIp =
      req.headers.get('cf-connecting-ip')?.trim() ||
      req.headers.get('x-real-ip')?.trim() ||
      req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ||
      '127.0.0.1';

    const ipHash = await hmacIp(clientIp, hmacSecret);
    const windowMs = WINDOW_DURATION_MINUTES * 60 * 1000;
    const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();

    // Atomic PostgreSQL rate-limit counter upsert via SECURITY DEFINER RPC
    const { data: requestCount, error: limitErr } = await adminClient.rpc('increment_rate_limit', {
      p_ip_hash: ipHash,
      p_endpoint: 'submit-feedback',
      p_window_start: windowStart
    });

    if (limitErr) {
      throw limitErr;
    }

    if (typeof requestCount === 'number' && requestCount > MAX_REQUESTS_PER_HOUR) {
      return new Response(JSON.stringify({
        error: 'Too many requests. Please wait before submitting another report.',
        code: 'RATE_LIMIT_EXCEEDED'
      }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Parse & strictly validate JSON payload
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    for (const key of Object.keys(body)) {
      if (!ALLOWED_FIELDS.has(key)) {
        return new Response(JSON.stringify({ error: `Unexpected field: ${key}` }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    const { report_type, message, scheme_id, reporter_phone } = body as Record<string, unknown>;
    const validTypes = ['outdated_info', 'broken_link', 'scheme_suggestion', 'general'];

    if (typeof report_type !== 'string' || !validTypes.includes(report_type)) {
      return new Response(JSON.stringify({ error: 'Invalid report_type.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const cleanMessage = sanitizeText(message, 2000);
    if (cleanMessage.length < 5) {
      return new Response(JSON.stringify({ error: 'Message must be between 5 and 2000 characters.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    let validSchemeId: string | null = null;
    if (scheme_id !== undefined && scheme_id !== null && scheme_id !== '') {
      if (typeof scheme_id !== 'string' || !UUID_REGEX.test(scheme_id)) {
        return new Response(JSON.stringify({ error: 'Invalid scheme_id format.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      validSchemeId = scheme_id;
    }

    const cleanPhone = reporter_phone ? sanitizeText(reporter_phone, 20).replace(/[^0-9+\-\s]/g, '') : null;

    const { data: report, error: insertErr } = await adminClient
      .from('feedback_reports')
      .insert({
        report_type,
        message: cleanMessage,
        scheme_id: validSchemeId,
        reporter_phone: cleanPhone || null,
        ip_hash: ipHash,
        status: 'pending'
      })
      .select('id')
      .single();

    if (insertErr) {
      throw insertErr;
    }

    return new Response(JSON.stringify({
      success: true,
      report_id: report.id,
      message_en: 'Feedback submitted successfully. Thank you for helping keep GramKalyan accurate.',
      message_kn: 'ನಿಮ್ಮ ವರದಿ ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ. ಗ್ರಾಮ ಕಲ್ಯಾಣವನ್ನು ನಿಖರವಾಗಿರಿಸಲು ನೆರವಾದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು.'
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('[submit-feedback] Internal error:', errMsg);
    return new Response(JSON.stringify({ error: 'Unable to process feedback submission.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
