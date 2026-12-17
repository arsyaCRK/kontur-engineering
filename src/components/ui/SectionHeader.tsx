export interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  as?: 'h1' | 'h2';
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  as = 'h2',
  className = '',
}: SectionHeaderProps) {
  const Heading = as;

  return (
    <div className={`space-y-2.5 ${className}`.trim()}>
      <div className="inline-flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-block h-2 w-2 rounded-[1px] bg-[var(--accent-primary)]"
        />
        <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-muted)]">
          {eyebrow}
        </span>
      </div>
      <Heading
        className={
          as === 'h1'
            ? 'text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl'
            : 'text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl'
        }
      >
        {title}
      </Heading>
      {subtitle ? (
        <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
