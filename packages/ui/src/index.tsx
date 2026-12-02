import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from 'react';
import { forwardRef } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  target?: string;
  rel?: string;
};
const base =
  'inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--focus))] disabled:pointer-events-none disabled:opacity-50';
const variants = {
  primary:
    'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:opacity-90',
  secondary:
    'border border-[hsl(var(--border))] bg-[hsl(var(--surface))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary))]',
  ghost: 'text-[hsl(var(--foreground))] hover:bg-[hsl(var(--secondary))]',
};
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className = '', variant = 'primary', href, target, rel, ...props },
    ref,
  ) {
    const style = `${base} ${variants[variant]} ${className}`;
    if (href)
      return (
        <a
          className={style}
          href={href}
          target={target}
          rel={rel}
          {...(props as HTMLAttributes<HTMLAnchorElement>)}
        />
      );
    return <button ref={ref} className={style} {...props} />;
  },
);
export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className = '', ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2.5 text-[hsl(var(--foreground))] focus-visible:ring-2 focus-visible:ring-[hsl(var(--focus))] ${className}`}
      {...props}
    />
  );
});
export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = '', ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={`w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--surface))] px-3 py-2.5 text-[hsl(var(--foreground))] focus-visible:ring-2 focus-visible:ring-[hsl(var(--focus))] ${className}`}
      {...props}
    />
  );
});
export function Card({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--surface))] shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}) {
  const styles = {
    neutral: 'bg-[hsl(var(--secondary))] text-[hsl(var(--muted))]',
    success: 'bg-[hsl(var(--success)/.12)] text-[hsl(var(--success))]',
    warning: 'bg-[hsl(var(--warning)/.12)] text-[hsl(var(--warning))]',
    danger: 'bg-[hsl(var(--danger)/.12)] text-[hsl(var(--danger))]',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[tone]}`}
    >
      {children}
    </span>
  );
}
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded bg-[hsl(var(--secondary))] ${className}`}
    />
  );
}
export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}
export function Toast({
  message,
  role = 'status',
}: {
  message: string;
  role?: 'status' | 'alert';
}) {
  return (
    <div
      role={role}
      className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-3 text-sm"
    >
      {message}
    </div>
  );
}
export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return <span title={label}>{children}</span>;
}
export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="tablist" aria-label="Tabs">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
export function Dropdown({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <select
        className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-2 text-[hsl(var(--foreground))]"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Dialog({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--surface))] p-5 text-[hsl(var(--foreground))]"
      >
        <button type="button" aria-label="Close dialog" onClick={onClose}>
          ×
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  );
}
export function IconButton({
  label,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-grid h-10 w-10 place-items-center rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--secondary))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--focus))] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
export function Divider({ className = '' }: { className?: string }) {
  return <hr className={`border-[hsl(var(--border))] ${className}`} />;
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <section className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-[hsl(var(--border))] p-8 text-center">
      <h2 className="font-semibold text-[hsl(var(--foreground))]">{title}</h2>
      {description && (
        <p className="max-w-md text-sm text-[hsl(var(--muted))]">
          {description}
        </p>
      )}
      {action}
    </section>
  );
}
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[hsl(var(--foreground))]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-[hsl(var(--muted))]">{description}</p>
        )}
      </div>
      {actions}
    </header>
  );
}
export function Avatar({
  name,
  src,
  size = 'md',
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dimension =
    size === 'sm'
      ? 'h-7 w-7 text-xs'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : 'h-9 w-9 text-sm';
  return src ? (
    <img
      src={src}
      alt={name}
      className={`rounded-full object-cover ${dimension}`}
    />
  ) : (
    <span
      aria-label={name}
      role="img"
      className={`inline-grid place-items-center rounded-full bg-[hsl(var(--accent))] font-semibold text-[hsl(var(--primary))] ${dimension}`}
    >
      {name.trim().slice(0, 2).toUpperCase()}
    </span>
  );
}
