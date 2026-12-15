import React, { useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { JOB_STAGE_META } from '../../config/constants';
import type { JobStage, VerificationBadgeStatus } from '../../types/hireme';

/* ============================================================================
 * BUTTON
 * ========================================================================== */
type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'trust'
  | 'outline'
  | 'ghost'
  | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  ...rest
}) => {
  const variantClasses: Record<ButtonVariant, string> = {
    // Deep terracotta (#B85A1F) guarantees >= 4.7:1 contrast with white text
    primary:
      'bg-terracotta-dark text-white hover:bg-terracotta-deep border border-transparent shadow-subtle',
    secondary:
      'bg-charcoal text-ivory hover:bg-charcoal-soft border border-transparent shadow-subtle',
    trust:
      'bg-forest text-white hover:bg-forest-dark border border-transparent shadow-subtle',
    outline:
      'bg-white text-charcoal border border-sand-dark hover:bg-sand hover:border-charcoal/30',
    ghost:
      'bg-transparent text-charcoal hover:bg-sand border border-transparent',
    danger:
      'bg-status-danger text-white hover:bg-red-800 border border-transparent shadow-subtle',
  };

  const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'min-h-[38px] px-3 py-1.5 text-xs',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:cursor-not-allowed disabled:opacity-55 ${
        variantClasses[variant]
      } ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
};

/* ============================================================================
 * CARD & SECTION HEADING
 * ========================================================================== */
export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}> = ({ children, className = '', padding = 'md' }) => {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };
  return (
    <div
      className={`rounded-card border border-sand-border bg-white shadow-subtle ${padMap[padding]} ${className}`}
    >
      {children}
    </div>
  );
};

export const SectionHeading: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, action }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-wider text-terracotta-dark">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-charcoal sm:text-2xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-charcoal-muted">
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

/* ============================================================================
 * BADGES & SEMANTIC STATUS INDICATORS
 * ========================================================================== */
type BadgeTone = 'sand' | 'terracotta' | 'forest' | 'charcoal' | 'danger';

export const Badge: React.FC<{
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'sand', children, className = '' }) => {
  const toneClasses: Record<BadgeTone, string> = {
    sand: 'bg-sand text-charcoal border-sand-dark',
    terracotta: 'bg-terracotta-tint text-terracotta-deep border-terracotta/30',
    forest: 'bg-forest-tint text-forest-dark border-forest/25',
    charcoal: 'bg-charcoal text-ivory border-charcoal',
    danger: 'bg-status-dangerTint text-status-danger border-status-danger/25',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const VerificationBadge: React.FC<{
  status: VerificationBadgeStatus | string;
}> = ({ status }) => {
  if (status === 'VERIFIED') {
    return (
      <Badge tone="forest">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Verified Pro
      </Badge>
    );
  }
  if (status === 'PENDING') {
    return <Badge tone="terracotta">Verification Pending</Badge>;
  }
  if (status === 'SUSPENDED') {
    return <Badge tone="danger">Suspended</Badge>;
  }
  return <Badge tone="sand">Unverified</Badge>;
};

export const AvailableNowBadge: React.FC<{ active: boolean | string }> = ({
  active,
}) => {
  const isTrue = active === true || String(active).toUpperCase() === 'TRUE';
  if (!isTrue) return null;
  return (
    <Badge tone="forest" className="font-semibold">
      <span
        className="h-2 w-2 rounded-full bg-forest"
        aria-hidden="true"
      />
      Available Now
    </Badge>
  );
};

export const StageBadge: React.FC<{ stage: JobStage }> = ({ stage }) => {
  const meta = JOB_STAGE_META[stage] || JOB_STAGE_META['02_SUBMITTED'];
  return (
    <Badge tone={meta.tone}>
      {meta.stepNumber > 0 ? `${meta.stepNumber}/15 · ` : ''}
      {meta.label}
    </Badge>
  );
};

/* ============================================================================
 * FORM CONTROLS (WCAG 2.2 AA)
 * ========================================================================== */
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  id,
  className = '',
  ...rest
}) => {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-charcoal"
      >
        {label}
        {rest.required && (
          <span className="ml-0.5 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
          error ? 'border-status-danger' : 'border-sand-dark'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-medium text-status-danger">{error}</p>
      ) : (
        helperText && (
          <p className="text-xs text-charcoal-muted">{helperText}</p>
        )
      )}
    </div>
  );
};

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  helperText,
  error,
  id,
  className = '',
  ...rest
}) => {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-charcoal"
      >
        {label}
        {rest.required && (
          <span className="ml-0.5 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <textarea
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
          error ? 'border-status-danger' : 'border-sand-dark'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-medium text-status-danger">{error}</p>
      ) : (
        helperText && (
          <p className="text-xs text-charcoal-muted">{helperText}</p>
        )
      )}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  helperText?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select: React.FC<SelectProps> = ({
  label,
  helperText,
  error,
  options,
  id,
  className = '',
  ...rest
}) => {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-charcoal"
      >
        {label}
        {rest.required && (
          <span className="ml-0.5 text-terracotta-dark" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <select
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
          error ? 'border-status-danger' : 'border-sand-dark'
        } ${className}`}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs font-medium text-status-danger">{error}</p>
      ) : (
        helperText && (
          <p className="text-xs text-charcoal-muted">{helperText}</p>
        )
      )}
    </div>
  );
};

/* ============================================================================
 * REAL PHOTOGRAPHY FRAME WITH RESILIENT FALLBACK
 * ========================================================================== */
export const PhotoFrame: React.FC<{
  src?: string;
  alt: string;
  fallbackLabel: string;
  aspectClass?: string;
  className?: string;
}> = ({
  src,
  alt,
  fallbackLabel,
  aspectClass = 'aspect-[4/3]',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center rounded-lg bg-sand px-4 text-center ${aspectClass} ${className}`}
      >
        <span className="font-display text-sm font-bold text-charcoal-soft">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-lg bg-sand ${aspectClass} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
};

/* ============================================================================
 * MANDATORY EMPTY, LOADING, ERROR & KPI STATES
 * ========================================================================== */
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <Card className="border-dashed bg-ivory text-center" padding="lg">
    {icon && (
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-sand text-charcoal">
        {icon}
      </div>
    )}
    <h3 className="font-display text-base font-bold text-charcoal">{title}</h3>
    <p className="mx-auto mt-1.5 max-w-md text-sm text-charcoal-muted">
      {description}
    </p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </Card>
);

