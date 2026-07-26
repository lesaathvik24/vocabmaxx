import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/auth/middleware'

export async function middleware(request: NextRequest) {
    return await updateSession(request)
}

export const config = {
    matcher: [
        // sw.js and the manifest are public, unauthenticated files that the
        // browser re-validates on its own schedule. Running them through the
        // session refresh would spend a Supabase getUser() round-trip per
        // check for a response that never varies by user.
        '/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
