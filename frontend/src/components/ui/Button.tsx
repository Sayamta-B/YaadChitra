import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react'

type Variant = 'primary' | 'outline' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

interface CommonProps {
  variant?: Variant
  size?: Size
  loading?: boolean
  className?: string
  children: ReactNode
}

type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }

type AnchorProps = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }

const variantClasses: Record<Variant, string> = {
  primary: 'btn-primary',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
}

const sizeClasses: Record<Size, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
}

export default function Button(props: ButtonProps | AnchorProps) {
  const {
    variant = 'primary',
    size = 'md',
    loading = false,
    className = '',
    children,
  } = props

  const classes = [
    'btn',
    variantClasses[variant],
    sizeClasses[size],
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {loading && <span className="loading loading-spinner" aria-hidden />}
      {children}
    </>
  )

  if ('href' in props && props.href !== undefined) {
    const { href, variant: _v, size: _s, loading: _l, className: _c, children: _ch, ...rest } = props
    return (
      <a
        href={href}
        className={classes}
        aria-disabled={loading || undefined}
        {...rest}
      >
        {content}
      </a>
    )
  }

  const {
    variant: _v,
    size: _s,
    loading: _l,
    className: _c,
    children: _ch,
    type,
    disabled,
    ...rest
  } = props
  return (
    <button
      type={type ?? 'button'}
      className={classes}
      disabled={disabled || loading}
      {...rest}
    >
      {content}
    </button>
  )
}
