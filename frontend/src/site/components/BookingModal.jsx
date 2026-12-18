import { useEffect, useRef, useState } from 'react';
import { API } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import {
    addDaysISO,
    daysBetween,
    isAtLeast18,
    isValidEmail,
    maxDobFor18ISO,
    parsePositiveInt,
    todayISO,
} from '../../utils/format';
import { useSite } from '../context/SiteContext';
import { formatUsd, presentVehicle } from '../data/catalog';
import { Icon } from './Icon';

/**
 * Editorial Booking Modal wired strictly to the Spring Boot REST API:
 *   - GET /api/vehicles, GET /api/users, GET /api/drivers
 *   - GET /api/drivers/fee?rentalDays=N
 *   - POST /api/users (name <= 20, contactNumber <= 12, email <= 50, age >= 18)
 *   - POST /api/bookings (userId, vehicleId, bookingDate, timing, driverOption, driverId?, dailyPrice)
 */
export function BookingModal({ initialBooking, onClose, onBooked }) {
    const toast = useToast();
    const { driverDailyRate, reloadAll } = useSite();
    const today = todayISO();
    const maxDob = maxDobFor18ISO();

    const initVehicle = initialBooking?.vehicle || null;
    const initPd =
        initialBooking?.bookingDate && initialBooking.bookingDate >= today
            ? initialBooking.bookingDate
            : today;
    const initTiming =
        initialBooking?.timing && initialBooking.timing > initPd
            ? initialBooking.timing
            : addDaysISO(initPd, 3);
    const initialRef = useRef({
        initVehicle,
        initDriverOption: initialBooking?.driverOption || 'SELF_DRIVE',
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [createdBooking, setCreatedBooking] = useState(null);

    const [dbVehicles, setDbVehicles] = useState([]);
    const [dbUsers, setDbUsers] = useState([]);
    const [dbDrivers, setDbDrivers] = useState([]);

    const [customerMode, setCustomerMode] = useState('existing');
    const [userId, setUserId] = useState('');
    const [newUser, setNewUser] = useState({
        name: '',
        contactNumber: '',
        email: '',
        dateOfBirth: '1998-05-15',
    });

    const [vehicleId, setVehicleId] = useState(initVehicle ? String(initVehicle.id) : '');
    const [bookingDate, setBookingDate] = useState(initPd);
    const [timing, setTiming] = useState(initTiming);
    const [dailyPrice, setDailyPrice] = useState(String(initVehicle?.suggestedPrice || 110));
    const [priceTouched, setPriceTouched] = useState(false);
    const [driverOption, setDriverOption] = useState(
        initialBooking?.driverOption || 'SELF_DRIVE'
    );
    const [driverId, setDriverId] = useState('');
    const [serverDriverFee, setServerDriverFee] = useState(null);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        const { initVehicle: initialVehicle, initDriverOption } = initialRef.current;

        Promise.all([API.vehicles.list(), API.users.list(), API.drivers.list()])
            .then(([vehicles, users, drivers]) => {
                if (!active) return;
                const presented = (vehicles || []).map((v, i) => presentVehicle(v, i));
                const availVehicles = presented.filter((v) => v.available);
                const activeUsers = (users || []).filter((u) => u.userStatus === 'ACTIVE');
                const freeDrivers = (drivers || []).filter((d) => !d.vehicle);

                setDbVehicles(presented);
                setDbUsers(activeUsers);
                setDbDrivers(freeDrivers);

                if (activeUsers.length > 0) {
                    setUserId(String(activeUsers[0].id));
                    setCustomerMode('existing');
                } else {
                    setCustomerMode('new');
                }

                if (
                    initialVehicle &&
                    availVehicles.some((v) => String(v.id) === String(initialVehicle.id))
                ) {
                    setVehicleId(String(initialVehicle.id));
                    setDailyPrice(String(initialVehicle.suggestedPrice));
                } else if (availVehicles.length > 0) {
                    setVehicleId(String(availVehicles[0].id));
                    setDailyPrice(String(availVehicles[0].suggestedPrice));
                }

                if (freeDrivers.length > 0) {
                    setDriverId(String(freeDrivers[0].id));
                } else if (initDriverOption === 'WITH_DRIVER') {
                    setDriverOption('SELF_DRIVE');
                }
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
    }, []);

    const days = Math.max(0, daysBetween(bookingDate, timing));
    const withDriver = driverOption === 'WITH_DRIVER';

    useEffect(() => {
        if (!withDriver || days <= 0) {
            setServerDriverFee(null);
            return;
        }
        let active = true;
        API.drivers
            .fee(days)
            .then((fee) => {
                if (active && typeof fee === 'number') setServerDriverFee(fee);
            })
            .catch(() => {
                if (active) setServerDriverFee(null);
            });
        return () => {
            active = false;
        };
    }, [withDriver, days]);

    const availableVehicles = dbVehicles.filter((v) => v.available);
    const activeVehicle =
        availableVehicles.find((v) => String(v.id) === String(vehicleId)) ||
        availableVehicles[0] ||
        null;

    const parsedDailyPrice = parsePositiveInt(dailyPrice);
    const previewDailyPrice = parsedDailyPrice || 0;
    const baseCost = days * previewDailyPrice;
    const driverCost = withDriver
        ? serverDriverFee !== null
            ? serverDriverFee
            : days * driverDailyRate
        : 0;
    const totalCost = baseCost + Math.trunc(driverCost);
    const depositCost = totalCost * 0.2;

    const handleVehicleChange = (nextId) => {
        setVehicleId(nextId);
        if (!priceTouched) {
            const match = availableVehicles.find((v) => String(v.id) === String(nextId));
            if (match) setDailyPrice(String(match.suggestedPrice));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!vehicleId || availableVehicles.length === 0) {
            setError('No available vehicle in the database to reserve.');
            return;
        }
        if (!bookingDate || bookingDate < today) {
            setError('Pick-up date cannot be in the past.');
            return;
        }
        if (days <= 0) {
            setError('Return date must be after pick-up date.');
            return;
        }
        if (!parsedDailyPrice) {
            setError('Daily rate must be a whole number of at least $1.');
            return;
        }
        if (withDriver && !driverId) {
            setError('Please select an available chauffeur or switch to Self-Drive.');
            return;
        }

        setSubmitting(true);
        try {
            let finalUserId = userId;
            if (customerMode === 'new') {
                const trimmedName = newUser.name.trim();
                const trimmedPhone = newUser.contactNumber.trim();
                const trimmedEmail = newUser.email.trim();
                const dob = newUser.dateOfBirth;

                if (!trimmedName || !trimmedPhone || !trimmedEmail || !dob) {
                    throw new Error('Please fill in all customer registration fields.');
                }
                if (trimmedName.length > 20) {
                    throw new Error('Customer name must be up to 20 characters.');
                }
                if (trimmedPhone.length > 12) {
                    throw new Error('Phone number must be up to 12 characters.');
                }
                if (trimmedEmail.length > 50 || !isValidEmail(trimmedEmail)) {
                    throw new Error('Please enter a valid email address (up to 50 characters).');
                }
                if (!isAtLeast18(dob)) {
                    throw new Error('Customer must be at least 18 years old.');
                }

                const createdUser = await API.users.create({
                    name: trimmedName,
                    contactNumber: trimmedPhone,
                    email: trimmedEmail,
                    dateOfBirth: dob,
                });
                setDbUsers((prev) => [...prev, createdUser]);
                setUserId(String(createdUser.id));
                setCustomerMode('existing');
                finalUserId = createdUser.id;
            }

            if (!finalUserId) {
                throw new Error('Please select or register an active customer.');
            }

            const payload = {
                userId: finalUserId,
                vehicleId,
                bookingDate,
                timing,
                driverOption,
                dailyPrice: parsedDailyPrice,
            };
            if (withDriver) {
                payload.driverId = driverId;
            }

            const booking = await API.bookings.create(payload);
            setCreatedBooking(booking);
            toast('success', 'Reservation confirmed', `Booking #${booking.id} saved.`);
            await reloadAll();
            onBooked?.(booking);
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="do-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="do-modal" role="dialog" aria-modal="true" aria-labelledby="do-book-title">
                <div className="do-modal-head">
                    <div>
                        <div className="do-eyebrow" style={{ color: 'rgba(241,239,233,0.6)', marginBottom: 4 }}>
                            {createdBooking ? 'RESERVATION SAVED' : 'LIVE BOOKING · POST /API/BOOKINGS'}
                        </div>
                        <h2 id="do-book-title">
                            {createdBooking ? `Booking #${createdBooking.id}` : 'Complete Reservation'}
                        </h2>
                    </div>
                    <button
                        type="button"
                        className="do-circle-btn ghost-light"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        <Icon name="close" size={16} />
                    </button>
                </div>

                {loading ? (
                    <div className="do-modal-body">
                        <div className="do-skel" style={{ height: 260 }} />
                    </div>
                ) : createdBooking ? (
                    <>
                        <div className="do-modal-body">
                            <div className="do-notice">
                                <div>
                                    <strong>Reservation confirmed.</strong> Vehicle{' '}
                                    <code>{createdBooking.vehicle?.modelNumber}</code> is now marked{' '}
                                    <code>NON_AVAILABLE</code> until completion or cancellation.
                                </div>
                            </div>

                            <div className="do-summary">
                                <div className="do-summary-row">
                                    <span>Booking ID</span>
                                    <strong>#{createdBooking.id}</strong>
                                </div>
                                <div className="do-summary-row">
                                    <span>Customer</span>
                                    <strong>
                                        {createdBooking.user?.name} ({createdBooking.user?.email})
                                    </strong>
                                </div>
                                <div className="do-summary-row">
                                    <span>Vehicle</span>
                                    <strong>
                                        {createdBooking.vehicle?.modelNumber} ·{' '}
                                        {createdBooking.vehicle?.registrationNumber}
                                    </strong>
                                </div>
                                <div className="do-summary-row">
                                    <span>Rental Dates</span>
                                    <strong>
                                        {createdBooking.bookingDate} → {createdBooking.timing}
                                    </strong>
                                </div>
                                <div className="do-summary-row">
                                    <span>Driver Option</span>
                                    <strong>
                                        {createdBooking.driverOption}
                                        {createdBooking.driver ? ` · ${createdBooking.driver.name}` : ''}
                                    </strong>
                                </div>
                                <div className="do-summary-row">
                                    <span>Advance Deposit (20%)</span>
                                    <strong>{formatUsd(createdBooking.advanceDeposit, { decimals: 2 })}</strong>
                                </div>
                                <div className="do-summary-row total">
                                    <span>Total Amount</span>
                                    <span>{formatUsd(createdBooking.amount)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="do-modal-foot">
                            <a href="#/bookings" className="do-pill-btn do-pill-outline" onClick={onClose}>
                                Manage Bookings
                            </a>
                            <button type="button" className="do-pill-btn do-pill-dark" onClick={onClose}>
                                Done
                            </button>
                        </div>
                    </>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div className="do-modal-body">
                            {activeVehicle && (
                                <div className="do-mini-car">
                                    <img src={activeVehicle.image} alt={activeVehicle.modelNumber} />
                                    <div style={{ flex: 1 }}>
                                        <div className="do-eyebrow">
                                            DB #{activeVehicle.id} · {activeVehicle.registrationNumber}
                                        </div>
                                        <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.03em' }}>
                                            {activeVehicle.modelNumber}
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right', fontWeight: 800, fontSize: 18 }}>
                                        {formatUsd(previewDailyPrice)}
                                        <span className="do-eyebrow" style={{ marginLeft: 4 }}>/day</span>
                                    </div>
                                </div>
                            )}

                            {error && (
                                <div className="do-notice error" role="alert">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <Icon name="alert" size={16} />
                                        <span>{error}</span>
                                    </div>
                                </div>
                            )}

                            {/* Step 1: Vehicle & Dates */}
                            <div>
                                <div className="do-step-head">
                                    <b>1</b>
                                    <span>Vehicle, Dates & Daily Rate</span>
                                </div>
                                <div className="do-form-grid">
                                    <div className="do-field full">
                                        <label htmlFor="do-modal-vehicle">Available Vehicle *</label>
                                        <select
                                            id="do-modal-vehicle"
                                            value={vehicleId}
                                            onChange={(e) => handleVehicleChange(e.target.value)}
                                            required
                                        >
                                            {availableVehicles.length === 0 && (
                                                <option value="">No available vehicles in database</option>
                                            )}
                                            {availableVehicles.map((v) => (
                                                <option key={v.id} value={v.id}>
                                                    #{v.id} · {v.modelNumber} · {v.registrationNumber}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="do-field">
                                        <label htmlFor="do-modal-pd">Pick-up Date *</label>
                                        <input
                                            id="do-modal-pd"
                                            type="date"
                                            min={today}
                                            value={bookingDate}
                                            onChange={(e) => {
                                                const nextPd = e.target.value;
                                                setBookingDate(nextPd);
                                                if (timing <= nextPd) setTiming(addDaysISO(nextPd, 1));
                                            }}
                                            required
                                        />
                                    </div>

                                    <div className="do-field">
                                        <label htmlFor="do-modal-dd">Return Date *</label>
                                        <input
                                            id="do-modal-dd"
                                            type="date"
                                            min={addDaysISO(bookingDate || today, 1)}
                                            value={timing}
                                            onChange={(e) => setTiming(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="do-field full">
                                        <label htmlFor="do-modal-rate">Daily Rate (USD, integer) *</label>
                                        <input
                                            id="do-modal-rate"
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={dailyPrice}
                                            onChange={(e) => {
                                                setPriceTouched(true);
                                                setDailyPrice(e.target.value);
                                            }}
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Step 2: Customer */}
                            <div>
                                <div className="do-step-head">
                                    <b>2</b>
                                    <span>Customer</span>
                                </div>
                                <div className="do-seg" role="tablist">
                                    <button
                                        type="button"
                                        className={customerMode === 'existing' ? 'active' : ''}
                                        onClick={() => setCustomerMode('existing')}
                                    >
                                        Existing ({dbUsers.length})
                                    </button>
                                    <button
                                        type="button"
                                        className={customerMode === 'new' ? 'active' : ''}
                                        onClick={() => setCustomerMode('new')}
                                    >
                                        + New Customer
                                    </button>
                                </div>

                                {customerMode === 'existing' ? (
                                    <div className="do-field">
                                        <label htmlFor="do-modal-user">Active Customer *</label>
                                        <select
                                            id="do-modal-user"
                                            value={userId}
                                            onChange={(e) => setUserId(e.target.value)}
                                            required
                                        >
                                            {dbUsers.length === 0 && (
                                                <option value="">No active customers — register one</option>
                                            )}
                                            {dbUsers.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    #{u.id} · {u.name} ({u.email} · {u.contactNumber})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ) : (
                                    <div className="do-form-grid">
                                        <div className="do-field">
                                            <label htmlFor="do-new-name">Name (max 20) *</label>
                                            <input
                                                id="do-new-name"
                                                maxLength={20}
                                                placeholder="Alex Morgan"
                                                value={newUser.name}
                                                onChange={(e) =>
                                                    setNewUser((u) => ({ ...u, name: e.target.value }))
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="do-field">
                                            <label htmlFor="do-new-phone">Phone (max 12) *</label>
                                            <input
                                                id="do-new-phone"
                                                maxLength={12}
                                                placeholder="+1800555019"
                                                value={newUser.contactNumber}
                                                onChange={(e) =>
                                                    setNewUser((u) => ({
                                                        ...u,
                                                        contactNumber: e.target.value,
                                                    }))
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="do-field">
                                            <label htmlFor="do-new-email">Email (max 50) *</label>
                                            <input
                                                id="do-new-email"
                                                type="email"
                                                maxLength={50}
                                                placeholder="alex@example.com"
                                                value={newUser.email}
                                                onChange={(e) =>
                                                    setNewUser((u) => ({ ...u, email: e.target.value }))
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="do-field">
                                            <label htmlFor="do-new-dob">Date of Birth (18+) *</label>
                                            <input
                                                id="do-new-dob"
                                                type="date"
                                                max={maxDob}
                                                value={newUser.dateOfBirth}
                                                onChange={(e) =>
                                                    setNewUser((u) => ({
                                                        ...u,
                                                        dateOfBirth: e.target.value,
                                                    }))
                                                }
                                                required
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Step 3: Driver Option */}
                            <div>
                                <div className="do-step-head">
                                    <b>3</b>
                                    <span>Driver Option</span>
                                </div>
                                <div className="do-options">
                                    <label className={`do-option ${!withDriver ? 'active' : ''}`}>
                                        <input
                                            type="radio"
                                            name="doDriverOption"
                                            value="SELF_DRIVE"
                                            checked={!withDriver}
                                            onChange={() => setDriverOption('SELF_DRIVE')}
                                        />
                                        <div>
                                            <strong>Self-Drive</strong>
                                            <span>Drive yourself · $0 fee</span>
                                        </div>
                                    </label>
                                    <label className={`do-option ${withDriver ? 'active' : ''}`}>
                                        <input
                                            type="radio"
                                            name="doDriverOption"
                                            value="WITH_DRIVER"
                                            checked={withDriver}
                                            onChange={() => setDriverOption('WITH_DRIVER')}
                                        />
                                        <div>
                                            <strong>With Chauffeur</strong>
                                            <span>+{formatUsd(driverDailyRate)}/day · {dbDrivers.length} free</span>
                                        </div>
                                    </label>
                                </div>

                                {withDriver && (
                                    <div className="do-field" style={{ marginTop: 12 }}>
                                        <label htmlFor="do-modal-driver">Available Chauffeur *</label>
                                        <select
                                            id="do-modal-driver"
                                            value={driverId}
                                            onChange={(e) => setDriverId(e.target.value)}
                                            required
                                        >
                                            {dbDrivers.length === 0 && (
                                                <option value="">
                                                    No free drivers in DB — add in Staff Portal or pick Self-Drive
                                                </option>
                                            )}
                                            {dbDrivers.map((d) => (
                                                <option key={d.id} value={d.id}>
                                                    #{d.id} · {d.name} ({d.age} yrs · {d.driverLicenseNumber})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>

                            {/* Backend-matched Calculation Summary */}
                            <div className="do-summary">
                                <div className="do-summary-row">
                                    <span>
                                        Vehicle ({days} {days === 1 ? 'day' : 'days'} × {formatUsd(previewDailyPrice)})
                                    </span>
                                    <span>{formatUsd(baseCost)}</span>
                                </div>
                                {withDriver && (
                                    <div className="do-summary-row">
                                        <span>Chauffeur Fee ({days} days × {formatUsd(driverDailyRate)})</span>
                                        <span>{formatUsd(driverCost)}</span>
                                    </div>
                                )}
                                <div className="do-summary-row">
                                    <span>Advance Deposit (20%)</span>
                                    <strong>{formatUsd(depositCost, { decimals: 2 })}</strong>
                                </div>
                                <div className="do-summary-row total">
                                    <span>Total Amount</span>
                                    <span>{formatUsd(totalCost)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="do-modal-foot">
                            <button type="button" className="do-pill-btn do-pill-outline" onClick={onClose}>
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="do-pill-btn do-pill-cobalt"
                                disabled={submitting || availableVehicles.length === 0}
                            >
                                {submitting ? (
                                    <span className="do-spinner" />
                                ) : (
                                    <>
                                        <span>Confirm Booking</span>
                                        <Icon name="arrowUpRight" size={14} />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
