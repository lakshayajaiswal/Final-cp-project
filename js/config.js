/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Public Client Runtime Configuration
 * ONLY public non-secret values belong here (Supabase URL, anon/publishable key, VAPID public key).
 * NEVER put SUPABASE_SERVICE_ROLE_KEY, EMAIL_API_KEY, or GEMINI_API_KEY in frontend files.
 */
window.GRAMKALYAN_CONFIG = window.GRAMKALYAN_CONFIG || {
  SUPABASE_URL: 'https://fiippxymfgyswnzoegni.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_-EQrdJrJM-R42wjMfVjTxA_DJh51x0A',
  VAPID_PUBLIC_KEY: 'BISZGTu3qCqgvJSbgq7qUOSkBZNwCMmnWuhoMZXxfgvucV5XMaMJdHPORrnRrtkVUHxJoK-dTh7G1LMDwOg5810'
};
