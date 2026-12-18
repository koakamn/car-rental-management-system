import { useEffect, useState } from 'react';
import { API } from '../api/client';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { useToast } from '../context/ToastContext';
import {
    DRIVER_DAILY_RATE,
    addDaysISO,
    daysBetween,
    money,
    parsePositiveInt,
    todayISO,
} from '../utils/format';

export function BookingFormModal({ presetVehicleId = '', onClose, onSaved }) {
    const toast = useToast();
    const today = todayISO();

    const [loadingData, setLoadingData] = useState(true);
    const [saving, setSaving] = useState(false);
    const [users, setUsers] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [driverRate, setDriverRate] = useState(DRIVER_DAILY_RATE);
    const [serverDriverFee, setServerDriverFee] = useState(null);

    const [form, setForm] = useState({
        userId: '',
        vehicleId: presetVehicleId ? String(presetVehicleId) : '',
        bookingDate: today,
        timing: addDaysISO(today, 3),
        dailyPrice: '50',
        driverOption: 'SELF_DRIVE',
        driverId: '',
    });

    useEffect(() => {
        let active = true;
        Promise.all([
            API.users.list(),
            API.vehicles.list(),
            API.drivers.list(),
            API.drivers.fee(1).catch(() => DRIVER_DAILY_RATE),
        ])
            .then(([u, v, d, rate]) => {
                if (!active) return;
                const availVehicles = (v || []).filter((x) => x.availability === 'AVAILABLE');
                setUsers((u || []).filter((x) => x.userStatus === 'ACTIVE'));
                setVehicles(availVehicles);
                setDrivers((d || []).filter((x) => !x.vehicle));
                if (typeof rate === 'number' && rate >= 0) {
                    setDriverRate(rate);
                }
                if (
                    presetVehicleId &&
                    !availVehicles.some((x) => String(x.id) === String(presetVehicleId))
                ) {
                    setForm((f) => ({ ...f, vehicleId: '' }));
                }
                setLoadingData(false);
            })
            .catch((err) => {
                if (!active) return;
                toast('error', 'Не удалось загрузить данные', err.message);
                onClose();
            });
        return () => {
            active = false;
        };
    }, [presetVehicleId, toast, onClose]);

    const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));

    const days = Math.max(0, daysBetween(form.bookingDate, form.timing));
    const withDriver = form.driverOption === 'WITH_DRIVER';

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

    const parsedDailyPrice = parsePositiveInt(form.dailyPrice);
    const base = days * (parsedDailyPrice || 0);
    const fee = withDriver
        ? serverDriverFee !== null
            ? serverDriverFee
            : days * driverRate
        : 0;
    const total = base + Math.trunc(fee);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.userId) {
            toast('error', 'Проверьте форму', 'Выберите клиента');
            return;
        }
        if (!form.vehicleId) {
            toast('error', 'Проверьте форму', 'Выберите автомобиль');
            return;
        }
        if (!form.bookingDate || form.bookingDate < today) {
            toast('error', 'Проверьте форму', 'Дата начала не может быть в прошлом');
            return;
        }
        if (days <= 0) {
            toast('error', 'Проверьте форму', 'Дата возврата должна быть позже даты начала');
            return;
        }
        if (!parsedDailyPrice) {
            toast('error', 'Проверьте форму', 'Цена за сутки должна быть целым числом не меньше 1');
            return;
        }
        if (withDriver && !form.driverId) {
            toast('error', 'Проверьте форму', 'Выберите водителя');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                userId: form.userId,
                vehicleId: form.vehicleId,
                bookingDate: form.bookingDate,
                timing: form.timing,
                dailyPrice: parsedDailyPrice,
                driverOption: form.driverOption,
            };
            if (withDriver) payload.driverId = form.driverId;
            await API.bookings.create(payload);
            toast('success', 'Аренда оформлена', `${days} дн. · ${money(total)}`);
            onSaved?.();
            onClose();
        } catch (err) {
            toast('error', 'Не удалось оформить аренду', err.message);
            setSaving(false);
        }
    };

    return (
        <Modal title="Новая аренда" onClose={onClose}>
            {loadingData ? (
                <div className="modal-body">
                    <div className="skeleton" style={{ height: 220 }} />
                </div>
            ) : (
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <div className="field">
                            <label>
                                Клиент <span className="req">*</span>
                            </label>
                            <select
                                value={form.userId}
                                onChange={(e) => update('userId', e.target.value)}
                                required
                            >
                                <option value="">
                                    {users.length ? 'Выберите клиента' : 'Нет активных клиентов'}
                                </option>
                                {users.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name} · {u.email}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="field">
                            <label>
                                Автомобиль <span className="req">*</span>
                            </label>
                            <select
                                value={form.vehicleId}
                                onChange={(e) => update('vehicleId', e.target.value)}
                                required
                            >
                                <option value="">
                                    {vehicles.length
                                        ? 'Выберите автомобиль'
                                        : 'Нет свободных автомобилей'}
                                </option>
                                {vehicles.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.modelNumber} · {v.registrationNumber}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-row">
                            <div className="field">
                                <label>
                                    Дата начала <span className="req">*</span>
                                </label>
                                <input
                                    type="date"
                                    min={today}
                                    value={form.bookingDate}
                                    onChange={(e) => {
                                        const nextDate = e.target.value;
                                        setForm((f) => ({
                                            ...f,
                                            bookingDate: nextDate,
                                            timing:
                                                nextDate && f.timing <= nextDate
                                                    ? addDaysISO(nextDate, 1)
                                                    : f.timing,
                                        }));
                                    }}
                                    required
                                />
                            </div>
                            <div className="field">
                                <label>
                                    Дата возврата <span className="req">*</span>
                                </label>
                                <input
                                    type="date"
                                    min={addDaysISO(form.bookingDate || today, 1)}
                                    value={form.timing}
                                    onChange={(e) => update('timing', e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="field">
                            <label>
                                Цена за сутки, $ <span className="req">*</span>
                            </label>
                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={form.dailyPrice}
                                onChange={(e) => update('dailyPrice', e.target.value)}
                                required
                            />
                        </div>

                        <div className="field">
                            <label>Тип аренды</label>
                            <div className="segmented">
                                <label>
                                    <input
                                        type="radio"
                                        name="driverOption"
                                        value="SELF_DRIVE"
                                        checked={!withDriver}
                                        onChange={(e) => update('driverOption', e.target.value)}
                                    />
                                    <Icon name="key" /> Самостоятельно
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        name="driverOption"
                                        value="WITH_DRIVER"
                                        checked={withDriver}
                                        onChange={(e) => update('driverOption', e.target.value)}
                                    />
                                    <Icon name="steering" /> С водителем
                                </label>
                            </div>
                        </div>

                        {withDriver && (
                            <div className="field">
                                <label>
                                    Водитель <span className="req">*</span>
                                </label>
                                <select
                                    value={form.driverId}
                                    onChange={(e) => update('driverId', e.target.value)}
                                    required
                                >
                                    <option value="">
                                        {drivers.length
                                            ? 'Выберите водителя'
                                            : 'Нет свободных водителей'}
                                    </option>
                                    {drivers.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            {d.name} · {d.contactNumber}
                                        </option>
                                    ))}
                                </select>
                                <div className="hint">+ ${driverRate} за каждые сутки</div>
                            </div>
                        )}

                        <div className="price-box">
                            <div className="price-row">
                                <span>
                                    Аренда: {days} дн. × {money(parsedDailyPrice || 0)}
                                </span>
                                <span>{money(base)}</span>
                            </div>
                            {withDriver && (
                                <div className="price-row">
                                    <span>
                                        Водитель: {days} дн. × {money(driverRate)}
                                    </span>
                                    <span>{money(fee)}</span>
                                </div>
                            )}
                            <div className="price-row">
                                <span>Предоплата (20%)</span>
                                <span>{money(total * 0.2)}</span>
                            </div>
                            <div className="price-row total">
                                <span>Итого</span>
                                <span>{money(total)}</span>
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn" onClick={onClose} disabled={saving}>
                            Отмена
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? <span className="spinner" /> : 'Оформить'}
                        </button>
                    </div>
                </form>
            )}
        </Modal>
    );
}
