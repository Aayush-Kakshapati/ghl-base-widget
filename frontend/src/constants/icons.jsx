/* Reusable SVG icon components */

export const MenuIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
)

export const OverviewIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
)

export const CallsIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
)

export const ContactIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
)

export const FAQIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8.5 9a3.5 3.5 0 117 0c0 1.657-1.343 3-3 3h-.5a1 1 0 00-1 1v1" />
    <circle cx="12" cy="12" r="9" strokeWidth="2" />
  </svg>
)
export const SettingsIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 90 90" fill="none" stroke="currentColor">
    <path d="M33.75 89.999c-.416 0-.838-.079-1.245-.248l-10.313-4.272a3.21 3.21 0 01-1.769-1.769c-.334-.806-.334-1.694 0-2.501 1.404-3.39.665-7.107-1.93-9.702-2.595-2.595-6.313-3.336-9.703-1.931-1.665.689-3.58-.103-4.27-1.768L.25 57.495c-.689-1.664.104-3.579 1.768-4.27C5.408 51.821 7.514 48.67 7.514 45c0-3.67-2.106-6.822-5.497-8.226a3.21 3.21 0 01-1.769-1.769c-.334-.807-.333-1.695 0-2.501l4.271-10.313c.69-1.665 2.606-2.458 4.27-1.769 3.39 1.403 7.108.665 9.703-1.93s3.334-6.313 1.93-9.703c-.689-1.665.104-3.58 1.769-4.27L32.505.25c1.668-.69 3.58.104 4.27 1.768C38.179 5.408 41.331 7.514 45 7.514c3.669 0 6.821-2.106 8.225-5.497.689-1.665 2.606-2.459 4.27-1.768l10.313 4.271c1.664.69 2.457 2.605 1.768 4.27-1.404 3.39-.664 7.108 1.931 9.703 2.594 2.594 6.313 3.333 9.702 1.93.807-.334 1.694-.334 2.501 0 .808.334 1.436.962 1.769 1.769l4.272 10.313c.688 1.665-.104 3.58-1.769 4.27-3.391 1.404-5.496 4.556-5.496 8.226 0 3.67 2.105 6.821 5.496 8.226 1.664.689 2.457 2.604 1.769 4.269l-4.272 10.314c-.691 1.665-2.604 2.457-4.27 1.768-3.391-1.405-7.109-.664-9.702 1.931-2.595 2.595-3.335 6.313-1.931 9.702.689 1.664-.104 3.579-1.768 4.27l-10.313 4.272c-1.668.692-3.581-.105-4.27-1.769-1.404-3.391-4.556-5.496-8.225-5.496-3.67 0-6.822 2.105-8.226 5.496-.27.692-1.49 1.452-2.774 1.452zM12.267 66.871c2.807 0 5.528 1.108 7.641 3.222 3.177 3.178 4.083 7.73 2.363 11.882-.129.313-.129.657 0 .971.13.313.373.556.686.686l10.313 4.272c.644.268 1.388-.042 1.656-.687 1.72-4.151 5.58-6.73 10.073-6.73 4.494 0 8.353 2.579 10.073 6.73.267.645 1.01.954 1.657.687l10.313-4.272c.646-.268.953-1.011.686-1.656-1.72-4.152-.813-8.705 2.363-11.883 3.179-3.176 7.729-4.083 11.883-2.363.647.268 1.389-.041 1.656-.686l4.272-10.313c.267-.646-.041-1.389-.687-1.656-4.151-1.72-6.73-5.579-6.73-10.073s2.579-8.354 6.73-10.073c.646-.268.953-1.011.687-1.657l-4.272-10.313c-.13-.313-.373-.557-.686-.687-.315-.129-.659-.128-.971 0-4.153 1.72-8.705.814-11.882-2.363-3.178-3.178-4.084-7.731-2.364-11.883.268-.646-.04-1.389-.686-1.656L56.729 2.097c-.648-.269-1.39.04-1.656.686C53.354 6.935 49.494 9.514 45 9.514c-4.494 0-8.354-2.579-10.074-6.731-.268-.646-1.011-.952-1.656-.686L22.958 6.369c-.646.268-.954 1.011-.687 1.656 1.72 4.152.814 8.705-2.363 11.883-3.178 3.177-7.729 4.083-11.883 2.363-.646-.268-1.389.041-1.656.687L2.097 33.271c-.13.313-.13.657 0 .97.129.313.373.556.686.686 4.152 1.72 6.731 5.58 6.731 10.074 0 4.494-2.58 8.353-6.731 10.073-.646.268-.954 1.011-.686 1.656l4.271 10.313c.268.645 1.01.953 1.656.686 1.472-.598 2.909-.879 4.323-.879zM45 64.629c-10.823 0-19.629-8.806-19.629-19.629S34.177 25.371 45 25.371 64.629 34.177 64.629 45 55.823 64.629 45 64.629zm0-37.258c-9.721 0-17.629 7.908-17.629 17.629S35.279 62.629 45 62.629 62.629 54.721 62.629 45 54.721 27.371 45 27.371z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const PhoneIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
)

export const PlayIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 20 20">
    <path d="M6 4l10 6-10 6V4z" />
  </svg>
)

export const SearchIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
)

export const ExportIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v16h16M8 12h8M8 8h8M8 16h8"/></svg>
)

export const TrendUpIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h3l3 10 4-18 3 8h5"/></svg>
)

export const ClockIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
)

export const BellIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
)

export const UserCircleIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A9 9 0 1118.88 17.804M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)

export const BadgeIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

export const ChevronRightIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
)

export const CalendarIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
)

export const DurationIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
  </svg>
)

export const CheckIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
)

export const XIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
)

export const UserAvatarIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} viewBox="0 0 256 256">
    <g transform="translate(1.4065934065934016 1.4065934065934016) scale(2.81 2.81)">
      <circle cx="45" cy="45" r="45" fill="rgb(178,178,178)" />
      <circle cx="44.998000000000005" cy="39.608000000000004" r="20.268" fill="rgb(109,109,109)" />
      <path d="M 10.499 73.892 C 18.754 64.045 31.146 57.785 45 57.785 c 13.854 0 26.246 6.261 34.501 16.108 l 0 0 C 71.246 83.739 58.854 90 45 90 C 31.146 90 18.754 83.739 10.499 73.892 L 10.499 73.892 z" fill="rgb(109,109,109)" strokeLinecap="round" />
    </g>
  </svg>
)

export const TemplateIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z" />
  </svg>
)
