import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'

import { REMEMBER_COOKIE, withSessionLifetime } from '@/lib/supabase/session-cookies'

function readCookies() {
  if (typeof document === 'undefined') return []

  return parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? '' }))
}

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: readCookies,
        setAll(cookiesToSet) {
          const remember = readCookies().some(({ name, value }) => name === REMEMBER_COOKIE && value === '1')

          cookiesToSet.forEach(({ name, value, options }) => {
            document.cookie = serializeCookieHeader(name, value, withSessionLifetime(options, remember))
          })
        },
      },
    }
  )
}
