import { test, expect, devices } from '@playwright/test'

/**
 * Guards the home-screen install contract.
 *
 * Every assertion here is something that fails *silently* in production: a
 * dropped meta tag doesn't throw, it just makes the app open in a Safari tab
 * with no push, and nobody notices until an iPhone user reports it. Run against
 * a built server (`pnpm build && pnpm start`), not `next dev`.
 */

test.describe('installability', () => {
    // Unauthenticated and statically rendered, so it carries the root layout's
    // head without needing a session.
    test.beforeEach(async ({ page }) => {
        await page.goto('/offline')
    })

    test('declares itself a standalone web app to both old and new WebKit', async ({ page }) => {
        // Next 16 emits the standardized name; iOS 16.4–17.3 only reads Apple's.
        // Both must be present or older iPhones launch in a browser tab.
        await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
            'content',
            'yes',
        )
        await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute(
            'content',
            'yes',
        )
    })

    test('opts into the full screen so safe-area insets resolve', async ({ page }) => {
        // Without viewport-fit=cover every env(safe-area-inset-*) is 0 and the
        // tab bar sits under the home indicator.
        await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
            'content',
            /viewport-fit=cover/,
        )
    })

    test('links a manifest that asks for a chrome-free window', async ({ page, request }) => {
        await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
            'href',
            '/manifest.webmanifest',
        )

        const res = await request.get('/manifest.webmanifest')
        expect(res.ok()).toBe(true)

        const manifest = await res.json()
        expect(manifest.display).toBe('standalone')
        expect(manifest.start_url).toBe('/dashboard')
        expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
            expect.arrayContaining(['192x192', '512x512']),
        )
    })

    test('serves the icons the manifest promises', async ({ request }) => {
        const res = await request.get('/manifest.webmanifest')
        const manifest = await res.json()

        for (const icon of manifest.icons) {
            const iconRes = await request.get(icon.src)
            expect(iconRes.ok(), `${icon.src} should exist`).toBe(true)
        }
    })

    test('ships an apple-touch-icon for the home screen tile', async ({ page }) => {
        await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1)
    })
})

test.describe('offline behaviour', () => {
    // Service workers are a Chromium-only capability in Playwright.
    test.skip(({ browserName }) => browserName !== 'chromium', 'needs service worker support')

    test('falls back to the offline screen instead of a browser error', async ({ browser }) => {
        const context = await browser.newContext({
            ...devices['iPhone 14 Pro'],
            serviceWorkers: 'allow',
        })
        const page = await context.newPage()

        await page.goto('/offline')
        await page.evaluate(async () => {
            await navigator.serviceWorker.register('/sw.js')
            await navigator.serviceWorker.ready
        })

        // The worker precaches the fallback at install so it is present the
        // very first time the network drops, not just after a prior visit.
        const cachedPaths = await page.evaluate(async () => {
            const names = await caches.keys()
            const paths: string[] = []
            for (const name of names) {
                const keys = await (await caches.open(name)).keys()
                paths.push(...keys.map((r) => new URL(r.url).pathname))
            }
            return paths
        })
        expect(cachedPaths).toContain('/offline')

        await context.setOffline(true)
        // A route never visited before, so this can only be served by the
        // worker's navigation fallback.
        await page.goto('/dashboard').catch(() => undefined)
        await expect(page.locator('h1')).toContainText(/offline/i)

        await context.close()
    })

    test('never caches authenticated pages or API responses', async ({ browser }) => {
        const context = await browser.newContext({ serviceWorkers: 'allow' })
        const page = await context.newPage()

        await page.goto('/offline')
        await page.evaluate(async () => {
            await navigator.serviceWorker.register('/sw.js')
            await navigator.serviceWorker.ready
        })
        await page.goto('/auth/sign-in')

        const cachedPaths = await page.evaluate(async () => {
            const names = await caches.keys()
            const paths: string[] = []
            for (const name of names) {
                const keys = await (await caches.open(name)).keys()
                paths.push(...keys.map((r) => new URL(r.url).pathname))
            }
            return paths
        })

        // Caching user-scoped HTML would hand one account's words to the next
        // person signed in on the same device.
        for (const path of cachedPaths) {
            expect(path.startsWith('/api/'), `${path} must not be cached`).toBe(false)
        }
        expect(cachedPaths).not.toContain('/dashboard')
        expect(cachedPaths).not.toContain('/auth/sign-in')

        await context.close()
    })
})
