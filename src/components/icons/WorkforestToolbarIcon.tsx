import type { ReactElement, SVGProps } from 'react'

type IconName = 'list-mode' | 'tree-mode' | 'pin-top'

const paths: Record<IconName, ReactElement> = {
  'list-mode': (
    <>
      <rect x="4" y="5" width="4" height="4" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="4" y="10" width="4" height="4" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="4" y="15" width="4" height="4" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M11 7h9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M11 12h9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M11 17h9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  'tree-mode': (
    <>
      <path d="M12 7.7v3.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 10.8H6.8c-1 0-1.8.8-1.8 1.8V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 10.8h5.2c1 0 1.8.8 1.8 1.8V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 10.8V15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="10.8" r="1.45" fill="currentColor" />
      <rect x="9.4" y="3.2" width="5.2" height="4.5" rx="1.3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="2.8" y="15.2" width="4.8" height="4.4" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="9.6" y="15.2" width="4.8" height="4.4" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="16.4" y="15.2" width="4.8" height="4.4" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </>
  ),
  'pin-top': (
    <>
      <path d="M8.2 4.5h7.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M9.4 5.5 8.7 12h6.6l-.7-6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M6.8 12h10.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 12v6.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 19.6 10.9 18h2.2L12 19.6Z" fill="currentColor" />
    </>
  ),
}

export function WorkforestToolbarIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  )
}
