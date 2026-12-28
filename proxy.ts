import { NextResponse, type NextRequest } from 'next/server'

// Only a quick redirect for visitors without a session; every API route verifies the session itself.
export function proxy(request: NextRequest) {
  if (request.cookies.has('jobswipe_session')) return NextResponse.next()
  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = { matcher: ['/swipe/:path*', '/applications/:path*', '/onboarding/:path*'] }
