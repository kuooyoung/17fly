interface StatePanelProps {
  title: string
  message?: string
  actionLabel?: string
  onAction?: () => void
  compact?: boolean
}

export function StatePanel({
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
}: StatePanelProps) {
  return (
    <div className={`state-panel${compact ? ' is-compact' : ''}`} role="status">
      <span className="state-mark" aria-hidden="true">
        !
      </span>
      <div>
        <h3>{title}</h3>
        {message ? <p>{message}</p> : null}
      </div>
      {actionLabel && onAction ? (
        <button className="ghost-button" type="button" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
