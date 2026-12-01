"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { GlobeIcon } from "./ui";

export interface RailEntry {
  href: string;
  name: string;
  icon: string | null;
}

export default function McRail({ entries }: { entries: RailEntry[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Projects" className="sticky top-0 z-30 flex shrink-0 gap-2 overflow-x-auto bg-[#111214] p-3 md:h-screen md:w-[76px] md:flex-col md:items-center md:overflow-visible md:py-4">
      <RailItem href="/stats/mc" name="Global stats" active={pathname === "/stats/mc"}>
        <GlobeIcon />
      </RailItem>
      <span aria-hidden className="mx-1 w-0.5 shrink-0 rounded bg-mr-divider md:mx-0 md:my-1 md:h-0.5 md:w-8" />
      {entries.map((e) => (
        <RailItem key={e.href} href={e.href} name={e.name} active={pathname.startsWith(e.href)}>
          {e.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.icon} alt="" width={48} height={48} className="h-full w-full object-cover" />
          ) : (
            <span className="text-lg font-bold">{e.name.slice(0, 2)}</span>
          )}
        </RailItem>
      ))}
    </nav>
  );
}

function RailItem({ href, name, active, children }: { href: string; name: string; active: boolean; children: ReactNode }) {
  return (
    <Link href={href} aria-label={name} aria-current={active ? "page" : undefined} className="group relative flex shrink-0 items-center">
      <span
        aria-hidden
        className={`absolute -left-3 hidden w-1 rounded-r bg-mr-contrast transition-all md:block ${active ? "h-10" : "h-0 group-hover:h-5"}`}
      />
      <span
        className={`flex h-12 w-12 items-center justify-center overflow-hidden transition-all duration-200 ${
          active ? "rounded-[16px] bg-mr-brand text-mr-bg" : "rounded-[24px] bg-mr-raised text-mr-text group-hover:rounded-[16px] group-hover:bg-mr-brand group-hover:text-mr-bg"
        }`}
      >
        {children}
      </span>
      <span className="pointer-events-none absolute left-full z-40 ml-4 hidden whitespace-nowrap rounded-[8px] bg-[#111214] px-3 py-1.5 text-sm font-semibold text-mr-contrast opacity-0 shadow-xl transition group-hover:opacity-100 md:block">
        {name}
      </span>
    </Link>
  );
}
