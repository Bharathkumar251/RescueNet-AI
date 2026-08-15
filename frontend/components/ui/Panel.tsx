import clsx from 'clsx';

export function Panel({
  children,
  className,
  as: Component = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
}) {
  return (
    <Component
      className={clsx(
        'rounded-2xl border border-line bg-panel/80 backdrop-blur-sm',
        className,
      )}
    >
      {children}
    </Component>
  );
}
