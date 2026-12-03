import type { ReactNode, CSSProperties } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: CSSProperties;
  type?: 'button' | 'submit';
  small?: boolean;
}

const STYLES: Record<Variant, CSSProperties> = {
  primary:   { backgroundColor: '#2563eb', color: '#fff', border: '1px solid #2563eb' },
  secondary: { backgroundColor: '#fff', color: '#374151', border: '1px solid #d1d5db' },
  danger:    { backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' },
  ghost:     { backgroundColor: 'transparent', color: '#6b7280', border: '1px solid transparent' },
};

export default function Button({ children, onClick, variant = 'primary', disabled, style, type = 'button', small }: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: small ? '5px 12px' : '8px 16px',
        borderRadius: 8,
        fontSize: small ? 12 : 13,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'opacity 0.15s, background 0.15s',
        whiteSpace: 'nowrap',
        ...STYLES[variant],
        ...style,
      }}
    >
      {children}
    </button>
  );
}
