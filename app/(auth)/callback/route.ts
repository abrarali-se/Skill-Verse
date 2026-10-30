import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/lib/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const requestedNext = searchParams.get('next')
  const next = requestedNext?.startsWith('/') &&
    !requestedNext.startsWith('//') &&
    requestedNext !== '/'
    ? requestedNext
    : '/skill-swap'

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_code`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return NextResponse.redirect(`${origin}/auth/login?error=oauth_callback_failed`)
  }

  const { data: userData, error: userError } = await supabase.auth.getUser()

  if (userError || !userData.user) {
    return NextResponse.redirect(`${origin}/auth/login?error=oauth_user_failed`)
  }

  const user = userData.user
  const hasGoogleIdentity = user.identities?.some(
    (identity) => identity.provider === 'google',
  )

  if (!hasGoogleIdentity) {
    await supabase.auth.signOut()
    return NextResponse.redirect(
      `${origin}/login?error=google_requires_email_password`,
    )
  }

  const profileIsComplete = user.user_metadata?.profile_completed === true
  const destination = profileIsComplete ? next : '/profile/complete'

  return NextResponse.redirect(`${origin}${destination}`)
}