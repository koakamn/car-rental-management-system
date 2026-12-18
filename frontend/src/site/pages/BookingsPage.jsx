import { useState } from 'react';
import { API } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../components/Icon';
import { useSite } from '../context/SiteContext';
import { formatUsd } from '../data/catalog';

export function BookingsPage({ onBook }) {
    const toast = useToast();
    const { bookings, reloadAll } = useSite();
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [query, setQuery] = useState('');
    const [busyId, setBusyId] = useState(null);

    const filtered = bookings.items.filter((b) => {
        if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
            String(b.id).includes(q) ||
            (b.user?.name || '').toLowerCase().includes(q) ||
            (b.user?.email || '').toLowerCase().includes(q) ||
            (b.vehicle?.modelNumber || '').toLowerCase().includes(q) ||
            (b.vehicle?.registrationNumber || '').toLowerCase().includes(q)
        );
    });

    const handleAction = async (id, action) => {
        setBusyId(id);
        try {
            if (action === 'complete') {
                await API.bookings.complete(id);
                toast('success', 'Booking completed', `Reservation #${id} marked COMPLETED.`);
            } else {
                await API.bookings.cancel(id);
                toast('info', 'Booking cancelled', `Reservation #${id} cancelled & vehicle released.`);
            }
            await reloadAll();
        } catch (err) {
            toast('error', 'Action failed', err.message);
        } finally {
            setBusyId(null);
        }
    };

    const counts = {
        ALL: bookings.items.length,
        ACTIVE: bookings.items.filter((b) => b.status === 'ACTIVE').length,
        COMPLETED: bookings.items.filter((b) => b.status === 'COMPLETED').length,
        CANCELLED: bookings.items.filter((b) => b.status === 'CANCELLED').length,
    };

    return (
        <>
            <section className="do-subhero">
                <div className="do-container">
                    <div className="do-eyebrow">LIVE RESERVATIONS · GET /API/BOOKINGS</div>
                    <h1>
                        Your <span className="do-serif-italic">Bookings.</span>
                    </h1>
                    <p>
                        Inspect reservations, deposit breakdown, and complete or cancel active rentals in
                        real time.
                    </p>
                </div>
            </section>

            <section className="do-band-alabaster" style={{ paddingTop: 56 }}>
                <div className="do-container">
                    <div className="do-fleet-toolbar">
                        <div className="do-filter-pills" role="tablist" aria-label="Filter by status">
                            {['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map((st) => (
                                <button
                                    key={st}
                                    type="button"
                                    className={`do-filter-pill ${statusFilter === st ? 'active' : ''}`}
                                    onClick={() => setStatusFilter(st)}
                                >
                                    {st} ({counts[st]})
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                            <div className="do-search-wrap">
                                <Icon name="search" size={15} />
                                <input
                                    type="search"
                                    className="do-search-input"
                                    placeholder="Search #ID, customer, or plate..."
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                />
                            </div>
                            <button
                                type="button"
                                className="do-pill-btn do-pill-cobalt"
                                onClick={() => onBook()}
                            >
                                <span>New Booking</span>
                                <Icon name="arrowUpRight" size={14} />
                            </button>
                        </div>
                    </div>

                    {bookings.status === 'loading' ? (
                        <div className="do-skel" style={{ height: 240 }} />
                    ) : bookings.status === 'error' ? (
                        <div className="do-notice error">
                            <span>Could not load bookings: {bookings.error}</span>
                            <button
                                type="button"
                                className="do-pill-btn do-pill-dark"
                                onClick={reloadAll}
                            >
                                Retry
                            </button>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="do-empty">
                            <div className="do-eyebrow">NO BOOKINGS FOUND</div>
                            <p style={{ color: 'rgba(16,17,19,0.62)' }}>
                                {bookings.items.length === 0
                                    ? 'No reservations have been created yet.'
                                    : 'Try adjusting your status filter or search query.'}
                            </p>
                            <button
                                type="button"
                                className="do-pill-btn do-pill-dark"
                                onClick={() => onBook()}
                            >
                                Create Reservation
                            </button>
                        </div>
                    ) : (
                        <div className="do-booking-table">
                            {filtered.map((b) => (
                                <div key={b.id} className="do-booking-row">
                                    <div className="do-booking-id">#{b.id}</div>

                                    <div>
                                        <div className="do-booking-primary">
                                            {b.vehicle?.modelNumber || 'Vehicle'}
                                        </div>
                                        <div className="do-booking-sub">
                                            {b.vehicle?.registrationNumber || '—'} · {b.driverOption}
                                            {b.driver ? ` · Driver: ${b.driver.name}` : ''}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="do-booking-primary">
                                            {b.user?.name || 'Customer'}
                                        </div>
                                        <div className="do-booking-sub">
                                            {b.user?.email || '—'} · {b.user?.contactNumber || '—'}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="do-booking-primary">
                                            {formatUsd(b.amount)}{' '}
                                            <span style={{ fontWeight: 400, fontSize: 12, opacity: 0.65 }}>
                                                (dep {formatUsd(b.advanceDeposit)})
                                            </span>
                                        </div>
                                        <div className="do-booking-sub">
                                            {b.bookingDate} → {b.timing}
                                        </div>
                                    </div>

                                    <div>
                                        <span className={`do-status-badge ${b.status}`}>{b.status}</span>
                                    </div>

                                    <div className="do-booking-actions">
                                        {b.status === 'ACTIVE' && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="do-action-sm complete"
                                                    disabled={busyId === b.id}
                                                    onClick={() => handleAction(b.id, 'complete')}
                                                >
                                                    Complete
                                                </button>
                                                <button
                                                    type="button"
                                                    className="do-action-sm cancel"
                                                    disabled={busyId === b.id}
                                                    onClick={() => handleAction(b.id, 'cancel')}
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
