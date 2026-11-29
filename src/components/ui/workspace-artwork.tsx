export type WorkspaceArtworkVariant = "work" | "profile" | "security";

export function WorkspaceArtwork({
  variant = "work",
  className = "",
}: {
  variant?: WorkspaceArtworkVariant;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 640 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M30 264C110 264 118 174 198 174S306 235 380 164 474 72 600 56"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity=".45"
        strokeDasharray="5 9"
      />
      <path
        d="m578 42 25 13-18 23"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M142 68h58m-29-29v58M525 230h38m-19-19v38"
        stroke="currentColor"
        strokeOpacity=".25"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {[
        { x: 92, y: 244 },
        { x: 218, y: 178 },
        { x: 456, y: 97 },
      ].map(({ x, y }) => (
        <g key={x}>
          <circle
            cx={x}
            cy={y}
            r="17"
            fill="currentColor"
            fillOpacity=".1"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d={`m${x - 7} ${y} 5 5 9-10`}
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}

      <g transform="translate(266 64) rotate(-7 92 92)">
        <rect
          width="184"
          height="188"
          rx="20"
          fill="currentColor"
          fillOpacity=".06"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M1 40h182" stroke="currentColor" strokeOpacity=".4" />
        {[19, 31, 43].map((x) => (
          <circle
            key={x}
            cx={x}
            cy="21"
            r="3"
            fill="currentColor"
            fillOpacity=".6"
          />
        ))}
        {variant === "work" ? (
          <>
            {[64, 99, 134].map((y, index) => (
              <g key={y}>
                <rect
                  x="20"
                  y={y}
                  width="18"
                  height="18"
                  rx="5"
                  fill="currentColor"
                  fillOpacity=".1"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                {index < 2 ? (
                  <path
                    d={`m24 ${y + 9} 4 4 7-8`}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : null}
                <path
                  d={`M51 ${y + 5}h${88 - index * 13}M51 ${y + 14}h${62 - index * 9}`}
                  stroke="currentColor"
                  strokeOpacity=".6"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            ))}
            <rect
              x="20"
              y="165"
              width="144"
              height="5"
              rx="2.5"
              fill="currentColor"
              fillOpacity=".15"
            />
            <rect
              x="20"
              y="165"
              width="98"
              height="5"
              rx="2.5"
              fill="currentColor"
              fillOpacity=".65"
            />
          </>
        ) : variant === "profile" ? (
          <>
            <circle
              cx="92"
              cy="88"
              r="27"
              fill="currentColor"
              fillOpacity=".08"
              stroke="currentColor"
              strokeWidth="2"
            />
            <circle
              cx="92"
              cy="82"
              r="9"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M76 104c1-17 31-17 32 0M58 134h68M43 149h98M65 164h54"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="m92 57 39 15v30c0 25-18 39-39 49-21-10-39-24-39-49V72Z"
              fill="currentColor"
              fillOpacity=".06"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect
              x="77"
              y="94"
              width="30"
              height="26"
              rx="6"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <path
              d="M83 94v-7a9 9 0 0 1 18 0v7m-9 11v5M65 166h54"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}
      </g>

      <g transform="translate(476 203) rotate(8 54 37)">
        <rect
          width="108"
          height="74"
          rx="16"
          fill="currentColor"
          fillOpacity=".04"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {[34, 54, 74].map((x, index) => (
          <g key={x}>
            <circle
              cx={x}
              cy={27 - (index === 1 ? 5 : 0)}
              r="8"
              fill="currentColor"
              fillOpacity=".12"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d={`M${x - 11} 53c0-18 22-18 22 0`}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
