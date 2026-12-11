/**
 * GramKalyan — delete-user-account Edge Function (TASK-4.3)
 * Right-to-be-forgotten / One-click account deletion under India's DPDP Act 2023.
 * Verifies caller JWT, requires explicit confirmation, and purges all user data.
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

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
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      throw new Error('Supabase environment variables missing.');
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing authorization header.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== true) {
      return new Response(JSON.stringify({ error: 'Explicit account deletion confirmation required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Verify caller identity strictly via JWT (never accept caller-supplied user ID)
    const callerJwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userErr } = await client.auth.getUser(callerJwt);
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Delete auth.users row via service_role (cascades to user_profiles, saved_schemes, checklists, reminders, push_subscriptions)
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(user.id);

    if (deleteErr) {
      throw deleteErr;
    }

    return new Response(JSON.stringify({
      success: true,
      message_en: 'User account and all associated cloud data permanently deleted.',
      message_kn: 'ನಿಮ್ಮ ಖಾತೆ ಮತ್ತು ಎಲ್ಲಾ ಕ್ಲೌಡ್ ಮಾಹಿತಿಗಳನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಲಾಗಿದೆ.'
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('[delete-user-account] Error:', errMsg);
    return new Response(JSON.stringify({ error: 'Unable to delete account right now.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
