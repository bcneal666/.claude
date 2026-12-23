import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  return NextResponse.redirect(new URL('/pricing', req.url), 301)
}

export const config = { matcher: '/plans' }
