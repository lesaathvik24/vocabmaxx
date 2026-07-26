'use client'

import { useEffect, useState } from 'react'
import { CloudOff } from 'lucide-react'

/**
 * A persistent strip shown while the browser reports no connection.
 *
 * It matters most in the installed app: with no address bar and no browser
 * error page, a failed capture would otherwise look like the app silently
 * losing the user's word.
 */
export function OfflineBanner() {
    // Starts optimistic — `navigator` is unavailable during SSR, and rendering
    // "offline" on the server would flash the banner on every first paint.
    const [online, setOnline] = useState(true)

    useEffect(() => {
        const sync = () => setOnline(navigator.onLine)
        sync()
        window.addEventListener('online', sync)
        window.addEventListener('offline', sync)
        return () => {
            window.removeEventListener('online', sync)
            window.removeEventListener('offline', sync)
        }
    }, [])

    if (online) return null

    return (
        <div
            role="status"
            aria-live="polite"
            className="flex flex-none items-center justify-center gap-2 bg-warning px-4 py-1.5 text-xs font-medium text-warning-foreground"
        >
            <CloudOff size={13} aria-hidden="true" />
            You&rsquo;re offline — changes won&rsquo;t save until you reconnect.
        </div>
    )
}
