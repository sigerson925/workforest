interface BackdropProps {
  show: boolean
  onClick: () => void
  variant?: 'dim' | 'blur'
  interactive?: boolean
}

export function Backdrop({ show, onClick, variant = 'dim', interactive = true }: BackdropProps) {
  return (
    <div
      className={`overlay overlay--${variant}${interactive ? '' : ' overlay--passive'}${show ? ' show' : ''}`}
      onClick={onClick}
      aria-hidden="true"
    />
  )
}
