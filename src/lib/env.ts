export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith('http')
  );
}

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'false' && isSupabaseConfigured()) {
    return false;
  }
  return process.env.NEXT_PUBLIC_DEMO_MODE === 'true' || !isSupabaseConfigured();
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 10);
}

export function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    'kaam-setu-local-demo-signing-secret-2026-change-in-prod'
  );
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
}
