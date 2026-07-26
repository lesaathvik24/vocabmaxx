'use client'

import { useEffect, useState } from 'react'
import { CloudOff, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * The offline fallback UI. Watches for the connection coming back and reloads
 * itself, so a user who walks back into signal doesn't have to notice a button.
 */
export function OfflineScreen() {
    const [retrying, setRetrying] = useState(false)

    useEffect(() => {
        const reload = () => window.location.reload()
        window.addEventListener('online', reload)
        return () => window.removeEventListener('online', reload)
    }, [])

    function retry() {
        setRetrying(true)
        window.location.reload()
    }

    return (
        <main className="flex min-h-screen-safe flex-col items-center justify-center px-6 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <CloudOff size={28} aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
                You&rsquo;re offline
            </h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                VocabMaxx needs a connection to load your words. Nothing is lost — this page will
                reload itself the moment you&rsquo;re back online.
            </p>
            <Button variant="accent" size="lg" className="mt-6" onClick={retry} disabled={retrying}>
                <RotateCw size={15} aria-hidden="true" className={retrying ? 'animate-spin' : ''} />
                {retrying ? 'Reconnecting…' : 'Try again'}
            </Button>
        </main>
    )
}
