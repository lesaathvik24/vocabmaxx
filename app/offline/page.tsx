import type { Metadata } from 'next'
import { OfflineScreen } from '@/components/pwa/OfflineScreen'

export const metadata: Metadata = {
    title: 'Offline',
    robots: { index: false, follow: false },
}

/**
 * Served by the service worker whenever a page load fails with no network.
 *
 * It must stay outside the `(app)` route group and free of `requireUser()`:
 * the worker precaches this route at install time, which only works if it
 * renders statically without a session.
 */
export default function OfflinePage() {
    return <OfflineScreen />
}
