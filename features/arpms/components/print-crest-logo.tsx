export function WhitePaperCrest({
  shortCode = "21C",
  companyName = "21 Century Co., Ltd",
}: {
  shortCode?: string
  companyName?: string
}) {
  const monogram =
    shortCode.trim().replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4) ||
    "21C"

  return (
    <svg
      viewBox="0 0 64 64"
      width={52}
      height={52}
      role="img"
      aria-label={`${companyName} crest`}
      className="size-13 shrink-0 border border-neutral-400 bg-white text-amber-800"
    >
      <rect x="2.5" y="2.5" width="59" height="59" fill="#ffffff" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
      {/* Crown */}
      <path
        d="M21 15 L23.5 9 L28.5 13 L32 7.5 L35.5 13 L40.5 9 L43 15 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="21" y1="17.5" x2="43" y2="17.5" stroke="currentColor" strokeWidth="1.4" />
      {/* Crest Shield */}
      <path
        d="M17 20.5 H47 V34 C47 44.5 39.5 51.5 32 55 C24.5 51.5 17 44.5 17 34 Z"
        fill="#ffffff"
        stroke="#111827"
        strokeWidth="1.8"
      />
      <path
        d="M20 23.5 H44 V34 C44 42.5 38 48.3 32 51.4 C26 48.3 20 42.5 20 34 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.8"
      />
      {/* Left & Right Laurel Accents */}
      <path
        d="M12.5 25 C9.5 31 10 39 14.5 44.5 M51.5 25 C54.5 31 54 39 49.5 44.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        fill="#111827"
        fontSize={monogram.length >= 4 ? "11.5" : "13.5"}
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        letterSpacing="0.5"
      >
        {monogram}
      </text>
    </svg>
  )
}
