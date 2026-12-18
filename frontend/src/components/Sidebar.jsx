import { Icon } from './Icon';

export const ROUTES = [
    { key: 'dashboard', title: 'Шоурум', subtitle: 'DRIVEON FLEET & RESERVATIONS.', icon: 'dashboard' },
    { key: 'vehicles', title: 'Автопарк', subtitle: 'CHOOSE YOUR RIDE · LIVE FLEET', icon: 'car', group: 'Прокат' },
    { key: 'bookings', title: 'Бронирования', subtitle: 'RESERVATIONS & ACTIVE RENTALS', icon: 'calendar' },
    { key: 'users', title: 'Клиенты', subtitle: 'REGISTERED CUSTOMERS', icon: 'users' },
    { key: 'drivers', title: 'Шофёры', subtitle: 'CHAUFFEUR ROSTER', icon: 'steering', group: 'Управление' },
    { key: 'employees', title: 'Сотрудники', subtitle: 'BRANCH AGENTS & DISPATCH', icon: 'briefcase' },
    { key: 'admins', title: 'Админы', subtitle: 'FLEET DIRECTORS', icon: 'shield' },
];

export function TopNav({
    activeRoute,
    onNavigate,
    apiOnline,
    onNewBooking,
    actionButton,
    mobileOpen,
    setMobileOpen,
}) {
    return (
        <header className="sixt-header">
            <div className="sixt-header-inner">
                {/* DRIVEON Brand Mark */}
                <a
                    href="#/admin/dashboard"
                    className="sixt-logo"
                    onClick={(e) => {
                        e.preventDefault();
                        onNavigate('dashboard');
                    }}
                >
                    <span className="sixt-logo-box">
                        DRIVEON
                    </span>
                    <span className="sixt-logo-sub">
                        <strong>STAFF PORTAL</strong>
                        <span>FLEET & BOOKINGS</span>
                    </span>
                </a>

                {/* Center Pill Navigation */}
                <nav className={`sixt-nav ${mobileOpen ? 'open' : ''}`}>
                    {ROUTES.map((r) => (
                        <a
                            key={r.key}
                            href={`#/admin/${r.key}`}
                            className={`sixt-nav-link ${activeRoute === r.key ? 'active' : ''}`}
                            onClick={(e) => {
                                e.preventDefault();
                                onNavigate(r.key);
                            }}
                        >
                            <Icon name={r.icon} />
                            <span>{r.title}</span>
                        </a>
                    ))}
                </nav>

                {/* Right Actions + Status */}
                <div className="sixt-header-right">
                    <div
                        className="sixt-api-pill"
                        title={
                            apiOnline === null
                                ? 'Проверка соединения...'
                                : apiOnline
                                ? 'Spring Boot API подключено'
                                : 'Spring Boot API недоступно'
                        }
                    >
                        <span
                            className={`status-dot ${
                                apiOnline === null ? '' : apiOnline ? 'online' : 'offline'
                            }`}
                        />
                        <span className="mono-xs">
                            {apiOnline === null ? 'SYNC' : apiOnline ? 'LIVE' : 'OFFLINE'}
                        </span>
                    </div>

                    {actionButton}

                    <button className="btn btn-primary sixt-book-cta" onClick={onNewBooking}>
                        <Icon name="key" />
                        <span>BOOK NOW</span>
                    </button>

                    <button
                        className="btn btn-icon menu-btn"
                        onClick={() => setMobileOpen((o) => !o)}
                        aria-label="Меню"
                    >
                        <Icon name="menu" />
                    </button>
                </div>
            </div>
        </header>
    );
}
