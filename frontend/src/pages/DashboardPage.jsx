import { useState, useEffect, useCallback } from 'react';
import { API } from '../api/client';
import { Icon } from '../components/Icon';
import {
    Avatar,
    BookingStatusBadge,
    LicensePlate,
    VehicleBadge,
} from '../components/Badges';
import { CarIllustration } from '../components/CarIllustration';
import { EmptyState, ErrorBox } from '../components/Common';
import { useToast } from '../context/ToastContext';
import {
    DRIVER_DAILY_RATE,
    addDaysISO,
    colorsFor,
    daysBetween,
    fmtDate,
    money,
    parsePositiveInt,
    todayISO,
} from '../utils/format';

export function DashboardPage({ onNavigate, onNewBooking, onRefresh, refreshTick }) {
    const toast = useToast();
    const today = todayISO();

    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [driverRate, setDriverRate] = useState(DRIVER_DAILY_RATE);
    const [serverDriverFee, setServerDriverFee] = useState(null);

    /* Quick Booking Bar State */
    const [qb, setQb] = useState({
        userId: '',
        vehicleId: '',
        bookingDate: today,
        timing: addDaysISO(today, 3),
        driverOption: 'SELF_DRIVE',
        driverId: '',
        dailyPrice: '85',
    });
    const [bookingBusy, setBookingBusy] = useState(false);

    const load = useCallback(() => {
        setError(null);
        Promise.all([
            API.vehicles.list(),
            API.bookings.list(),
            API.users.list(),
            API.drivers.list(),
            API.drivers.fee(1).catch(() => DRIVER_DAILY_RATE),
        ])
            .then(([vehicles, bookings, users, drivers, rate]) => {
                setData({ vehicles, bookings, users, drivers });
                if (typeof rate === 'number' && rate >= 0) {
                    setDriverRate(rate);
                }
                const availVehicles = vehicles.filter((v) => v.availability === 'AVAILABLE');
                const activeUsers = users.filter((u) => u.userStatus === 'ACTIVE');
                const freeDrivers = drivers.filter((d) => !d.vehicle);
                const firstAvail = availVehicles[0];
                const firstUser = activeUsers[0];

                setQb((prev) => ({
                    ...prev,
                    vehicleId:
                        prev.vehicleId &&
                        availVehicles.some((v) => String(v.id) === String(prev.vehicleId))
                            ? prev.vehicleId
                            : firstAvail
                            ? String(firstAvail.id)
                            : '',
                    userId:
                        prev.userId &&
                        activeUsers.some((u) => String(u.id) === String(prev.userId))
                            ? prev.userId
                            : firstUser
                            ? String(firstUser.id)
                            : '',
                    driverId:
                        prev.driverId &&
                        freeDrivers.some((d) => String(d.id) === String(prev.driverId))
                            ? prev.driverId
                            : '',
                }));
            })
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        load();
    }, [load, refreshTick]);

    const rentalDays = Math.max(0, daysBetween(qb.bookingDate, qb.timing));
    const withDriver = qb.driverOption === 'WITH_DRIVER';

    useEffect(() => {
        if (!withDriver || rentalDays <= 0) {
            setServerDriverFee(null);
            return;
        }
        let active = true;
        API.drivers
            .fee(rentalDays)
            .then((fee) => {
                if (active && typeof fee === 'number') setServerDriverFee(fee);
            })
            .catch(() => {
                if (active) setServerDriverFee(null);
            });
        return () => {
            active = false;
        };
    }, [withDriver, rentalDays]);

    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!data) {
        return (
            <div>
                <div className="skeleton" style={{ height: 420, marginBottom: 28 }} />
                <div className="stats">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="skeleton" style={{ height: 140 }} />
                    ))}
                </div>
            </div>
        );
    }

    const { vehicles, bookings, users, drivers } = data;
    const availableVehicles = vehicles.filter((v) => v.availability === 'AVAILABLE');
    const activeUsers = users.filter((u) => u.userStatus === 'ACTIVE');
    const freeDrivers = drivers.filter((d) => !d.vehicle);
    const activeBookings = bookings.filter((b) => b.status === 'ACTIVE');
    const revenue = bookings
        .filter((b) => b.status !== 'CANCELLED')
        .reduce((s, b) => s + (b.amount || 0), 0);
    const utilization = vehicles.length
        ? Math.round(((vehicles.length - availableVehicles.length) / vehicles.length) * 100)
        : 0;

    const selectedCar =
        availableVehicles.find((v) => String(v.id) === String(qb.vehicleId)) ||
        availableVehicles[0] ||
        vehicles[0];

    const parsedDailyPrice = parsePositiveInt(qb.dailyPrice);
    const driverFee = withDriver
        ? serverDriverFee !== null
            ? serverDriverFee
            : rentalDays * driverRate
        : 0;
    const estTotal = rentalDays * (parsedDailyPrice || 0) + Math.trunc(driverFee);

    const handleQuickBook = async (e) => {
        e.preventDefault();
        if (!qb.userId) {
            toast('error', 'Выберите клиента', 'Или создайте нового в разделе Клиенты');
            return;
        }
        if (!qb.vehicleId) {
            toast('error', 'Нет выбранного авто', 'Выберите доступный автомобиль');
            return;
        }
        if (!qb.bookingDate || qb.bookingDate < today) {
            toast('error', 'Некорректные даты', 'Дата начала не может быть в прошлом');
            return;
        }
        if (rentalDays <= 0) {
            toast('error', 'Некорректные даты', 'Дата возврата должна быть позже даты начала');
            return;
        }
        if (!parsedDailyPrice) {
            toast('error', 'Некорректная цена', 'Цена за сутки должна быть целым числом от 1');
            return;
        }
        if (withDriver && !qb.driverId) {
            toast('error', 'Выберите шофёра', 'Для аренды с водителем укажите шофёра');
            return;
        }

        setBookingBusy(true);
        try {
            const payload = {
                userId: qb.userId,
                vehicleId: qb.vehicleId,
                bookingDate: qb.bookingDate,
                timing: qb.timing,
                dailyPrice: parsedDailyPrice,
                driverOption: qb.driverOption,
            };
            if (withDriver) payload.driverId = qb.driverId;
            await API.bookings.create(payload);
            toast(
                'success',
                'Автомобиль забронирован!',
                `${selectedCar?.modelNumber || 'Авто'} · ${rentalDays} дн. · ${money(estTotal)}`
            );
            if (onRefresh) {
                onRefresh();
            } else {
                load();
            }
        } catch (err) {
            toast('error', 'Ошибка бронирования', err.message);
        } finally {
            setBookingBusy(false);
        }
    };

    const recentBookings = [...bookings].sort((a, b) => b.id - a.id).slice(0, 5);
    const showcaseCars = vehicles.slice(0, 4);

    return (
        <div className="page">
            {/* =====================================================
                DRIVEON HERO STAGE + FLOATING BOOKING ENGINE
               ===================================================== */}
            <div className="sixt-hero">
                {/* Giant Background Watermark Typography */}
                <div className="sixt-hero-watermark" aria-hidden="true">
                    DRIVEON
                </div>
                <div className="sixt-hero-glow" aria-hidden="true" />

                <div className="sixt-hero-grid">
                    <div className="sixt-hero-copy">
                        <div className="sixt-pill-tag">
                            <span className="sixt-pill-dot" />
                            <span>DRIVEON FLEET · LIVE SPRING BOOT</span>
                        </div>

                        <h1 className="sixt-display-title">
                            DON’T RENT A CAR.
                            <br />
                            <span className="sixt-orange-text">RENT THE CAR.</span>
                        </h1>

                        <p className="sixt-hero-lead">
                            Эксклюзивный автопарк премиум-класса с мгновенным оформлением,
                            прозрачным депозитом 20% и опцией персонального шофёра{' '}
                            <b>WITH_DRIVER</b>.
                        </p>

                        <div className="sixt-hero-badges">
                            <div className="sixt-mini-metric">
                                <strong>{availableVehicles.length}</strong>
                                <span>АВТО ДОСТУПНО</span>
                            </div>
                            <div className="sixt-mini-divider" />
                            <div className="sixt-mini-metric">
                                <strong>{freeDrivers.length}</strong>
                                <span>VIP ШОФЁРОВ</span>
                            </div>
                            <div className="sixt-mini-divider" />
                            <div className="sixt-mini-metric">
                                <strong>24/7</strong>
                                <span>ПОДАЧА В ГОРОДЕ</span>
                            </div>
                        </div>
                    </div>

                    <div className="sixt-hero-car-stage">
                        <div className="sixt-podium-ring" />
                        <CarIllustration
                            seed={selectedCar ? selectedCar.modelNumber : 'Porsche 911 GT3 RS'}
                            variant="hero"
                        />
                        {selectedCar && (
                            <div className="sixt-hero-car-meta">
                                <div>
                                    <span className="mono-xs">ВЫБРАННЫЙ АВТОМОБИЛЬ</span>
                                    <div className="sixt-hero-car-name">
                                        {selectedCar.modelNumber}
                                    </div>
                                </div>
                                <LicensePlate number={selectedCar.registrationNumber} />
                            </div>
                        )}
                    </div>
                </div>

                {/* =====================================================
                    DRIVEON FLOATING BOOKING BAR
                   ===================================================== */}
                <form className="sixt-booking-bar" onSubmit={handleQuickBook}>
                    <div className="sixt-booking-tabs">
                        <button
                            type="button"
                            className={`sixt-mode-tab ${!withDriver ? 'active' : ''}`}
                            onClick={() => setQb((s) => ({ ...s, driverOption: 'SELF_DRIVE' }))}
                        >
                            <Icon name="key" />
                            <span>ЗА РУЛЁМ (SELF-DRIVE)</span>
                        </button>
                        <button
                            type="button"
                            className={`sixt-mode-tab ${withDriver ? 'active' : ''}`}
                            onClick={() => setQb((s) => ({ ...s, driverOption: 'WITH_DRIVER' }))}
                        >
                            <Icon name="steering" />
                            <span>С ШОФЁРОМ (WITH_DRIVER +${driverRate}/ДЕНЬ)</span>
                        </button>
                        <div className="sixt-booking-est">
                            <span className="mono-xs">РАСЧЁТ ({rentalDays} ДН.)</span>
                            <strong>{money(estTotal)}</strong>
                        </div>
                    </div>

                    <div className="sixt-booking-fields">
                        <div className="sixt-bar-field">
                            <label>АВТОМОБИЛЬ ПАРКА</label>
                            <select
                                value={qb.vehicleId}
                                onChange={(e) =>
                                    setQb((s) => ({ ...s, vehicleId: e.target.value }))
                                }
                                required
                            >
                                <option value="">
                                    {availableVehicles.length
                                        ? 'Выберите авто...'
                                        : 'Нет свободных авто'}
                                </option>
                                {availableVehicles.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.modelNumber} ({v.registrationNumber})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="sixt-bar-field">
                            <label>КЛИЕНТ (АРЕНДАТОР)</label>
                            <select
                                value={qb.userId}
                                onChange={(e) => setQb((s) => ({ ...s, userId: e.target.value }))}
                                required
                            >
                                <option value="">
                                    {activeUsers.length ? 'Выберите клиента...' : 'Нет клиентов'}
                                </option>
                                {activeUsers.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name} · {u.contactNumber}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="sixt-bar-field">
                            <label>ДАТА ПОЛУЧЕНИЯ</label>
                            <input
                                type="date"
                                min={today}
                                value={qb.bookingDate}
                                onChange={(e) => {
                                    const nextDate = e.target.value;
                                    setQb((s) => ({
                                        ...s,
                                        bookingDate: nextDate,
                                        timing:
                                            nextDate && s.timing <= nextDate
                                                ? addDaysISO(nextDate, 1)
                                                : s.timing,
                                    }));
                                }}
                                required
                            />
                        </div>

                        <div className="sixt-bar-field">
                            <label>ДАТА ВОЗВРАТА</label>
                            <input
                                type="date"
                                min={addDaysISO(qb.bookingDate || today, 1)}
                                value={qb.timing}
                                onChange={(e) => setQb((s) => ({ ...s, timing: e.target.value }))}
                                required
                            />
                        </div>

                        <div className="sixt-bar-field sm">
                            <label>ТАРИФ $/СУТ</label>
                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={qb.dailyPrice}
                                onChange={(e) =>
                                    setQb((s) => ({ ...s, dailyPrice: e.target.value }))
                                }
                                required
                            />
                        </div>

                        {withDriver && (
                            <div className="sixt-bar-field">
                                <label>ПЕРСОНАЛЬНЫЙ ШОФЁР</label>
                                <select
                                    value={qb.driverId}
                                    onChange={(e) =>
                                        setQb((s) => ({ ...s, driverId: e.target.value }))
                                    }
                                    required
                                >
                                    <option value="">
                                        {freeDrivers.length
                                            ? 'Выберите шофёра...'
                                            : 'Нет свободных'}
                                    </option>
                                    {freeDrivers.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            {d.name} ({d.age} лет)
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="sixt-bar-submit"
                            disabled={bookingBusy || !availableVehicles.length}
                        >
                            {bookingBusy ? (
                                <span className="spinner" />
                            ) : (
                                <>
                                    <span>ОФОРМИТЬ ПРОКАТ</span>
                                    <Icon name="key" />
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {/* =====================================================
                BENTO TELEMETRY & FLEET SHOWCASE
               ===================================================== */}
            <div className="stats">
                <div className="panel stat sixt-stat-orange">
                    <div className="stat-top">
                        <span className="mono-xs">01 / FLEET AVAILABLE</span>
                        <Icon name="car" />
                    </div>
                    <div className="stat-value">
                        {availableVehicles.length}
                        <span> / {vehicles.length}</span>
                    </div>
                    <div className="stat-label">Готовых к выезду автомобилей</div>
                </div>

                <div className="panel stat">
                    <div className="stat-top">
                        <span className="mono-xs">02 / ACTIVE RENTALS</span>
                        <Icon name="compass" />
                    </div>
                    <div className="stat-value">{activeBookings.length}</div>
                    <div className="stat-label">Контрактов сейчас на линии</div>
                </div>

                <div className="panel stat">
                    <div className="stat-top">
                        <span className="mono-xs">03 / TOTAL REVENUE</span>
                        <Icon name="wallet" />
                    </div>
                    <div className="stat-value">{money(revenue)}</div>
                    <div className="stat-label">Выручка по всем прокатам</div>
                </div>

                <div className="panel stat">
                    <div className="stat-top">
                        <span className="mono-xs">04 / UTILIZATION RATE</span>
                        <Icon name="gauge" />
                    </div>
                    <div className="stat-value">{utilization}%</div>
                    <div className="stat-label">
                        Клиентов: {users.length} · Шофёров: {drivers.length}
                    </div>
                </div>
            </div>

            {/* Featured Fleet Strip */}
            <div className="sixt-section-header">
                <div>
                    <div className="sixt-eyebrow">OUR PREMIUM FLEET</div>
                    <h2>Популярные автомобили шоурума</h2>
                </div>
                <button className="btn" onClick={() => onNavigate('vehicles')}>
                    Весь автопарк ({vehicles.length}) →
                </button>
            </div>

            <div className="cars" style={{ marginBottom: 28 }}>
                {showcaseCars.length ? (
                    showcaseCars.map((v) => {
                        const [colorA] = colorsFor(v.modelNumber);
                        const activeBooking = activeBookings.find(
                            (b) => String(b.vehicle?.id) === String(v.id)
                        );
                        const bookingsCount = bookings.filter(
                            (b) => String(b.vehicle?.id) === String(v.id)
                        ).length;
                        return (
                            <div key={v.id} className="panel car">
                                <div
                                    className="car-visual"
                                    style={{
                                        background: `radial-gradient(120% 90% at 50% 10%, ${colorA}33 0%, rgba(12,12,14,0.96) 80%)`,
                                    }}
                                >
                                    <span className="car-id">ID #{String(v.id).padStart(2, '0')}</span>
                                    <VehicleBadge availability={v.availability} />
                                    <CarIllustration seed={v.modelNumber} />
                                </div>
                                <div className="car-body">
                                    <div className="car-head-row">
                                        <div>
                                            <div className="car-title">{v.modelNumber}</div>
                                            <div className="car-paint">
                                                <span
                                                    className="paint-dot"
                                                    style={{ background: colorA }}
                                                />
                                                {activeBooking
                                                    ? `Клиент: ${activeBooking.user?.name || '—'}`
                                                    : 'Доступен к аренде'}
                                            </div>
                                        </div>
                                        <LicensePlate number={v.registrationNumber} />
                                    </div>
                                    <div className="car-specs">
                                        <div className="spec-pill">
                                            <span className="mono-xs">ID</span>
                                            <strong>#{v.id}</strong>
                                        </div>
                                        <div className="spec-pill">
                                            <span className="mono-xs">СТАТУС</span>
                                            <strong>{v.availability}</strong>
                                        </div>
                                        <div className="spec-pill">
                                            <span className="mono-xs">АРЕНД</span>
                                            <strong>{bookingsCount} шт.</strong>
                                        </div>
                                    </div>
                                    <div className="car-actions">
                                        {v.availability === 'AVAILABLE' ? (
                                            <button
                                                className="btn btn-primary btn-sm"
                                                onClick={() => onNewBooking(v.id)}
                                            >
                                                <Icon name="key" /> Забронировать
                                            </button>
                                        ) : (
                                            <button className="btn btn-sm" disabled>
                                                <Icon name="ban" /> В прокате
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="panel" style={{ gridColumn: '1 / -1' }}>
                        <EmptyState
                            title="В автопарке пока нет машин"
                            text="Перейдите в раздел «Автопарк» и добавьте первый автомобиль"
                            icon="car"
                        />
                    </div>
                )}
            </div>

            {/* Bottom Split: Recent Contracts + Why DRIVEON */}
            <div className="grid-2">
                <div className="panel">
                    <div className="panel-header">
                        <div>
                            <div className="mono-xs">LIVE RESERVATIONS</div>
                            <h3>Последние бронирования</h3>
                        </div>
                        <button className="btn btn-sm" onClick={() => onNavigate('bookings')}>
                            Открыть журнал
                        </button>
                    </div>
                    {recentBookings.length ? (
                        <div className="mini-list">
                            {recentBookings.map((b) => (
                                <div key={b.id} className="mini-item">
                                    <Avatar name={b.user?.name || '?'} />
                                    <div className="grow">
                                        <div className="title">
                                            {b.user?.name || 'Клиент'} ·{' '}
                                            <span className="accent-text">
                                                {b.vehicle?.modelNumber || ''}
                                            </span>
                                        </div>
                                        <div className="sub">
                                            {fmtDate(b.bookingDate)} → {fmtDate(b.timing)}
                                        </div>
                                    </div>
                                    <BookingStatusBadge status={b.status} />
                                    <div className="amount">{money(b.amount)}</div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            title="Бронирований пока нет"
                            text="Используйте оранжевую панель выше для мгновенного бронирования"
                            icon="calendar"
                        />
                    )}
                </div>

                <div className="panel sixt-promo-card">
                    <div className="sixt-promo-badge">DRIVEON</div>
                    <h3>Премиальный сервис без компромиссов</h3>
                    <div className="sixt-perks">
                        <div className="sixt-perk">
                            <div className="sixt-perk-num">01</div>
                            <div>
                                <strong>Прозрачный авансовый депозит 20%</strong>
                                <p>Автоматический расчёт депозита и итоговой суммы при бронировании.</p>
                            </div>
                        </div>
                        <div className="sixt-perk">
                            <div className="sixt-perk-num">02</div>
                            <div>
                                <strong>Персональные шофёры (WITH_DRIVER)</strong>
                                <p>Назначайте или меняйте водителя на активный заказ в один клик.</p>
                            </div>
                        </div>
                        <div className="sixt-perk">
                            <div className="sixt-perk-num">03</div>
                            <div>
                                <strong>Мгновенное освобождение авто</strong>
                                <p>При завершении или отмене контракта машина сразу возвращается в шоурум.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
