import { describe, it, expect } from 'vitest'
import manifest from '@/app/manifest'

/**
 * These assertions pin the fields iOS and Chrome actually gate installability
 * on. A regression here doesn't throw — the app just quietly stops being
 * installable, or starts opening in a browser tab — so it needs a test.
 */
describe('web app manifest', () => {
    const m = manifest()

    it('requests a chrome-free window', () => {
        // Anything other than `standalone`/`fullscreen` launches in Safari with
        // the address bar, which also means no web push on iOS.
        expect(m.display).toBe('standalone')
    })

    it('launches into the dashboard rather than the marketing page', () => {
        expect(m.start_url).toBe('/dashboard')
    })

    it('scopes the app to the whole origin so links stay in-app', () => {
        // A narrower scope would kick /review or /words out to Safari.
        expect(m.scope).toBe('/')
    })

    it('ships the 192px and 512px icons installability requires', () => {
        const sizes = (m.icons ?? []).map((i) => i.sizes)
        expect(sizes).toContain('192x192')
        expect(sizes).toContain('512x512')
    })

    it('ships a maskable icon distinct from the standard one', () => {
        const maskable = (m.icons ?? []).filter((i) => i.purpose === 'maskable')
        expect(maskable).toHaveLength(1)
        // Must not reuse an `any` icon: Android crops maskable icons to the
        // 80% safe zone, which would clip a full-bleed mark.
        const anySrcs = (m.icons ?? []).filter((i) => i.purpose === 'any').map((i) => i.src)
        expect(anySrcs).not.toContain(maskable[0].src)
    })

    it('keeps the background and theme colours in sync with the app background', () => {
        // Mismatched values produce a visible flash of the wrong colour on the
        // iOS launch screen.
        expect(m.background_color).toBe('#f6f8fc')
        expect(m.theme_color).toBe('#f6f8fc')
    })

    it('points every shortcut at a real in-scope route', () => {
        const urls = (m.shortcuts ?? []).map((s) => s.url)
        expect(urls.length).toBeGreaterThan(0)
        for (const url of urls) expect(url.startsWith('/')).toBe(true)
    })
})
