import { Link } from "@tanstack/react-router";

export function Logo({ size = 44, withText = true, to = "/" }: { size?: number; withText?: boolean; to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-3">
      <img
        src="/brand/logo-600.jpg"
        alt="Golden Key Concierge"
        width={size}
        height={size}
        className="rounded-full ring-1 ring-gold/40"
        style={{ width: size, height: size }}
      />
      {withText && (
        <span className="hidden leading-none min-[400px]:block">
          <span className="block font-serif text-xl tracking-wide text-gold">Golden Key Privé</span>
          <span className="eyebrow block pt-1 text-[0.55rem] text-ivory/60">by Golden Key Concierge</span>
        </span>
      )}
    </Link>
  );
}
