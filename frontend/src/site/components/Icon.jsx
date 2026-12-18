export function DriveOnMark({ size = 24 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
            <circle cx="14" cy="14" r="14" fill="#315CFF" />
            <path
                d="M9.5 14h9m-3.8-3.8L18.5 14l-3.8 3.8"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

const ICONS = {
    arrowRight: (
        <path d="M5 12h14m-6-6 6 6-6 6" />
    ),
    arrowUpRight: (
        <path d="M7 17 17 7M9 7h8v8" />
    ),
    arrowDown: (
        <path d="M12 5v14m-6-6 6 6 6-6" />
    ),
    calendar: (
        <>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4m8-4v4" />
        </>
    ),
    car: (
        <>
            <path d="M4 14l2-5.5A2 2 0 0 1 7.9 7h8.2a2 2 0 0 1 1.9 1.5L20 14" />
            <path d="M3 14h18v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4z" />
            <circle cx="7" cy="14.5" r=".7" fill="currentColor" stroke="none" />
            <circle cx="17" cy="14.5" r=".7" fill="currentColor" stroke="none" />
        </>
    ),
    steering: (
        <>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="2" />
            <path d="M12 14v7m-2-9-6.5-2M14 12l6.5-2" />
        </>
    ),
    search: (
        <>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
        </>
    ),
    check: <path d="m5 12 4.5 4.5L19 7" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    alert: (
        <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5m0 3.2v.2" />
        </>
    ),
    refresh: (
        <>
            <path d="M20 12a8 8 0 1 1-2.3-5.6" />
            <path d="M20 4v5h-5" />
        </>
    ),
};

export function Icon({ name, size = 16 }) {
    const body = ICONS[name];
    if (!body) return null;
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {body}
        </svg>
    );
}
