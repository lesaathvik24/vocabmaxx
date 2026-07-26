'use client'

import { useEffect } from 'react'
import { registerServiceWorker } from '@/lib/pwa/client'

/**
 * Registers the service worker once per session. Renders nothing.
 *
 * Mounted in the authenticated shell rather than the root layout so the
 * marketing page and auth screens stay worker-free — there is nothing to serve
 * offline before you have an account.
 */
export function ServiceWorkerRegistrar() {
    useEffect(() => {
        void registerServiceWorker()
    }, [])

    return null
}
