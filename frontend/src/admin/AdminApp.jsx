import { useEffect, useState } from 'react';
import { onApiStatusChange } from '../api/client';
import { Icon } from '../components/Icon';
import { ROUTES, TopNav } from '../components/Sidebar';
import { BookingFormModal } from '../components/BookingFormModal';
import { DashboardPage } from '../pages/DashboardPage';
import { VehiclesPage } from '../pages/VehiclesPage';
import { BookingsPage } from '../pages/BookingsPage';
import { UsersPage } from '../pages/UsersPage';
import { DriversPage } from '../pages/DriversPage';
import { AdminsPage, EmployeesPage } from '../pages/StaffPages';

function parseHash() {
    const key = window.location.hash.replace(/^#\/?(admin\/?)?/, '') || 'dashboard';
    return ROUTES.some((r) => r.key === key) ? key : 'dashboard';
}

export function AdminApp() {
    const [route, setRoute] = useState(parseHash);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [apiOnline, setApiOnline] = useState(null);
    const [bookingModalVehicleId, setBookingModalVehicleId] = useState(null);
    const [createSignal, setCreateSignal] = useState(0);
    const [refreshTick, setRefreshTick] = useState(0);

    useEffect(() => {
        onApiStatusChange(setApiOnline);
        const onHash = () => {
            setRoute(parseHash());
            setMobileOpen(false);
            setCreateSignal(0);
        };
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    const navigate = (key) => {
        window.location.hash = `#/admin/${key}`;
        setRoute(key);
        setMobileOpen(false);
        setCreateSignal(0);
    };

    const current = ROUTES.find((r) => r.key === route) || ROUTES[0];

    useEffect(() => {
        document.title = `${current.title} — DRIVEON Staff Portal`;
    }, [current]);

    const renderContextAction = () => {
        const labels = {
            vehicles: '+ Автомобиль',
            users: '+ Клиент',
            drivers: '+ Шофёр',
            employees: '+ Сотрудник',
            admins: '+ Админ',
        };
        if (labels[route]) {
            return (
                <button
                    className="btn btn-outline-orange"
                    onClick={() => setCreateSignal((n) => n + 1)}
                >
                    <span>{labels[route]}</span>
                </button>
            );
        }
        return (
            <button
                className="btn btn-icon"
                title="Обновить данные"
                onClick={() => setRefreshTick((t) => t + 1)}
            >
                <Icon name="refresh" />
            </button>
        );
    };

    return (
        <div className="sixt-shell">
            <TopNav
                activeRoute={route}
                onNavigate={navigate}
                apiOnline={apiOnline}
                onNewBooking={() => setBookingModalVehicleId('')}
                actionButton={renderContextAction()}
                mobileOpen={mobileOpen}
                setMobileOpen={setMobileOpen}
            />

            <main className="sixt-container">
                {route !== 'dashboard' && (
                    <div className="sixt-page-head">
                        <div>
                            <div className="sixt-eyebrow">{current.subtitle}</div>
                            <h1>{current.title}</h1>
                        </div>
                        <div className="sixt-page-head-actions">
                            <button
                                className="btn"
                                onClick={() => setRefreshTick((t) => t + 1)}
                            >
                                <Icon name="refresh" /> Обновить
                            </button>
                            {renderContextAction()}
                        </div>
                    </div>
                )}

                <section>
                    {route === 'dashboard' && (
                        <DashboardPage
                            onNavigate={navigate}
                            onNewBooking={(presetId = '') => setBookingModalVehicleId(presetId)}
                            onRefresh={() => setRefreshTick((t) => t + 1)}
                            refreshTick={refreshTick}
                        />
                    )}
                    {route === 'vehicles' && (
                        <VehiclesPage
                            onRentVehicle={(id) => setBookingModalVehicleId(id)}
                            createRequest={createSignal}
                            refreshTick={refreshTick}
                        />
                    )}
                    {route === 'bookings' && <BookingsPage refreshTick={refreshTick} />}
                    {route === 'users' && (
                        <UsersPage createRequest={createSignal} refreshTick={refreshTick} />
                    )}
                    {route === 'drivers' && (
                        <DriversPage createRequest={createSignal} refreshTick={refreshTick} />
                    )}
                    {route === 'employees' && (
                        <EmployeesPage createRequest={createSignal} refreshTick={refreshTick} />
                    )}
                    {route === 'admins' && (
                        <AdminsPage createRequest={createSignal} refreshTick={refreshTick} />
                    )}
                </section>
            </main>

            <footer className="sixt-footer">
                <div className="sixt-footer-inner">
                    <div className="sixt-footer-brand">
                        <span className="sixt-logo-box sm">DRIVEON</span>
                        <span>FLEET & RESERVATIONS STAFF PORTAL</span>
                    </div>
                    <div className="mono-xs">
                        <a href="#/">← Back to DRIVEON site</a>
                    </div>
                </div>
            </footer>

            {bookingModalVehicleId !== null && (
                <BookingFormModal
                    presetVehicleId={bookingModalVehicleId}
                    onClose={() => setBookingModalVehicleId(null)}
                    onSaved={() => setRefreshTick((t) => t + 1)}
                />
            )}
        </div>
    );
}
