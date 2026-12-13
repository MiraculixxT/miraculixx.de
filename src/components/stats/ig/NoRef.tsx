"use client";

import { useEffect, useRef } from "react";

/** ?noref drops the referral code from the next store link that is opened or right-clicked, then resets */
export default function NoRef() {
  // Kept in memory because the views rewrite the URL on load
  const armed = useRef(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("noref")) armed.current = true;

    const onUse = (event: MouseEvent) => {
      if (!armed.current || (event.type === "auxclick" && event.button !== 1)) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href*="igr="]');
      if (!link) return;
      armed.current = false;

      const original = link.href;
      const clean = new URL(original);
      clean.searchParams.delete("igr");
      link.href = clean.toString();
      setTimeout(() => { link.href = original; });

      const page = new URL(window.location.href);
      if (page.searchParams.has("noref")) {
        page.searchParams.delete("noref");
        window.history.replaceState(null, "", page);
      }
    };

    const events = ["click", "auxclick", "contextmenu"] as const;
    events.forEach((name) => document.addEventListener(name, onUse, true));
    return () => events.forEach((name) => document.removeEventListener(name, onUse, true));
  }, []);

  return null;
}
