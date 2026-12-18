import { useEffect, useState } from 'react';
import { useSite } from '../context/SiteContext';
import { DriveOnMark, Icon } from './Icon';

const NAV_ITEMS = [
    { key: 'vehicles', label: 'Fleet', href: '#/vehicles' },
    { key: 'bookings', label: 'Bookings', href: '#/bookings' },
    { key: 'admin', label: 'Staff Portal', href: '#/admin' },
];

export function Navbar({ active, onBook }) {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setOpen(false);
    }, [active]);

    return (
        <header className="do-nav">
            <div className="do-container do-nav-inner">
                <a href="#/" className="do-brand" aria-label="DRIVEON Home">
                    <DriveOnMark size={24} />
                    <span>DRIVEON</span>
                </a>

                <nav className="do-nav-links" aria-label="Primary navigation">
                    {NAV_ITEMS.map((item) => (
                        <a
                            key={item.key}
                            href={item.href}
                            className={active === item.key ? 'active' : ''}
                            aria-current={active === item.key ? 'page' : undefined}
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                <div className="do-nav-actions">
                    <button
                        type="button"
                        className="do-pill-btn do-pill-light"
                        onClick={onBook}
                    >
                        <span>Book now</span>
                        <Icon name="arrowRight" size={14} />
                    </button>
                    <button
                        type="button"
                        className="do-burger"
                        onClick={() => setOpen((v) => !v)}
                        aria-expanded={open}
                        aria-label={open ? 'Close menu' : 'Open menu'}
                    >
                        <Icon name={open ? 'close' : 'menu'} size={18} />
                    </button>
                </div>
            </div>

            <nav className={`do-mobile-drawer ${open ? 'open' : ''}`} aria-label="Mobile navigation">
                <a href="#/">Home</a>
                {NAV_ITEMS.map((item) => (
                    <a key={item.key} href={item.href}>
                        {item.label}
                    </a>
                ))}
            </nav>
        </header>
    );
}

export function Footer() {
    const { apiOnline, fleet, bookings } = useSite();
    const availCount = fleet.vehicles.filter((v) => v.available).length;
    const activeBookings = bookings.items.filter((b) => b.status === 'ACTIVE').length;

    return (
        <footer className="do-footer">
            <div className="do-container">
                <div className="do-footer-top">
                    <a href="#/" className="do-brand">
                        <DriveOnMark size={24} />
                        <span>DRIVEON</span>
                    </a>

                    <p className="do-footer-note">
                        Live vehicle reservations connected to the Spring Boot fleet & booking API.
                        {fleet.status === 'ready' && ` ${availCount} of ${fleet.vehicles.length} vehicles ready · ${activeBookings} active rentals.`}
                    </p>

                    <div className="do-footer-status">
                        <span
                            className={`do-dot ${
                                apiOnline === null ? '' : apiOnline ? 'on' : 'off'
                            }`}
                        />
                        <span>
                            {apiOnline === null
                                ? 'CHECKING API'
                                : apiOnline
                                ? 'SPRING BOOT LIVE'
                                : 'API OFFLINE'}
                        </span>
                    </div>
                </div>

                <div className="do-footer-wordmark" aria-hidden="true">
                    DRIVEON
                </div>

                <div className="do-footer-bottom">
                    <span>© {new Date().getFullYear()} DRIVEON CAR RENTAL</span>
                    <div className="do-footer-links">
                        <a href="#/vehicles">Fleet</a>
                        <a href="#/bookings">Bookings</a>
                        <a href="#/admin">Staff Portal</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
