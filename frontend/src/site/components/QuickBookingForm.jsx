import { useEffect, useId, useMemo, useState } from 'react';
import { addDaysISO, daysBetween, todayISO } from '../../utils/format';
import { useSite } from '../context/SiteContext';
import { formatUsd } from '../data/catalog';
import { Icon } from './Icon';

function formatShortDate(iso) {
    if (!iso) return 'Select date';
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: '2-digit',
    });
}

function openNativePicker(e) {
    try {
        e.currentTarget.showPicker?.();
    } catch {
        // Native focus/click still works on browsers without showPicker
    }
}

/**
 * Editorial 1px-bordered quick booking grid adapted 100% to backend parameters:
 *   vehicleId (GET /api/vehicles)
 *   bookingDate (LocalDate >= today)
 *   timing (LocalDate > bookingDate)
 *   driverOption (SELF_DRIVE | WITH_DRIVER based on free drivers in GET /api/drivers)
 */
export function QuickBookingForm({ onReserve }) {
    const { fleet, drivers, driverDailyRate } = useSite();
    const today = todayISO();
    const vehicleSelectId = useId();
    const pickupId = useId();
    const returnId = useId();
    const driverSelectId = useId();

    const availableVehicles = useMemo(
        () => fleet.vehicles.filter((v) => v.available),
        [fleet.vehicles]
    );
    const freeDrivers = useMemo(
        () => drivers.items.filter((d) => !d.vehicle),
        [drivers.items]
    );

    const [vehicleId, setVehicleId] = useState('');
    const [bookingDate, setBookingDate] = useState(today);
    const [timing, setTiming] = useState(addDaysISO(today, 3));
    const [driverOption, setDriverOption] = useState('SELF_DRIVE');
    const [error, setError] = useState(null);

    useEffect(() => {
        if (availableVehicles.length === 0) {
            if (vehicleId) setVehicleId('');
            return;
        }
        if (!vehicleId || !availableVehicles.some((v) => String(v.id) === String(vehicleId))) {
            setVehicleId(String(availableVehicles[0].id));
        }
    }, [availableVehicles, vehicleId]);

    useEffect(() => {
        if (driverOption === 'WITH_DRIVER' && drivers.status === 'ready' && freeDrivers.length === 0) {
            setDriverOption('SELF_DRIVE');
        }
    }, [driverOption, drivers.status, freeDrivers.length]);

    const days = Math.max(0, daysBetween(bookingDate, timing));

    const handlePickupChange = (nextPd) => {
        setError(null);
        setBookingDate(nextPd);
        if (timing <= nextPd) {
            setTiming(addDaysISO(nextPd, 1));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setError(null);
        if (availableVehicles.length === 0) {
            setError('No available vehicles in the database right now.');
            return;
        }
        if (!bookingDate || bookingDate < today) {
            setError('Pick-up date cannot be in the past.');
            return;
        }
        if (!timing || timing <= bookingDate) {
            setError('Return date must be at least one day after pick-up.');
            return;
        }
        if (driverOption === 'WITH_DRIVER' && freeDrivers.length === 0) {
            setError('No available chauffeurs right now — please choose Self-Drive.');
            return;
        }

        const chosen =
            availableVehicles.find((v) => String(v.id) === String(vehicleId)) ||
            availableVehicles[0];

        onReserve({
            vehicle: chosen,
            bookingDate,
            timing,
            driverOption,
        });
    };

    return (
        <div>
            <form className="do-bento-form" onSubmit={handleSubmit} noValidate>
                {/* Row 1: Vehicle selector (full width) */}
                <div className="do-bento-cell full">
                    <div className="do-bento-top">
                        <label className="do-bento-label" htmlFor={vehicleSelectId}>
                            Select Vehicle ({availableVehicles.length} available)
                        </label>
                        <Icon name="car" size={16} />
                    </div>
                    <div className="do-bento-value">
                        <select
                            id={vehicleSelectId}
                            className="do-bento-select"
                            value={vehicleId}
                            onChange={(e) => {
                                setError(null);
                                setVehicleId(e.target.value);
                            }}
                            disabled={availableVehicles.length === 0}
                        >
                            {fleet.status === 'loading' ? (
                                <option value="">Loading live fleet...</option>
                            ) : availableVehicles.length === 0 ? (
                                <option value="">No available vehicles in database</option>
                            ) : (
                                availableVehicles.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.modelNumber} · {v.registrationNumber}
                                    </option>
                                ))
                            )}
                        </select>
                    </div>
                </div>

                {/* Row 2 Left: Pick-up Date */}
                <div className="do-bento-cell border-right">
                    <div className="do-bento-top">
                        <label className="do-bento-label" htmlFor={pickupId}>
                            Pick-up Date
                        </label>
                        <Icon name="calendar" size={15} />
                    </div>
                    <div className="do-bento-value">
                        <span>{formatShortDate(bookingDate)}</span>
                    </div>
                    <input
                        id={pickupId}
                        type="date"
                        className="do-bento-native-date"
                        min={today}
                        value={bookingDate}
                        onClick={openNativePicker}
                        onChange={(e) => e.target.value && handlePickupChange(e.target.value)}
                        required
                    />
                </div>

                {/* Row 2 Right: Return Date */}
                <div className="do-bento-cell">
                    <div className="do-bento-top">
                        <label className="do-bento-label" htmlFor={returnId}>
                            Return Date
                        </label>
                        <Icon name="calendar" size={15} />
                    </div>
                    <div className="do-bento-value">
                        <span>{formatShortDate(timing)}</span>
                    </div>
                    <input
                        id={returnId}
                        type="date"
                        className="do-bento-native-date"
                        min={addDaysISO(bookingDate || today, 1)}
                        value={timing}
                        onClick={openNativePicker}
                        onChange={(e) => {
                            setError(null);
                            if (e.target.value) setTiming(e.target.value);
                        }}
                        required
                    />
                </div>

                {/* Row 3 Left: Driver Option */}
                <div className="do-bento-cell border-right no-bottom">
                    <div className="do-bento-top">
                        <label className="do-bento-label" htmlFor={driverSelectId}>
                            Driver Option
                        </label>
                        <Icon name="steering" size={15} />
                    </div>
                    <div className="do-bento-value">
                        <select
                            id={driverSelectId}
                            className="do-bento-select"
                            value={driverOption}
                            onChange={(e) => {
                                setError(null);
                                setDriverOption(e.target.value);
                            }}
                        >
                            <option value="SELF_DRIVE">Self-Drive</option>
                            <option value="WITH_DRIVER" disabled={freeDrivers.length === 0}>
                                With Chauffeur (+{formatUsd(driverDailyRate)}/day · {freeDrivers.length} free)
                            </option>
                        </select>
                    </div>
                </div>

                {/* Row 3 Right: Cobalt Primary Submit */}
                <button
                    type="submit"
                    className="do-bento-submit"
                    disabled={fleet.status === 'loading'}
                >
                    <span className="do-bento-submit-main">
                        <span className="do-bento-submit-title">Reserve now</span>
                        <span className="do-bento-submit-sub">
                            {days} {days === 1 ? 'day' : 'days'} · 20% deposit
                        </span>
                    </span>
                    <Icon name="arrowUpRight" size={20} />
                </button>
            </form>

            {error && (
                <div className="do-form-error" role="alert">
                    <Icon name="alert" size={16} />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
}
