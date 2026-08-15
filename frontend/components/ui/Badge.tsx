import clsx from 'clsx';

const RISK_STYLES: Record<string, string> = {
  low: 'bg-ok/10 text-ok border-ok/30',
  moderate: 'bg-warn/10 text-warn border-warn/30',
  high: 'bg-signal/10 text-signal border-signal/30',
  severe: 'bg-alert/10 text-alert border-alert/30',
  ok: 'bg-ok/10 text-ok border-ok/30',
  error: 'bg-alert/10 text-alert border-alert/30',
  not_implemented: 'bg-fog/10 text-fog border-fog/30',
};

export function Badge({
  children,
  tone = 'ok',
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof RISK_STYLES;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-mono uppercase tracking-wide',
        RISK_STYLES[tone] ?? RISK_STYLES.ok,
        className,
      )}
    >
      {children}
    </span>
  );
}
