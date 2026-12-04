import type { ReactNode } from "react";
export function AdminHeader({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b border-border pb-5">
      <div className="min-w-0">
        <p className="eyebrow text-gold">{eyebrow}</p>
        <h1 className="mt-1 truncate text-3xl md:text-4xl">{title}</h1>
      </div>
      {action}
    </div>
  );
}
