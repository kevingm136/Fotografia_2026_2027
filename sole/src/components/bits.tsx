import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { IconX } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { setState, useStore } from "@/lib/store";

const STAR = "M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.5l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z";
function Row() {
  return (
    <svg viewBox="0 0 100 20" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={STAR} transform={`translate(${i * 20} 0)`} fill="currentColor" />
      ))}
    </svg>
  );
}
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("stars text-stone", className)} aria-hidden="true">
      <Row />
      <span className="on" style={{ width: `${(rating / 5) * 100}%` }}>
        <Row />
      </span>
    </span>
  );
}

export function IconButton({
  label,
  children,
  className,
  ...rest
}: { label: string; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full text-ink transition-[background-color,transform] duration-200 hover:bg-hover active:scale-95",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function CountBadge({ n, pulse }: { n: number; pulse?: number }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.span
          key={pulse ?? 0}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: [1.35, 1], opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 0.8, 0.2, 1] }}
          className="tnum absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[11px] leading-none font-extrabold text-canvas"
          aria-hidden="true"
        >
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function CloseButton({ label = "Cerrar", onClick }: { label?: string; onClick: () => void }) {
  return (
    <IconButton label={label} onClick={onClick} className="bg-surface/70 hover:bg-hover">
      <IconX size={20} stroke={1.8} />
    </IconButton>
  );
}

/* Aviso flotante en la capa superior: queda encima de los paneles abiertos */
export function Toast() {
  const t = useStore((s) => s.toast);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !t) return;
    try {
      if (el.matches(":popover-open")) el.hidePopover();
      el.showPopover();
    } catch {
      /* sin soporte de popover: el aviso queda en el flujo normal */
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState({ toast: null }), 3200);
    return () => clearTimeout(timer.current);
  }, [t]);

  return (
    <div
      ref={ref}
      popover="manual"
      className="pointer-events-none m-0 w-full max-w-none border-0 bg-transparent p-0"
      style={{ inset: "auto 0 24px 0" }}
    >
      <div role="status" aria-live="polite" className="flex justify-center px-4">
        <AnimatePresence>
          {t && (
            <motion.div
              key={t.id}
              initial={{ y: 24, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 12, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-5 text-[14px] font-semibold text-canvas shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)]"
              onPointerEnter={() => clearTimeout(timer.current)}
              onPointerLeave={() => (timer.current = window.setTimeout(() => setState({ toast: null }), 1400))}
            >
              <span>{t.text}</span>
              {t.bag ? (
                <a
                  href="#bolsa"
                  className="rounded-full bg-canvas/15 px-4 py-2 text-[13px] font-extrabold hover:bg-canvas/25"
                  onClick={() => setState({ toast: null })}
                >
                  Ver bolsa
                </a>
              ) : (
                <span className="w-3" />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
