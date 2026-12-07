const DEFAULT_ICON_SIZE = 20;
const STROKE_WIDTH = 2;

function LineIcon({ size, children, fill }) {
    return (
        <svg
            width={size || DEFAULT_ICON_SIZE}
            height={size || DEFAULT_ICON_SIZE}
            viewBox="0 0 24 24"
            fill={fill || 'none'}
            stroke="currentColor"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
        >
            {children}
        </svg>
    );
}

export function WindIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3" />
        </LineIcon>
    );
}

export function MapIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
        </LineIcon>
    );
}

export function CloudIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z" />
        </LineIcon>
    );
}

export function GuideIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M4 5h16v11H8l-4 4zM8 9h8M8 12h5" />
        </LineIcon>
    );
}

export function PinIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" />
        </LineIcon>
    );
}

export function AlertIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M12 3 2 20h20zM12 10v4M12 17h.01" />
        </LineIcon>
    );
}

export function UsersIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7M18 14a6 6 0 0 1 4 7" />
        </LineIcon>
    );
}

export function BookmarkIcon({ size, filled }) {
    return (
        <LineIcon size={size} fill={filled ? 'currentColor' : 'none'}>
            <path d="M6 3h12v18l-6-4-6 4z" />
        </LineIcon>
    );
}

export function SearchIcon({ size }) {
    return (
        <LineIcon size={size}>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
        </LineIcon>
    );
}

export function InfoIcon({ size }) {
    return (
        <LineIcon size={size}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 8h.01" />
        </LineIcon>
    );
}

export function InfoLetterIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M12 11v7M12 6.5h.01" />
        </LineIcon>
    );
}

export function PlusIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M12 5v14M5 12h14" />
        </LineIcon>
    );
}

export function MinusIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M5 12h14" />
        </LineIcon>
    );
}

export function SunIcon({ size }) {
    return (
        <LineIcon size={size}>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
        </LineIcon>
    );
}

export function RainIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M7 15a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 6a4.5 4.5 0 0 1-.5 9zM8 18l-1 3M12 18l-1 3M16 18l-1 3" />
        </LineIcon>
    );
}

export function MoonIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </LineIcon>
    );
}

export function EyeIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
        </LineIcon>
    );
}

export function EyeOffIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </LineIcon>
    );
}

export function CheckIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M5 12l5 5 9-10" />
        </LineIcon>
    );
}

export function TrashIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
        </LineIcon>
    );
}

export function ChevronLeftIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M15 18l-6-6 6-6" />
        </LineIcon>
    );
}

export function ChevronRightIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M9 18l6-6-6-6" />
        </LineIcon>
    );
}

export function RefreshIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M20 11a8 8 0 0 0-14.9-4M4 3v4h4M4 13a8 8 0 0 0 14.9 4M20 21v-4h-4" />
        </LineIcon>
    );
}

export function MenuIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M4 6h16M4 12h16M4 18h16" />
        </LineIcon>
    );
}

export function LogoutIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
        </LineIcon>
    );
}

export function FilterIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M4 5h16l-6 7v6l-4 2v-8z" />
        </LineIcon>
    );
}

export function HistoryIcon({ size }) {
    return (
        <LineIcon size={size}>
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2" />
        </LineIcon>
    );
}

export function WeatherIcon({ weather, size }) {
    if (weather === 'sunny') {
        return <SunIcon size={size} />;
    }

    if (weather === 'rain') {
        return <RainIcon size={size} />;
    }

    if (weather === 'clear_night') {
        return <MoonIcon size={size} />;
    }

    return <CloudIcon size={size} />;
}
