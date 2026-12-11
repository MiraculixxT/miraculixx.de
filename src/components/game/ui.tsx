import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";

export function Panel({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-show-panel/90 p-5 backdrop-blur-sm md:p-6 ${className}`}>
      {title && <h2 className="mb-3 font-unbounded text-base font-bold text-show-text">{title}</h2>}
      <div className="text-[15px] leading-relaxed text-show-muted">{children}</div>
    </section>
  );
}

type Variant = "gold" | "green" | "light" | "dark" | "ghost";
const VARIANTS: Record<Variant, string> = {
  gold: "bg-show-gold text-show-bg hover:brightness-110",
  green: "bg-show-green text-show-bg hover:brightness-110",
  light: "bg-show-text text-show-bg hover:bg-white",
  dark: "bg-show-raised text-show-text hover:bg-show-high",
  ghost: "border border-white/25 text-show-text hover:border-white/50 hover:bg-white/5",
};

export function Button({ variant = "dark", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-xl px-4 py-3 text-sm font-semibold transition duration-150 enabled:active:scale-[.96] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Logo({ tag, name = "ACTIVITY" }: { tag?: string; name?: string }) {
  return (
    <Link href="/game" className="flex items-center gap-3">
      <span className="font-unbounded text-2xl font-extrabold tracking-tight text-show-text">{name}</span>
      {tag && <span className="rounded-full bg-show-gold px-2.5 py-1 text-xs font-bold tracking-[0.15em] text-show-bg">{tag}</span>}
    </Link>
  );
}

export function Pill({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold tracking-wider ${className}`} style={style}>{children}</span>;
}

export function Banner({ className, children }: { className: string; children: string }) {
  return <div role="status" className={`fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-bold shadow-lg ${className}`}>{children}</div>;
}
