import { WorkforestToolbarIcon } from './WorkforestToolbarIcon'

export function ToolbarListModeIcon() {
  return <WorkforestToolbarIcon name="list-mode" className="workforest-toolbar-icon" />
}

export function ToolbarTreeModeIcon() {
  return <WorkforestToolbarIcon name="tree-mode" className="workforest-toolbar-icon" />
}

export function ToolbarPinTopIcon() {
  return <WorkforestToolbarIcon name="pin-top" className="workforest-toolbar-icon" />
}

export function WorkForestMarkIcon() {
  return (
    <img
      className="workforest-mark-icon"
      src="/workforest_icon_64.png"
      srcSet="/workforest_icon_32.png 32w, /workforest_icon_64.png 64w, /workforest_icon_128.png 128w"
      sizes="26px"
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  )
}

export function WorktreeMapIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9.25" y="3.25" width="5.5" height="5" rx="1.5" />
      <rect x="3.5" y="15.25" width="5.5" height="5" rx="1.5" />
      <rect x="9.25" y="15.25" width="5.5" height="5" rx="1.5" />
      <rect x="15" y="15.25" width="5.5" height="5" rx="1.5" />
      <path d="M12 8.25v3.75" />
      <path d="M6.25 15.25V12h11.5v3.25" />
      <path d="M12 12v3.25" />
    </svg>
  )
}

export function QueueStackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="5" width="4.5" height="4.5" rx="1.3" />
      <rect x="4" y="10" width="4.5" height="4.5" rx="1.3" />
      <rect x="4" y="15" width="4.5" height="4.5" rx="1.3" />
      <path d="M11.5 7.25h7.5" />
      <path d="M11.5 12.25h7.5" />
      <path d="M11.5 17.25h7.5" />
    </svg>
  )
}

export function PushPinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.5v11.5" />
      <path d="M8 7.5h8" />
      <path d="M9.5 7.5v4.5l-2.75 2.5h10.5L14.5 12V7.5" />
      <path d="M12 15v5.5" />
    </svg>
  )
}

export function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 7h14" />
      <path d="M5 12h14" />
      <path d="M5 17h14" />
    </svg>
  )
}

export function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 12h.01" strokeWidth="3" />
      <path d="M12 12h.01" strokeWidth="3" />
      <path d="M18 12h.01" strokeWidth="3" />
    </svg>
  )
}

export function TagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 4.5h7.3L20 13.2 13.2 20 4.5 11.3 4 4.5Z" />
      <circle cx="8.2" cy="8.2" r="1.25" />
    </svg>
  )
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m16.2 16.2 4 4" />
    </svg>
  )
}

export function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" />
      <path d="M9.75 19.25a2.5 2.5 0 0 0 4.5 0" />
    </svg>
  )
}

export function MinimizeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 12h10" />
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 7l10 10" />
      <path d="M17 7 7 17" />
    </svg>
  )
}

export function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  )
}

export function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m4 4 16 16" />
      <path d="M10.6 10.6A2.4 2.4 0 0 0 12 14.4a2.4 2.4 0 0 0 1.4-.44" />
      <path d="M8.9 5.8A9.4 9.4 0 0 1 12 5.25c5.5 0 9 6.75 9 6.75a16.2 16.2 0 0 1-2.85 3.65" />
      <path d="M6.2 7.15C4.15 8.75 3 12 3 12s3.5 6.75 9 6.75c1.25 0 2.4-.34 3.42-.86" />
    </svg>
  )
}

export function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6.5h16" />
      <path d="M9 6.5V4.75h6v1.75" />
      <path d="m18.5 6.5-.9 13.25H6.4L5.5 6.5" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </svg>
  )
}

export function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5.5h16l-6.25 7.25v5.25L10.25 20v-7.25L4 5.5Z" />
    </svg>
  )
}

export function GroupIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="6" height="6" rx="1.5" />
      <rect x="14" y="4" width="6" height="6" rx="1.5" />
      <rect x="4" y="14" width="6" height="6" rx="1.5" />
      <rect x="14" y="14" width="6" height="6" rx="1.5" />
    </svg>
  )
}

export function SortIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v13" />
      <path d="m5 15 3 3 3-3" />
      <path d="M16 19V6" />
      <path d="m13 9 3-3 3 3" />
    </svg>
  )
}

export function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.25" />
      <path d="M12 3v2" />
      <path d="M12 19v2" />
      <path d="M3 12h2" />
      <path d="M19 12h2" />
    </svg>
  )
}
export function DragHandleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="5" r="1.35" />
      <circle cx="15" cy="5" r="1.35" />
      <circle cx="9" cy="12" r="1.35" />
      <circle cx="15" cy="12" r="1.35" />
      <circle cx="9" cy="19" r="1.35" />
      <circle cx="15" cy="19" r="1.35" />
    </svg>
  )
}

export function ProjectIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7.5h6l1.6 2H20" />
      <path d="M4 7.5v10.75c0 .95.55 1.5 1.5 1.5h13c.95 0 1.5-.55 1.5-1.5V9.5" />
    </svg>
  )
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M8 3.75v3.5" />
      <path d="M16 3.75v3.5" />
      <path d="M4 10h16" />
    </svg>
  )
}

export function ProgressLogIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6.5h12" />
      <path d="M6 12h9" />
      <path d="M6 17.5h6" />
      <path d="M17 16.5l1.5 1.5 3-3" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 6.5 9.5 17 4 11.5" />
    </svg>
  )
}

export function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6.5 9 5.5 5.5L17.5 9" />
    </svg>
  )
}
