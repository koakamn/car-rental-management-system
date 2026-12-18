import { useState } from 'react';
import { API } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../components/Icon';
import { QuickBookingForm } from '../components/QuickBookingForm';
import { VehicleCard } from '../components/VehicleCard';
import { useSite } from '../context/SiteContext';
import { IMAGES, formatUsd } from '../data/catalog';

function getValueProps(driverDailyRate) {
    return [
        {
            num: '01',
            title: 'Live fleet availability',
            desc: 'Every vehicle status is verified directly against PostgreSQL before reservation.',
        },
        {
            num: '02',
            title: 'Transparent 20% deposit',
            desc: 'Total rental amount and 20% advance deposit are computed deterministically on the backend.',
        },
        {
            num: '03',
            title: 'Self-drive or chauffeur',
            desc: `Book independently or attach an available licensed driver at a flat ${formatUsd(driverDailyRate)}/day rate.`,
        },
        {
            num: '04',
            title: 'Instant status release',
            desc: 'Completing or cancelling an active booking immediately frees both the vehicle and driver.',
        },
    ];
}

const PROCESS_STEPS = [
    {
        num: '01',
        title: 'Choose your vehicle',
        desc: 'Pick any available car from our live fleet with verified registration plate and status.',
    },
    {
        num: '02',
        title: 'Set dates & driver mode',
        desc: 'Select pick-up and return dates, customer profile, and Self-Drive or With Chauffeur.',
    },
    {
        num: '03',
        title: 'Manage in one click',
        desc: 'Complete or cancel active bookings directly below without calling a desk.',
    },
];

