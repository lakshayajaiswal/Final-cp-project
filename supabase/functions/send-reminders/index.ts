/**
 * GramKalyan — send-reminders Edge Function (TASK-4.4)
 * Multi-channel reminder delivery engine for scheme application deadlines
 * and senior citizen annual life certificate (Jeevan Pramaan) renewals.
 * Supports In-Site inbox records, Transactional Email (Resend adapter),
 * and Web Push delivery dispatch logging with idempotency keys.
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function getDateInTimezone(tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

async function sendEmailViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  text: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: params.from,
        to: [params.to],
        subject: params.subject,
        text: params.text
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.message || `HTTP_${res.status}` };
    }
    return { ok: true, id: data?.id };
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'EMAIL_NETWORK_ERROR' };
  }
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
    const cronSecret = Deno.env.get('REMINDER_CRON_SECRET') || supabaseServiceKey;

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase environment variables not set.');
    }

    // Require authorized scheduler/service caller
    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token || (token !== cronSecret && token !== supabaseServiceKey)) {
      return new Response(JSON.stringify({ error: 'Unauthorized scheduler request.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const emailApiKey = Deno.env.get('EMAIL_API_KEY') || '';
    const emailFrom = Deno.env.get('EMAIL_FROM') || 'GramKalyan <alerts@gramakalyan.org>';
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const defaultToday = getDateInTimezone('Asia/Kolkata');

    // Fetch pending reminders due on or before today (in default IST window)
    const { data: reminders, error: fetchErr } = await adminClient
      .from('user_reminders')
      .select('id, user_id, scheme_id, reminder_title, reminder_type, target_date')
      .eq('is_sent', false)
      .lte('target_date', defaultToday)
      .limit(100);

    if (fetchErr) throw fetchErr;

    let processedCount = 0;
    let emailSentCount = 0;
    let pushQueuedCount = 0;

    for (const reminder of reminders || []) {
      const { data: profile } = await adminClient
        .from('user_profiles')
        .select('email, preferred_language, timezone, notify_email_deadlines, notify_email_renewals, notify_push_deadlines, notify_push_renewals, notify_in_site')
        .eq('id', reminder.user_id)
        .single();

      if (!profile) continue;

      const userToday = getDateInTimezone(profile.timezone || 'Asia/Kolkata');
      if (reminder.target_date > userToday) {
        continue; // Respect user's stored timezone
      }

      const isRenewal = reminder.reminder_type === 'annual_renewal';
      const wantsEmail = isRenewal ? profile.notify_email_renewals : profile.notify_email_deadlines;
      const wantsPush = isRenewal ? profile.notify_push_renewals : profile.notify_push_deadlines;
      let anySucceeded = false;

      // 1. In-site inbox notification
      if (profile.notify_in_site) {
        const idempotencyKey = `insite_${reminder.id}_${userToday}`;
        const { error: insErr } = await adminClient
          .from('notification_deliveries')
          .upsert({
            reminder_id: reminder.id,
            user_id: reminder.user_id,
            channel: 'in_site',
            scheduled_at: new Date().toISOString(),
            status: 'sent',
            attempt_count: 1,
            sent_at: new Date().toISOString(),
            idempotency_key: idempotencyKey
          }, { onConflict: 'idempotency_key' });
        if (!insErr) anySucceeded = true;
      }

      // 2. Transactional Email (Resend adapter when configured + user opted in)
      if (wantsEmail && profile.email) {
        const emailKey = `email_${reminder.id}_${userToday}`;
        if (emailApiKey) {
          const subject = profile.preferred_language === 'kn'
            ? `ಗ್ರಾಮ ಕಲ್ಯಾಣ ನೆನಪಿಸುವಿಕೆ: ${reminder.reminder_title}`
            : `GramKalyan Reminder: ${reminder.reminder_title}`;
          const text = profile.preferred_language === 'kn'
            ? `ನಮಸ್ಕಾರ,\n\n${reminder.reminder_title}\nಗುರಿ ದಿನಾಂಕ: ${reminder.target_date}\n\nಹೆಚ್ಚಿನ ವಿವರಗಳಿಗೆ ಗ್ರಾಮ ಕಲ್ಯಾಣ ವೆಬ್‌ಸೈಟ್ ಭೇಟಿ ನೀಡಿ.`
            : `Hello,\n\nReminder: ${reminder.reminder_title}\nTarget Date: ${reminder.target_date}\n\nVisit GramKalyan for official portal details.`;

          const emailRes = await sendEmailViaResend({
            apiKey: emailApiKey,
            from: emailFrom,
            to: profile.email,
            subject,
            text
          });

          await adminClient
            .from('notification_deliveries')
            .upsert({
              reminder_id: reminder.id,
              user_id: reminder.user_id,
              channel: 'email',
              scheduled_at: new Date().toISOString(),
              status: emailRes.ok ? 'sent' : 'retry',
              attempt_count: 1,
              provider_message_id: emailRes.id || null,
              last_error_code: emailRes.ok ? null : (emailRes.error || 'EMAIL_ERROR'),
              sent_at: emailRes.ok ? new Date().toISOString() : null,
              idempotency_key: emailKey
            }, { onConflict: 'idempotency_key' });

          if (emailRes.ok) {
            emailSentCount++;
            anySucceeded = true;
          }
        }
      }

      // 3. Web Push Subscriptions Check & Delivery Record
      if (wantsPush) {
        const { data: subs } = await adminClient
          .from('push_subscriptions')
          .select('id, endpoint')
          .eq('user_id', reminder.user_id);

        if (subs && subs.length > 0) {
          const pushKey = `push_${reminder.id}_${userToday}`;
          await adminClient
            .from('notification_deliveries')
            .upsert({
              reminder_id: reminder.id,
              user_id: reminder.user_id,
              channel: 'push',
              scheduled_at: new Date().toISOString(),
              status: 'pending',
              attempt_count: 0,
              idempotency_key: pushKey
            }, { onConflict: 'idempotency_key' });
          pushQueuedCount++;
          anySucceeded = true;
        }
      }

      if (anySucceeded || (!profile.notify_in_site && !wantsEmail && !wantsPush)) {
        await adminClient
          .from('user_reminders')
          .update({ is_sent: true })
          .eq('id', reminder.id);
        processedCount++;
      }
    }

    return new Response(JSON.stringify({
      success: true,
      processed: processedCount,
      emails_sent: emailSentCount,
      push_queued: pushQueuedCount,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('[send-reminders] Error:', errMsg);
    return new Response(JSON.stringify({ error: 'Failed to process reminders.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