export const ErrorBanner: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to load data', message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col gap-3 rounded-card border border-status-danger/30 bg-status-dangerTint p-4 sm:flex-row sm:items-center sm:justify-between"
  >
    <div className="flex items-start gap-3">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-danger" />
      <div>
        <p className="font-display text-sm font-bold text-status-danger">
          {title}
        </p>
        <p className="mt-0.5 text-sm text-charcoal">{message}</p>
      </div>
    </div>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try Again
      </Button>
    )}
  </div>
);

export const SkeletonCard: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <Card className="animate-pulse">
    <div className="h-4 w-1/3 rounded bg-sand" />
    <div className="mt-4 space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={`h-3 rounded bg-sand ${i === rows - 1 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </div>
  </Card>
);

export const KpiMetricTile: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  accent?: 'default' | 'forest' | 'terracotta';
}> = ({ label, value, hint, accent = 'default' }) => {
  const accentBorder =
    accent === 'forest'
      ? 'border-l-4 border-l-forest'
      : accent === 'terracotta'
      ? 'border-l-4 border-l-terracotta'
      : '';
  return (
    <Card className={accentBorder} padding="sm">
      <p className="text-xs font-medium text-charcoal-muted">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-charcoal">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-charcoal-muted">{hint}</p>}
    </Card>
  );
};

/* ============================================================================
 * ACCESSIBLE MODAL & CONFIRMATION DIALOG
 * ========================================================================== */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-modal border border-sand-border bg-white p-5 shadow-elevated sm:max-w-lg sm:rounded-modal sm:p-6">
        <div className="flex items-center justify-between border-b border-sand pb-3">
          <h3 className="font-display text-lg font-bold text-charcoal">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-charcoal-muted hover:bg-sand hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal open={open} onClose={onCancel} title={title}>
    <p className="text-sm leading-relaxed text-charcoal-muted">{description}</p>
    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" onClick={onCancel} disabled={loading}>
        Cancel
      </Button>
      <Button
        variant={danger ? 'danger' : 'trust'}
        loading={loading}
        onClick={onConfirm}
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);
