"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.watchScreenLock = watchScreenLock;
/**
 * Reports whether the desktop's screen is locked: now, then on every change.
 * On macOS, a session switched away from (fast user switching) also counts as
 * locked; those events are macOS-only in Electron's powerMonitor. Returns the
 * unsubscribe.
 */
function watchScreenLock(pm, onChange, platform = process.platform) {
    const listeners = [
        ['lock-screen', () => onChange(true)],
        ['unlock-screen', () => onChange(false)],
    ];
    if (platform === 'darwin') {
        listeners.push(['user-did-resign-active', () => onChange(true)], 
        // Switching back may land on the lock screen: unlocked only if it isn't.
        [
            'user-did-become-active',
            () => onChange(pm.getSystemIdleState(1) === 'locked'),
        ]);
    }
    for (const [e, l] of listeners) {
        pm.on(e, l);
    }
    onChange(pm.getSystemIdleState(1) === 'locked');
    return () => {
        for (const [e, l] of listeners) {
            pm.removeListener(e, l);
        }
    };
}
