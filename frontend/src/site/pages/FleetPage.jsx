import { useState } from 'react';
import { Icon } from '../components/Icon';
import { VehicleCard } from '../components/VehicleCard';
import { useSite } from '../context/SiteContext';

export function FleetPage({ onBook }) {
    const { fleet, reloadFleet } = useSite();
    const [availability, setAvailability] = useState('ALL');
    const [query, setQuery] = useState('');

    const filtered = fleet.vehicles.filter((v) => {
        if (availability !== 'ALL' && v.availability !== availability) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
            String(v.id).includes(q) ||
            (v.modelNumber || '').toLowerCase().includes(q) ||
            (v.registrationNumber || '').toLowerCase().includes(q)
        );
    });

    const availCount = fleet.vehicles.filter((v) => v.available).length;

    return (
        <>
            <section className="do-subhero">
                <div className="do-container">
                    <div className="do-eyebrow">LIVE DATABASE FLEET · GET /API/VEHICLES</div>
                    <h1>
                        Full <span className="do-serif-italic">Fleet.</span>
                    </h1>
                    <p>
                        Every vehicle returned directly from PostgreSQL ({availCount} available of{' '}
                        {fleet.vehicles.length} total).
                    </p>
                </div>
            </section>

            <section className="do-band-stone" style={{ paddingTop: 56 }}>
                <div className="do-container">
                    <div className="do-fleet-toolbar">
                        <div className="do-filter-pills" role="tablist" aria-label="Filter by availability">
                            {[
                                ['ALL', `All (${fleet.vehicles.length})`],
                                ['AVAILABLE', `Available (${availCount})`],
                                ['NON_AVAILABLE', `Rented (${fleet.vehicles.length - availCount})`],
                            ].map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    className={`do-filter-pill ${availability === key ? 'active' : ''}`}
                                    onClick={() => setAvailability(key)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                            <div className="do-search-wrap">
                                <Icon name="search" size={15} />
                                <input
                                    type="search"
                                    className="do-search-input"
                                    placeholder="Search model or plate..."
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                />
                            </div>
                            <button
                                type="button"
                                className="do-pill-btn do-pill-outline"
                                onClick={reloadFleet}
                            >
                                <Icon name="refresh" size={14} />
                                <span>Refresh</span>
                            </button>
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
                            <span>Could not load vehicles: {fleet.error}</span>
                            <button
                                type="button"
                                className="do-pill-btn do-pill-dark"
                                onClick={reloadFleet}
                            >
                                Retry
                            </button>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="do-empty">
                            <div className="do-eyebrow">NO VEHICLES MATCH</div>
                            <p style={{ color: 'rgba(16,17,19,0.62)' }}>
                                {fleet.vehicles.length === 0
                                    ? 'Add vehicles in the Staff Portal to populate the fleet.'
                                    : 'Try clearing your search query or availability filter.'}
                            </p>
                            {fleet.vehicles.length === 0 ? (
                                <a href="#/admin/vehicles" className="do-pill-btn do-pill-dark">
                                    Open Staff Portal
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    className="do-pill-btn do-pill-outline"
                                    onClick={() => {
                                        setAvailability('ALL');
                                        setQuery('');
                                    }}
                                >
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="do-stagger-grid">
                            {filtered.map((v, i) => (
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
                </div>
            </section>
        </>
    );
}
