import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { MobileTabBar } from './MobileTabBar'
import { QuickCaptureProvider } from '@/components/capture/QuickCaptureProvider'
import { ServiceWorkerRegistrar } from '@/components/pwa/ServiceWorkerRegistrar'
import { OfflineBanner } from '@/components/pwa/OfflineBanner'

interface AppShellProps {
    children: React.ReactNode
    dueCount?: number
    userEmail: string
    displayName?: string | null
}

export function AppShell({ children, dueCount = 0, userEmail, displayName }: AppShellProps) {
    return (
        <QuickCaptureProvider>
            <ServiceWorkerRegistrar />
            <div className="flex h-screen-safe overflow-hidden bg-background">
                {/* Desktop sidebar */}
                <div className="hidden md:flex flex-shrink-0">
                    <Sidebar dueCount={dueCount} userEmail={userEmail} displayName={displayName} />
                </div>

                {/* Main column */}
                <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
                    {/* Outside <main> so it stays put while content scrolls. */}
                    <OfflineBanner />
                    <Topbar dueCount={dueCount} userEmail={userEmail} displayName={displayName} />
                    <main className="flex-1 overflow-y-auto">
                        {/* content-inset replaces pb-24/md:pb-8 so the last card
                            clears both the tab bar and the home indicator. */}
                        <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8 content-inset">
                            {children}
                        </div>
                    </main>
                </div>
                <MobileTabBar />
            </div>
        </QuickCaptureProvider>
    )
}
