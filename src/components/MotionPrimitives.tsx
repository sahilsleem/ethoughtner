import {
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

/* 1. 3D Tilt wrapper with subtle radial cursor glare */
interface TiltCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  maxDeg?: number;
}

export function TiltCard({
  children,
  className = '',
  maxDeg = 5,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (event.pointerType === 'touch') return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * maxDeg * 2;
    const ry = (px - 0.5) * maxDeg * 2;

    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event);
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div
      ref={cardRef}
      className={`motion-tilt${tilt.active ? ' is-tilting' : ''} ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        ...style,
        transform: `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
      }}
      {...rest}
    >
      {children}
      <span
        className="motion-tilt-glare"
        aria-hidden="true"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(circle 190px at ${tilt.gx.toFixed(1)}% ${tilt.gy.toFixed(1)}%, rgba(255, 250, 244, 0.2), transparent 72%)`,
        }}
      />
    </div>
  );
}

/* 2. Number Pop-In */
export function AnimatedNumber({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  return (
    <span key={value} className={`motion-number-pop ${className}`.trim()}>
      {value}
    </span>
  );
}

/* 3. Text State Swap */
export function TextSwap({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`motion-text-swap ${className}`.trim()}>
      <span key={text} className="motion-text-swap-inner">
        {text}
      </span>
    </span>
  );
}

/* 6. Icon Swap */
export function IconSwap({
  swapKey,
  children,
}: {
  swapKey: string;
  children: ReactNode;
}) {
  return (
    <span className="motion-icon-swap">
      <span key={swapKey} className="motion-icon-swap-item">
        {children}
      </span>
    </span>
  );
}

/* 7. Self-drawing SVG Success Check */
export function SuccessCheckIcon() {
  return (
    <span className="motion-success-badge" aria-hidden="true">
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
        <circle
          cx="8"
          cy="8"
          r="6.5"
          stroke="currentColor"
          strokeWidth="1.35"
          opacity="0.35"
        />
        <path
          className="motion-success-check-path"
          d="M4.8 8.3L7.05 10.5L11.4 5.8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* 4. Lightweight localized Confetti Burst */
interface ConfettiPiece {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  delay: number;
  color: string;
  isCircle: boolean;
}

const CONFETTI_COLORS = [
  'var(--accent)',
  'var(--ink-secondary)',
  '#c8a57a',
  'var(--accent-dark)',
  'var(--edge-strong)',
];

export function ConfettiBurst({ burstKey }: { burstKey: number }) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (burstKey <= 0) return;

    const generated: ConfettiPiece[] = Array.from({ length: 22 }, (_, i) => {
      const angle = -Math.PI + (Math.PI * (i + 0.5)) / 22 + (Math.random() - 0.5) * 0.25;
      const dist = 58 + Math.random() * 115;
      return {
        id: i,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 22,
        rot: (Math.random() - 0.5) * 320,
        size: 4 + Math.random() * 4,
        delay: Math.random() * 110,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        isCircle: i % 3 === 0,
      };
    });

    setPieces(generated);
    const timer = window.setTimeout(() => setPieces([]), 1350);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  if (pieces.length === 0) return null;

  return (
    <div className="motion-confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={`${burstKey}-${p.id}`}
          className={`motion-confetti-piece${p.isCircle ? ' is-circle' : ''}`}
          style={
            {
              width: `${p.size}px`,
              height: p.isCircle ? `${p.size}px` : `${p.size * 1.45}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delay}ms`,
              '--confetti-dx': `${p.dx.toFixed(1)}px`,
              '--confetti-dy': `${p.dy.toFixed(1)}px`,
              '--confetti-rot': `${p.rot.toFixed(0)}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* 17. Stacked Toast with spring open, depth scale, swipe-to-dismiss, and height collapse */
export interface ToastItem {
  id: number;
  message: string;
  variant?: 'default' | 'success';
  closing?: boolean;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  const dragStartXRef = useRef<Record<number, number>>({});
  const [dragOffset, setDragOffset] = useState<Record<number, number>>({});

  if (toasts.length === 0) return null;

  return (
    <div className="motion-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast, idx) => {
        const depth = toasts.length - 1 - idx;
        const offsetX = dragOffset[toast.id] ?? 0;

        return (
          <div
            key={toast.id}
            className={`desk-toast motion-toast${toast.closing ? ' is-closing' : ''}`}
            style={{
              transform: `translate3d(${offsetX}px, ${depth * -6}px, 0) scale(${Math.max(0.9, 1 - depth * 0.05)})`,
              opacity: toast.closing ? 0 : Math.max(0.6, 1 - depth * 0.2),
              zIndex: 30 - depth,
            }}
            onPointerDown={(e) => {
              dragStartXRef.current[toast.id] = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const startX = dragStartXRef.current[toast.id];
              if (startX === undefined) return;
              setDragOffset((prev) => ({
                ...prev,
                [toast.id]: e.clientX - startX,
              }));
            }}
            onPointerUp={(e) => {
              const startX = dragStartXRef.current[toast.id];
              delete dragStartXRef.current[toast.id];
              const delta = startX !== undefined ? e.clientX - startX : 0;
              setDragOffset((prev) => {
                const next = { ...prev };
                delete next[toast.id];
                return next;
              });
              if (Math.abs(delta) > 48) {
                onDismiss(toast.id);
              }
            }}
            onClick={() => onDismiss(toast.id)}
          >
            {toast.variant === 'success' && <SuccessCheckIcon />}
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}

/* 20. Animated Checkbox with press squish + SVG path draw */
export function AnimatedCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className={`motion-checkbox${checked ? ' is-checked' : ''}`}>
      <input
        type="checkbox"
        className="motion-checkbox-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="motion-checkbox-box" aria-hidden="true">
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path
            className="motion-checkbox-path"
            d="M2.4 6.2L4.9 8.7L9.6 3.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="motion-checkbox-label">{label}</span>
    </label>
  );
}
