import { cn } from '../../utils/cn'

export function GlassCard({ children, className = '', hover = false, padding = true, ...rest }) {
  return (
    <div
      className={cn(
        'glass-panel rounded-2xl',
        hover && 'glass-panel-hover',
        padding && 'p-5 density-pad',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
