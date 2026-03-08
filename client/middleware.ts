import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Get the JWT token from cookies - YOUR BACKEND USES 'token'
  const token = request.cookies.get('token')?.value

  const { pathname } = request.nextUrl

  // Public routes that don't need authentication
  const publicRoutes = ['/sign-in', '/sign-up']
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))

  // Skip middleware for API and upload routes
  if (pathname.startsWith('/api') || pathname.startsWith('/upload')) {
    return NextResponse.next()
  }

  // If user is not authenticated and trying to access protected route
  if (!token && !isPublicRoute) {
    return NextResponse.redirect(new URL('/sign-in', request.url))
  }

  // If user is authenticated and trying to access auth pages, redirect to dashboard
  if (token && isPublicRoute) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

// Configure which routes middleware should run on
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}