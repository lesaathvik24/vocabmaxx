import type { Metadata, Viewport } from 'next'
import { Inter, Inter_Tight, Source_Serif_4, JetBrains_Mono } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@/components/ui/sonner'
import { PostHogProvider } from '@/lib/analytics/posthog'
import { QueryProvider } from '@/lib/providers/query-provider'
import { cn } from '@/lib/utils'
import { siteUrl, siteName, siteDescription } from '@/lib/site'
import './globals.css'

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
})

const interTight = Inter_Tight({
    subsets: ['latin'],
    variable: '--font-inter-tight',
    weight: ['500', '600', '700'],
    display: 'swap',
})

const sourceSerif = Source_Serif_4({
    subsets: ['latin'],
    variable: '--font-source-serif',
    weight: ['400', '500', '600'],
    style: ['normal', 'italic'],
    display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-jetbrains-mono',
    weight: ['400', '500'],
    display: 'swap',
})

const title = 'VocabMaxx — capture words, own them'

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: '%s — VocabMaxx' },
    description: siteDescription,
    applicationName: siteName,
    keywords: [
        'vocabulary builder',
        'spaced repetition',
        'SM-2',
        'flashcards',
        'SRS',
        'Anki alternative',
        'learn words',
    ],
    alternates: { canonical: '/' },
    manifest: '/manifest.webmanifest',
    appleWebApp: {
        // Launches without Safari chrome once added to the iOS home screen.
        capable: true,
        title: siteName,
        // `default` keeps the status bar its own opaque strip. `black-translucent`
        // would pull content up underneath the notch, which this layout is not
        // built for.
        statusBarStyle: 'default',
    },
    other: {
        // Next 16 emits only the standardized `mobile-web-app-capable`, which
        // WebKit did not honour until Safari 17.4. iOS 16.4–17.3 — the versions
        // where web push first shipped — still read the Apple-prefixed name, and
        // without it they launch the app in a Safari tab instead of standalone.
        'apple-mobile-web-app-capable': 'yes',
    },
    openGraph: {
        type: 'website',
        url: siteUrl,
        siteName,
        title,
        description: siteDescription,
    },
    twitter: {
        card: 'summary_large_image',
        title,
        description: siteDescription,
    },
}

export const viewport: Viewport = {
    themeColor: '#f6f8fc',
    colorScheme: 'light',
    // Lets the page paint into the notch/home-indicator area so the safe-area
    // env() values used by the app shell are non-zero on iPhone.
    viewportFit: 'cover',
    // Zoom stays enabled on purpose — disabling it fails WCAG 1.4.4, and iOS
    // Safari ignores the request anyway.
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={cn(
                inter.variable,
                interTight.variable,
                sourceSerif.variable,
                jetbrainsMono.variable,
            )}
        >
            <body>
                <ThemeProvider
                    attribute="class"
                    forcedTheme="light"
                    enableSystem={false}
                >
                    <PostHogProvider>
                        <QueryProvider>
                            {children}
                        </QueryProvider>
                        <Toaster richColors position="bottom-right" />
                    </PostHogProvider>
                </ThemeProvider>
            </body>
        </html>
    )
}
