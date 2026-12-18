import { useEffect, useState } from 'react';
import { API } from '../../api/client';
import { Icon } from '../components/Icon';
import { VehicleCard } from '../components/VehicleCard';
import { useSite } from '../context/SiteContext';
import { formatUsd, presentVehicle } from '../data/catalog';

export function VehicleDetailPage({ id, onBook }) {
    const { fleet, revision } = useSite();
    const [vehicle, setVehicle] = useState(null);
    const [liveAvailable, setLiveAvailable] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);

        Promise.all([API.vehicles.get(id), API.vehicles.availability(id)])
            .then(([raw, avail]) => {
                if (!active) return;
                const presented = presentVehicle(raw, Number(id) || 0);
                setVehicle(presented);
                setLiveAvailable(typeof avail === 'boolean' ? avail : presented.available);
                setLoading(false);
            })
            .catch((err) => {
                if (!active) return;
                setError(err.message);
                setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [id, revision]);

    const others = fleet.vehicles
        .filter((v) => String(v.id) !== String(id))
        .slice(0, 2);

    if (loading) {
        return (
            <section className="do-band-stone">
                <div className="do-container">
                    <div className="do-skel" style={{ height: 420 }} />
                </div>
            </section>
        );
    }

    if (error || !vehicle) {
        return (
            <section className="do-band-stone">
                <div className="do-container">
                    <div className="do-notice error">
                        <span>{error || `Vehicle #${id} not found.`}</span>
                        <a href="#/vehicles" className="do-pill-btn do-pill-dark">
                            Back to Fleet
                        </a>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <>
            <section className="do-subhero">
                <div className="do-container">
                    <div className="do-eyebrow">
                        <a href="#/vehicles">FLEET</a> / VEHICLE #{vehicle.id}
                    </div>
                    <h1>{vehicle.modelNumber}</h1>
                    <p>
                        Registration plate {vehicle.registrationNumber} · Verified live via{' '}
                        <code>GET /api/vehicles/{vehicle.id}/availability</code>
                    </p>
                </div>
            </section>

            <section className="do-band-stone" style={{ paddingTop: 64 }}>
                <div className="do-container">
                    <div className="do-detail-grid">
                        <div className="do-detail-media">
                            <img src={vehicle.image} alt={vehicle.modelNumber} />
                        </div>

                        <div className="do-detail-card">
                            <span className={`do-car-status ${liveAvailable ? 'avail' : 'rented'}`}>
                                {liveAvailable ? 'Available' : 'Currently Rented'}
                            </span>

                            <div className="do-kv-list">
                                <div className="do-kv-row">
                                    <span>Database ID</span>
                                    <strong>#{vehicle.id}</strong>
                                </div>
                                <div className="do-kv-row">
                                    <span>Model Number</span>
                                    <strong>{vehicle.modelNumber}</strong>
                                </div>
                                <div className="do-kv-row">
                                    <span>Registration Plate</span>
                                    <strong>{vehicle.registrationNumber}</strong>
                                </div>
                                <div className="do-kv-row">
                                    <span>Backend Status</span>
                                    <strong>{liveAvailable ? 'AVAILABLE' : 'NON_AVAILABLE'}</strong>
                                </div>
                                <div className="do-kv-row">
                                    <span>Suggested Daily Rate</span>
                                    <strong>{formatUsd(vehicle.suggestedPrice)} / day</strong>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    className="do-pill-btn do-pill-cobalt"
                                    disabled={!liveAvailable}
                                    onClick={() => onBook({ vehicle })}
                                >
                                    <span>{liveAvailable ? 'Reserve this vehicle' : 'Currently rented'}</span>
                                    <Icon name="arrowUpRight" size={15} />
                                </button>
                                <a href="#/vehicles" className="do-pill-btn do-pill-outline">
                                    Back to Fleet
                                </a>
                            </div>
                        </div>
                    </div>

                    {others.length > 0 && (
                        <div style={{ marginTop: 96 }}>
                            <div className="do-eyebrow" style={{ marginBottom: 24 }}>
                                OTHER VEHICLES IN FLEET
                            </div>
                            <div className="do-stagger-grid">
                                {others.map((v, i) => (
                                    <VehicleCard
                                        key={v.id}
                                        vehicle={v}
                                        index={i}
                                        slotClass={`do-stagger-slot-${i}`}
                                        onBook={(car) => onBook({ vehicle: car })}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
