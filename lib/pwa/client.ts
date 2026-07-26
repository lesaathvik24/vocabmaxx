'use client'

/**
 * Home-screen install + service-worker plumbing.
 *
 * The worker was previously registered only inside `enablePush()`, so anyone
 * who declined notifications had no worker at all and therefore no offline
 * fallback. Registration now happens on app load, independent of push.
 */

export function isServiceWorkerSupported(): boolean {
    return typeof window !== 'undefined' && 'serviceWorker' in navigator
}

/**
 * True when the app was launched from the home screen rather than a browser
 * tab. `standalone` is the non-standard iOS Safari flag; the media query
 * covers every other engine.
 */
export function isStandalone(): boolean {
    if (typeof window === 'undefined') return false
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone
    return iosStandalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export function isIOS(): boolean {
    if (typeof window === 'undefined') return false
    const ua = navigator.userAgent
    // iPadOS 13+ reports itself as a Mac; the touch-point count is what
    // separates an iPad from a trackpad Mac.
    const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
    return /iPad|iPhone|iPod/.test(ua) || iPadOS
}

/**
 * Whether this browser can actually perform an "Add to Home Screen".
 * On iOS only Safari can install: Chrome, Firefox and Edge are all WebKit
 * wrappers whose share sheet has no such option, so prompting there sends
 * people looking for a button that does not exist.
 */
export function isIOSInstallCapable(): boolean {
    if (!isIOS()) return false
    const ua = navigator.userAgent
    // Every iOS browser says "Safari"; the in-app browsers add their own token.
    return !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|Line\//.test(ua)
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | undefined> {
    if (!isServiceWorkerSupported()) return undefined
    try {
        return await navigator.serviceWorker.register('/sw.js')
    } catch {
        // A missing worker degrades the app to "online only", which is fine.
        // Never let it break boot.
        return undefined
    }
}

/**
 * Drop every cache the worker owns. Called on sign-out so a shared device
 * doesn't hand cached build output to the next account.
 */
export async function clearServiceWorkerCaches(): Promise<void> {
    if (!isServiceWorkerSupported()) return
    try {
        const registration = await navigator.serviceWorker.getRegistration('/sw.js')
        registration?.active?.postMessage({ type: 'CLEAR_CACHES' })
    } catch {
        /* sign-out must never fail because of cache cleanup */
    }
}
