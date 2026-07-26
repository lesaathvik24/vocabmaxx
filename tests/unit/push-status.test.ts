// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { getPushStatus } from '@/lib/push/client'

const IPHONE_SAFARI =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const DESKTOP_SAFARI =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'

function setUA(ua: string, platform = 'iPhone', maxTouchPoints = 5) {
    for (const [key, value] of Object.entries({ userAgent: ua, platform, maxTouchPoints })) {
        Object.defineProperty(window.navigator, key, { value, configurable: true })
    }
}

afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(window.navigator, 'standalone')
})

/**
 * iOS exposes no Notification or PushManager API inside a Safari tab — Apple
 * gates Web Push behind Add to Home Screen. The generic "unsupported" branch
 * would tell an iPhone user their browser can't do this, when in fact they are
 * one share-sheet away, so that case gets its own status.
 */
describe('getPushStatus on iOS without the push APIs', () => {
    it('reports needs-install in an iOS Safari tab', async () => {
        setUA(IPHONE_SAFARI)
        vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
        await expect(getPushStatus()).resolves.toBe('needs-install')
    })

    it('does not claim needs-install once already installed', async () => {
        setUA(IPHONE_SAFARI)
        vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
        Object.defineProperty(window.navigator, 'standalone', { value: true, configurable: true })
        // Standalone but still missing the APIs means genuinely unsupported —
        // an iOS version older than 16.4.
        await expect(getPushStatus()).resolves.toBe('unsupported')
    })

    it('reports plain unsupported off iOS', async () => {
        setUA(DESKTOP_SAFARI, 'MacIntel', 0)
        vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
        await expect(getPushStatus()).resolves.toBe('unsupported')
    })
})
