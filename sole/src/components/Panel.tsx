import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ¿El navegador anima la salida de la capa superior (overlay + display discreto)? */
let exitSupport: boolean | null = null;
function canAnimateExit() {
  if (exitSupport !== null) return exitSupport;
  const css = window.CSS;
  if (!css?.supports?.("overlay", "auto") || !css.supports("transition-behavior", "allow-discrete")) return (exitSupport = false);
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.append(probe);
  probe.getBoundingClientRect();
  probe.style.setProperty("display", "none", "important");
  exitSupport = getComputedStyle(probe).display !== "none";
  probe.remove();
  return exitSupport;
}

export async function closePanel(d: HTMLDialogElement) {
  if (!d.open) return;
  if (canAnimateExit() || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    d.close();
    return;
  }
  d.dataset.closing = "";
  await Promise.allSettled(d.getAnimations({ subtree: true }).map((a) => a.finished));
  delete d.dataset.closing;
  d.close();
}

const hasClosedBy = typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;

interface Props {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
  /** Mantener el contenido montado aunque el panel esté cerrado */
  keepMounted?: boolean;
}

export function Panel({ open, onClose, label, className, style, children, keepMounted }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    const d = ref.current!;
    if (open) {
      setMounted(true);
      if (!d.open) {
        delete d.dataset.closing;
        d.showModal();
      }
    } else if (d.open) {
      closePanel(d);
    }
  }, [open]);

  useEffect(() => {
    const d = ref.current!;
    const handleClose = () => {
      setMounted(false);
      onCloseRef.current();
    };
    d.addEventListener("close", handleClose);

    /* Cierre al tocar fuera donde aún no existe closedby="any" */
    let down = false;
    const outside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => (down = e.target === d && outside(e));
    const onUp = (e: PointerEvent) => {
      if (down && e.target === d && outside(e)) closePanel(d);
      down = false;
    };
    if (!hasClosedBy) {
      d.addEventListener("pointerdown", onDown);
      d.addEventListener("pointerup", onUp);
    }
    return () => {
      d.removeEventListener("close", handleClose);
      d.removeEventListener("pointerdown", onDown);
      d.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={cn("panel", className)}
      style={style}
      aria-label={label}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {(mounted || keepMounted) && children}
    </dialog>
  );
}
