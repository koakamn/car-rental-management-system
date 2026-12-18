import { colorsFor, hashCode } from '../utils/format';

export function CarIllustration({ seed, variant = 'card' }) {
    const [a, b] = colorsFor(seed);
    const id = 'paint-' + hashCode(seed) + '-' + variant;
    const glassId = 'glass-' + hashCode(seed) + '-' + variant;
    const glowId = 'glow-' + hashCode(seed) + '-' + variant;

    return (
        <svg
            className="car-svg"
            viewBox="0 0 320 120"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor={a} />
                    <stop offset="55%" stopColor={a} />
                    <stop offset="100%" stopColor={b} />
                </linearGradient>
                <linearGradient id={glassId} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="100%" stopColor="#090b10" />
                </linearGradient>
                <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={a} stopOpacity="0.45" />
                    <stop offset="100%" stopColor={a} stopOpacity="0" />
                </radialGradient>
            </defs>

            {/* Ambient Underglow */}
            <ellipse cx="160" cy="102" rx="128" ry="12" fill={`url(#${glowId})`} />
            <ellipse cx="160" cy="100" rx="135" ry="6" fill="rgba(0,0,0,0.65)" />

            {/* Rear Spoiler Wing */}
            <path d="M26 52 L14 44 L22 43 L36 52 Z" fill={b} />

            {/* Main GT Coupe Body */}
            <path
                d="M20 78
                   C18 66, 26 55, 42 52
                   L82 47
                   L122 25
                   C134 19, 148 17, 168 17
                   L212 18
                   C226 19, 240 25, 252 36
                   L272 50
                   L296 56
                   C305 59, 310 67, 310 78
                   L308 86
                   C308 90, 304 92, 298 92
                   L24 92
                   C19 92, 18 88, 20 78 Z"
                fill={`url(#${id})`}
            />

            {/* Metallic Side Highlight Line */}
            <path
                d="M32 64 Q165 56 298 68"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="1.5"
                fill="none"
            />

            {/* Side Carbon Skirt & Air Intake */}
            <path d="M98 86 L222 86 L216 92 L104 92 Z" fill="#0b0d13" />
            <path d="M188 62 L210 56 L205 78 L184 78 Z" fill="rgba(9,11,16,0.45)" />

            {/* Cabin Windows */}
            <path
                d="M96 47 L128 28 C137 23, 147 22, 162 22 L175 22 L175 47 Z"
                fill={`url(#${glassId})`}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1"
            />
            <path
                d="M181 22 L210 23 C222 24, 232 29, 244 40 L256 47 L181 47 Z"
                fill={`url(#${glassId})`}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1"
            />

            {/* LED Headlight & DRL */}
            <path
                d="M282 58 L305 63 L303 69 L278 65 Z"
                fill="#fff7ed"
            />
            <path
                d="M278 65 L304 69"
                stroke="#ff5e1a"
                strokeWidth="2.5"
                strokeLinecap="round"
            />

            {/* LED Taillight Strip */}
            <rect x="19" y="58" width="14" height="6" rx="2" fill="#ef4444" />
            <rect x="21" y="60" width="10" height="2" rx="1" fill="#fecaca" />

            {/* Front & Rear Wheels with Alloy Rims & Brake Calipers */}
            {[74, 246].map((cx) => (
                <g key={cx}>
                    <circle cx={cx} cy="88" r="22" fill="#07090e" />
                    <circle cx={cx} cy="88" r="19" fill="#111520" stroke="#262c3d" strokeWidth="2" />
                    <circle cx={cx} cy="88" r="13" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 3" />
                    {/* Red / Orange Brake Caliper */}
                    <path
                        d={`M ${cx - 11} 82 A 12 12 0 0 1 ${cx - 5} 76`}
                        stroke="#ff5e1a"
                        strokeWidth="4"
                        strokeLinecap="round"
                        fill="none"
                    />
                    {/* Spokes */}
                    <circle cx={cx} cy="88" r="5" fill="#cbd5e1" />
                    <circle cx={cx} cy="88" r="2.2" fill="#0b0d14" />
                </g>
            ))}
        </svg>
    );
}
