export default function Badge({ children, variant = 'primary', size = 'sm' }) {
  const variants = {
    primary: 'badge-primary',
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
    gray: 'badge bg-gray-100 text-gray-600',
    purple: 'badge bg-purple-50 text-purple-700',
  };
  return (
    <span className={`${variants[variant] || variants.primary} ${size === 'xs' ? 'text-xs px-2 py-0.5' : ''}`}>
      {children}
    </span>
  );
}
