// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { isIOS, isIOSInstallCapable, isStandalone } from '@/lib/pwa/client'

const IPHONE_SAFARI =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const IPHONE_CHROME =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1'
const IPHONE_FIREFOX =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/127.0 Mobile/15E148 Safari/605.1.15'
const IPHONE_INSTAGRAM =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 331.0.0.35.90'
const MAC_SAFARI =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
const IPAD_OS =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
const ANDROID_CHROME =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'

/** Point `navigator` at a specific device/browser for one assertion. */
function setEnv(opts: { ua: string; platform?: string; maxTouchPoints?: number }) {
    for (const [key, value] of Object.entries({
        userAgent: opts.ua,
        platform: opts.platform ?? 'iPhone',
        maxTouchPoints: opts.maxTouchPoints ?? 5,
    })) {
        Object.defineProperty(window.navigator, key, { value, configurable: true })
    }
}

afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(window.navigator, 'standalone')
})

describe('isIOS', () => {
    it('detects iPhone', () => {
        setEnv({ ua: IPHONE_SAFARI })
        expect(isIOS()).toBe(true)
    })

    it('detects iPadOS, which masquerades as a Mac', () => {
        setEnv({ ua: IPAD_OS, platform: 'MacIntel', maxTouchPoints: 5 })
        expect(isIOS()).toBe(true)
    })

    it('does not mistake a real Mac for an iPad', () => {
        // Same UA string as iPadOS — only the touch-point count differs.
        setEnv({ ua: MAC_SAFARI, platform: 'MacIntel', maxTouchPoints: 0 })
        expect(isIOS()).toBe(false)
    })

    it('rejects Android', () => {
        setEnv({ ua: ANDROID_CHROME, platform: 'Linux armv8l', maxTouchPoints: 5 })
        expect(isIOS()).toBe(false)
    })
})

describe('isIOSInstallCapable', () => {
    it('allows iOS Safari, the only iOS browser that can install', () => {
        setEnv({ ua: IPHONE_SAFARI })
        expect(isIOSInstallCapable()).toBe(true)
    })

    // Chrome/Firefox on iOS are WebKit wrappers with no Add to Home Screen
    // item; showing install instructions there sends users hunting for a
    // button that does not exist.
    it.each([
        ['Chrome', IPHONE_CHROME],
        ['Firefox', IPHONE_FIREFOX],
        ['the Instagram in-app browser', IPHONE_INSTAGRAM],
    ])('rejects %s on iOS', (_name, ua) => {
        setEnv({ ua })
        expect(isIOSInstallCapable()).toBe(false)
    })

    it('rejects non-iOS platforms outright', () => {
        setEnv({ ua: ANDROID_CHROME, platform: 'Linux armv8l' })
        expect(isIOSInstallCapable()).toBe(false)
    })
})

describe('isStandalone', () => {
    function stubMatchMedia(matches: boolean) {
        vi.stubGlobal(
            'matchMedia',
            vi.fn().mockReturnValue({ matches, media: '(display-mode: standalone)' }),
        )
    }

    it('is false in a normal browser tab', () => {
        setEnv({ ua: IPHONE_SAFARI })
        stubMatchMedia(false)
        expect(isStandalone()).toBe(false)
    })

    it("honours iOS Safari's non-standard navigator.standalone flag", () => {
        setEnv({ ua: IPHONE_SAFARI })
        // iOS does not report the display-mode media query, so this flag is the
        // only signal available there.
        stubMatchMedia(false)
        Object.defineProperty(window.navigator, 'standalone', {
            value: true,
            configurable: true,
        })
        expect(isStandalone()).toBe(true)
    })

    it('honours the display-mode media query on other engines', () => {
        setEnv({ ua: ANDROID_CHROME, platform: 'Linux armv8l' })
        stubMatchMedia(true)
        expect(isStandalone()).toBe(true)
    })
})