export function HomePage({ onBook }) {
    const toast = useToast();
    const { fleet, bookings, driverDailyRate, reloadAll, reloadFleet } = useSite();
    const [query, setQuery] = useState('');
    const [busyId, setBusyId] = useState(null);
    const valueProps = getValueProps(driverDailyRate);

    const sortedVehicles = [...fleet.vehicles].sort(
        (a, b) => Number(b.available) - Number(a.available) || Number(a.id) - Number(b.id)
    );
    const featuredVehicles = sortedVehicles.slice(0, 4);
    const availCount = fleet.vehicles.filter((v) => v.available).length;

    const filteredBookings = bookings.items
        .filter((b) => {
            const q = query.trim().toLowerCase();
            if (!q) return true;
            return (
                String(b.id).includes(q) ||
                (b.user?.name || '').toLowerCase().includes(q) ||
                (b.user?.email || '').toLowerCase().includes(q) ||
                (b.vehicle?.modelNumber || '').toLowerCase().includes(q) ||
                (b.vehicle?.registrationNumber || '').toLowerCase().includes(q)
            );
        })
        .slice(0, 5);

    const handleBookingAction = async (id, action) => {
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

    const scrollToBooking = () => {
        document.getElementById('do-quick-booking')?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <>
            {/* =====================================================
                1. HERO — Full-bleed Obsidian #101113
               ===================================================== */}
            <section className="do-hero" aria-label="Hero">
                <img
                    className="do-hero-media"
                    src={IMAGES.hero}
                    alt="Black Porsche sports coupe on dark mountain road"
                />
                <div className="do-hero-scrim" aria-hidden="true" />

                <div className="do-hero-inner">
                    <div className="do-hero-copy">
                        <div className="do-eyebrow">LIVE SPRING BOOT FLEET · RESERVATIONS</div>
                        <h1 className="do-hero-title">
                            Drive
                            <span className="italic-line">anything.</span>
                        </h1>
                    </div>

                    <div className="do-hero-bottom">
                        <p className="do-hero-meta">
                            <strong>
                                {fleet.status === 'ready'
                                    ? `${availCount} of ${fleet.vehicles.length} vehicles available now.`
                                    : 'Connecting to live fleet API.'}
                            </strong>{' '}
                            Instant reservations with 20% deposit calculation and optional licensed chauffeur.
                        </p>

                        <div className="do-scroll-cue">
                            <span className="do-scroll-label">Reserve below</span>
                            <button
                                type="button"
                                className="do-circle-btn lg ghost-light"
                                onClick={scrollToBooking}
                                aria-label="Scroll to booking form"
                            >
                                <Icon name="arrowDown" size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* =====================================================
                2. QUICK BOOKING BENTO GRID — Alabaster #F1EFE9
               ===================================================== */}
            <section
                id="do-quick-booking"
                className="do-band-alabaster"
                aria-labelledby="do-booking-heading"
            >
                <div className="do-container">
                    <div className="do-booking-head">
                        <div className="do-eyebrow">01 · QUICK RESERVATION</div>
                        <h2 id="do-booking-heading">Where are you going?</h2>
                        <p>
                            Select an available vehicle from the live database, pick your dates, and
                            choose self-drive or chauffeur service.
                        </p>
                    </div>

                    <QuickBookingForm onReserve={(payload) => onBook(payload)} />
                </div>
            </section>

            {/* =====================================================
                3. STAGGERED FLEET SHOWCASE — Warm Stone #D9D7D0
               ===================================================== */}
            <section className="do-band-stone" aria-labelledby="do-fleet-heading">
                <div className="do-container">
                    <div className="do-fleet-header">
                        <div className="do-fleet-header-left">
                            <div className="do-eyebrow">
                                02 · LIVE FLEET ({fleet.vehicles.length} VEHICLES)
                            </div>
                        </div>
                        <div className="do-fleet-header-right">
                            <h2 id="do-fleet-heading">
                                Four characters.
                                <span className="italic-sub">Pick yours.</span>
                            </h2>
                        </div>
                    </div>

                    {fleet.status === 'loading' ? (
                        <div className="do-stagger-grid">
                            {[0, 1, 2, 3].map((i) => (
                                <div
                                    key={i}
                                    className={`do-skel do-stagger-slot-${i}`}
                                    style={{ height: 320 }}
                                />
                            ))}
                        </div>
                    ) : fleet.status === 'error' ? (
                        <div className="do-notice error">
                            <div>
                                <strong>Could not load vehicles:</strong> {fleet.error}
                            </div>
                            <button
                                type="button"
                                className="do-pill-btn do-pill-dark"
                                onClick={reloadFleet}
                            >
                                <Icon name="refresh" size={14} />
                                <span>Retry</span>
                            </button>
                        </div>
                    ) : featuredVehicles.length === 0 ? (
                        <div className="do-empty">
                            <div className="do-eyebrow">DATABASE FLEET EMPTY</div>
                            <h3>No vehicles registered in PostgreSQL yet.</h3>
                            <p style={{ color: 'rgba(16,17,19,0.62)', maxWidth: 420 }}>
                                Add vehicles in the Staff Portal and they will appear here
                                automatically with live availability.
                            </p>
                            <a href="#/admin/vehicles" className="do-pill-btn do-pill-dark">
                                <span>Add Vehicles in Staff Portal</span>
                                <Icon name="arrowRight" size={14} />
                            </a>
                        </div>
                    ) : (
                        <div className="do-stagger-grid">
                            {featuredVehicles.map((v, i) => (
                                <VehicleCard
                                    key={v.id}
                                    vehicle={v}
                                    index={i}
                                    slotClass={`do-stagger-slot-${i % 4}`}
                                    onBook={(car) => onBook({ vehicle: car })}
                                />
                            ))}
                        </div>
                    )}

                    <div className="do-fleet-footer-link">
                        <span className="do-eyebrow">
                            SHOWING {featuredVehicles.length} OF {fleet.vehicles.length} DATABASE VEHICLES
                        </span>
                        <a href="#/vehicles" className="do-pill-btn do-pill-dark">
                            <span>View full fleet</span>
                            <Icon name="arrowRight" size={14} />
                        </a>
                    </div>
                </div>
            </section>

            {/* =====================================================
                4. VALUE PROPS — Electric Cobalt Blue #315CFF
               ===================================================== */}
            <section className="do-band-cobalt" aria-labelledby="do-cobalt-heading">
                <div className="do-container">
                    <div className="do-cobalt-head">
                        <div className="do-eyebrow">03 · WHY DRIVEON</div>
                        <h2 id="do-cobalt-heading">
                            Renting a great car shouldn’t feel{' '}
                            <span className="do-serif-italic">ordinary.</span>
                        </h2>
                    </div>

                    <div className="do-feature-list">
                        {valueProps.map((item) => (
                            <div key={item.num} className="do-feature-row">
                                <span className="do-feature-num">{item.num}</span>
                                <div className="do-feature-title">{item.title}</div>
                                <div className="do-feature-desc">{item.desc}</div>
                                <span className="do-feature-arrow">
                                    <Icon name="arrowUpRight" size={18} />
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* =====================================================
                5. CINEMATIC INTERLUDE + HOW IT WORKS — Obsidian #101113
               ===================================================== */}
            <section className="do-interlude" aria-label="Editorial road interlude">
                <img src={IMAGES.interlude} alt="Silver sports coupe on a misty mountain pass" loading="lazy" />
                <div className="do-interlude-caption">
                    <div className="do-container">BUILT ON REAL AVAILABILITY · ZERO STUBS</div>
                </div>
            </section>

            <section className="do-band-obsidian" aria-labelledby="do-how-heading">
                <div className="do-container">
                    <div className="do-how-head">
                        <div className="do-eyebrow">04 · HOW IT WORKS</div>
                        <h2 id="do-how-heading">
                            Less process.
                            <br />
                            More <span className="do-serif-italic italic-road">road.</span>
                        </h2>
                    </div>

                    <div className="do-how-list">
                        {PROCESS_STEPS.map((step) => (
                            <div key={step.num} className="do-how-row">
                                <span className="do-eyebrow">{step.num}</span>
                                <div className="do-how-title">{step.title}</div>
                                <div className="do-how-desc">{step.desc}</div>
                            </div>
                        ))}
                    </div>

                    <a href="#/bookings" className="do-how-cta">
                        <span>Open live bookings manager</span>
                        <Icon name="arrowRight" size={14} />
                    </a>
                </div>
            </section>

            {/* =====================================================
                6. LIVE RESERVATIONS MANAGER — Alabaster #F1EFE9
               ===================================================== */}
            <section className="do-band-alabaster" aria-labelledby="do-bookings-heading">
                <div className="do-container">
                    <div className="do-bookings-head">
                        <div>
                            <div className="do-eyebrow">05 · LIVE RESERVATIONS ({bookings.items.length})</div>
                            <h2 id="do-bookings-heading">
                                Manage your{' '}
                                <span className="do-serif-italic italic-blue">booking</span>
                                <br />
                                in one click.
                            </h2>
                        </div>

                        <a href="#/bookings" className="do-pill-btn do-pill-outline">
                            <span>All Bookings ({bookings.items.length})</span>
                            <Icon name="arrowRight" size={14} />
                        </a>
                    </div>

                    <div className="do-bookings-controls">
                        <div className="do-search-wrap">
                            <Icon name="search" size={15} />
                            <input
                                type="search"
                                className="do-search-input"
                                placeholder="Filter by #ID, customer, or plate..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                aria-label="Filter bookings"
                            />
                        </div>
                    </div>

                    {bookings.status === 'loading' ? (
                        <div className="do-skel" style={{ height: 180 }} />
                    ) : bookings.status === 'error' ? (
                        <div className="do-notice error">
                            <span>Could not load bookings: {bookings.error}</span>
                        </div>
                    ) : filteredBookings.length === 0 ? (
                        <div className="do-empty">
                            <div className="do-eyebrow">NO MATCHING BOOKINGS</div>
                            <p style={{ color: 'rgba(16,17,19,0.62)' }}>
                                {bookings.items.length === 0
                                    ? 'Create your first reservation using the Quick Booking grid above.'
                                    : 'No bookings match your search filter.'}
                            </p>
                        </div>
                    ) : (
                        <div className="do-booking-table">
                            {filteredBookings.map((b) => (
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
                                        <div className="do-booking-sub">{b.user?.email || '—'}</div>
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
                                                    onClick={() => handleBookingAction(b.id, 'complete')}
                                                >
                                                    Complete
                                                </button>
                                                <button
                                                    type="button"
                                                    className="do-action-sm cancel"
                                                    disabled={busyId === b.id}
                                                    onClick={() => handleBookingAction(b.id, 'cancel')}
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

            {/* =====================================================
                7. SIGNAL ORANGE CLOSING CTA — #FF4D00
               ===================================================== */}
            <section className="do-band-orange" aria-label="Closing call to action">
                <div className="do-container">
                    <div className="do-orange-inner">
                        <div>
                            <div className="do-eyebrow">READY WHEN YOU ARE</div>
                            <h2 className="do-orange-title">
                                Pick a car.
                                <span className="italic-line">Disappear.</span>
                            </h2>
                            <div className="do-orange-meta">
                                {availCount} {availCount === 1 ? 'VEHICLE' : 'VEHICLES'} READY FOR IMMEDIATE RESERVATION
                            </div>
                        </div>

                        <button
                            type="button"
                            className="do-circle-btn lg solid-white"
                            onClick={() => onBook({ vehicle: sortedVehicles.find((v) => v.available) || null })}
                            aria-label="Open booking modal"
                        >
                            <Icon name="arrowRight" size={22} />
                        </button>
                    </div>
                </div>
            </section>
        </>
    );
}
