import { useEffect, useState } from 'react';
import './site.css';
import { BookingModal } from './components/BookingModal';
import { Footer, Navbar } from './components/Layout';
import { SiteProvider } from './context/SiteContext';
import { BookingsPage } from './pages/BookingsPage';
import { FleetPage } from './pages/FleetPage';
import { HomePage } from './pages/HomePage';
import { VehicleDetailPage } from './pages/VehicleDetailPage';
import { useHashRoute } from './router';

function SiteShell() {
    const { parts } = useHashRoute();
    const [bookingModal, setBookingModal] = useState(null); // null | { vehicle, bookingDate, timing, driverOption }

    useEffect(() => {
        document.body.classList.add('do-body');
        document.title = 'DRIVEON — Car Rental';
        return () => document.body.classList.remove('do-body');
    }, []);

    const section = parts[0] || 'home';
    const sub = parts[1] || null;

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [section, sub]);

    const activeNav = ['vehicles', 'bookings'].includes(section) ? section : 'home';

    const openBooking = (initial = {}) => {
        setBookingModal(initial || {});
    };

    const renderPage = () => {
        if (section === 'vehicles' && sub) {
            return <VehicleDetailPage id={sub} onBook={openBooking} />;
        }
        if (section === 'vehicles') {
            return <FleetPage onBook={openBooking} />;
        }
        if (section === 'bookings') {
            return <BookingsPage onBook={openBooking} />;
        }
        return <HomePage onBook={openBooking} />;
    };

    return (
        <div className="do">
            <Navbar active={activeNav} onBook={() => openBooking()} />
            <main className="do-main">{renderPage()}</main>
            <Footer />

            {bookingModal && (
                <BookingModal
                    initialBooking={bookingModal}
                    onClose={() => setBookingModal(null)}
                />
            )}
        </div>
    );
}

export function SiteApp() {
    return (
        <SiteProvider>
            <SiteShell />
        </SiteProvider>
    );
}
