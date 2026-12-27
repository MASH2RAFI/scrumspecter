"use client";

import { useEffect } from "react";
import { toast } from "sonner";

const TOAST_ID = "offline";

// With no connection the app is a page to read: links, view tabs, scrolling and closing what is open work, nothing else does.
// Added when this code loads, not in an effect, so it runs before the window listeners of the drag libraries.
const ALLOWED = 'a[href], [role="tab"], [data-dialog-close], [data-offline-ok]';
const FIELDS = 'input, textarea, select, [contenteditable="true"]';
const EVENTS = ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "dblclick", "auxclick", "contextmenu",
    "keydown", "beforeinput", "input", "change", "submit", "dragstart", "drop", "focusin"];
// The rest are only kept from the app: the browser still scrolls, selects text and runs its own shortcuts
const CANCELLED = new Set(["click", "dblclick", "auxclick", "beforeinput", "submit", "dragstart", "drop"]);

const viewOnly = (event: Event) => {
    if (navigator.onLine) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(ALLOWED)) return;
    if (event instanceof KeyboardEvent && (event.key === "Tab" || event.key === "Escape")) return;
    // No field takes the cursor, so no keyboard comes up on a phone
    if (event.type === "focusin") (target?.closest(FIELDS) as HTMLElement | null)?.blur();
    if (CANCELLED.has(event.type)) event.preventDefault();
    event.stopImmediatePropagation();
};

if (typeof window !== "undefined") {
    for (const type of EVENTS) window.addEventListener(type, viewOnly, { capture: true });
}

// Starts the service worker that keeps the app on this device (public/sw.js; production only, where files don't change under it),
// and says so in a toast while there is no connection: what is shown is what was saved here, and nothing can be saved back.
export const OfflineSupport = () => {
    useEffect(() => {
        if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
        navigator.serviceWorker.register("/sw.js").catch(() => {});
    }, []);

    useEffect(() => {
        const goOffline = () => {
            // A field already being typed in lets go
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            toast.warning("You're offline", {
            id: TOAST_ID,
            duration: Infinity,
            description: "View only: this is what was saved on this device. You can make changes once you are back online.",
            });
        };
        const goOnline = () => {
            toast.dismiss(TOAST_ID);
            toast.success("Back online");
        };
        if (!navigator.onLine) goOffline();
        window.addEventListener("offline", goOffline);
        window.addEventListener("online", goOnline);
        return () => {
            window.removeEventListener("offline", goOffline);
            window.removeEventListener("online", goOnline);
            toast.dismiss(TOAST_ID);
        };
    }, []);

    return null;
};
