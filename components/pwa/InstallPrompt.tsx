'use client'

import { useEffect, useState } from 'react'
import { Share, Plus, X } from 'lucide-react'
import { isIOSInstallCapable, isStandalone } from '@/lib/pwa/client'

const DISMISS_KEY = 'vocabmaxx:install-prompt-dismissed'

/**
 * iOS has no `beforeinstallprompt` event and no programmatic install API, so
 * the only way onto the home screen is the user walking the Safari share sheet
 * themselves. This card shows them the two taps.
 *
 * Worth the real estate because installing is not cosmetic here: iOS 16.4+
 * only delivers web push to apps launched from the home screen, so review
 * reminders do not work at all until this is done.
 */
export function InstallPrompt() {
    // Hidden until the effect confirms the environment. Rendering optimistically
    // would flash an install card at desktop users and at anyone already
    // installed, since neither check can run during SSR.
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        if (isStandalone()) return
        if (!isIOSInstallCapable()) return
        try {
            if (localStorage.getItem(DISMISS_KEY)) return
        } catch {
            /* Safari private mode throws on localStorage; showing the card is
               the harmless outcome. */
        }
        setVisible(true)
    }, [])

    function dismiss() {
        setVisible(false)
        try {
            localStorage.setItem(DISMISS_KEY, '1')
        } catch {
            /* dismissal simply won't persist */
        }
    }

    if (!visible) return null

    return (
        <div className="relative rounded-xl border border-border bg-card p-4 shadow-sm">
            <button
                type="button"
                onClick={dismiss}
                aria-label="Dismiss install instructions"
                className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-muted hover:text-foreground"
            >
                <X size={15} aria-hidden="true" />
            </button>

            <h2 className="font-display text-sm font-semibold tracking-tight">
                Add VocabMaxx to your Home Screen
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
                Get a real app icon, a full screen without the Safari bars, and review reminders —
                iOS only allows notifications for installed apps.
            </p>

            <ol className="mt-3 space-y-2 text-xs text-ink-2">
                <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 flex-none items-center justify-center rounded-md bg-accent-soft text-[10px] font-bold text-accent">
                        1
                    </span>
                    Tap
                    <Share size={13} aria-hidden="true" className="text-accent" />
                    <span className="font-medium">Share</span> in the Safari toolbar
                </li>
                <li className="flex items-center gap-2">
                    <span className="flex h-5 w-5 flex-none items-center justify-center rounded-md bg-accent-soft text-[10px] font-bold text-accent">
                        2
                    </span>
                    Choose
                    <Plus size={13} aria-hidden="true" className="text-accent" />
                    <span className="font-medium">Add to Home Screen</span>
                </li>
            </ol>
        </div>
    )
}
