import { useState, useEffect, useCallback } from 'react';
import { API } from '../api/client';
import { Icon } from '../components/Icon';
import {
    BookingStatusBadge,
    DriverOptionBadge,
    PersonCell,
} from '../components/Badges';
import { EmptyState, ErrorBox, SearchInput } from '../components/Common';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { daysBetween, fmtDate, matchesQuery, money } from '../utils/format';

function AssignDriverModal({ booking, drivers, onClose, onSaved }) {
    const toast = useToast();
    const [driverId, setDriverId] = useState(
        booking.driver?.id ? String(booking.driver.id) : ''
    );
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!driverId) return;
        setSaving(true);
        try {
            await API.employees.assignDriver(driverId, booking.id);
            toast('success', 'Водитель назначен');
            onSaved();
            onClose();
        } catch (err) {
            toast('error', 'Не удалось назначить водителя', err.message);
            setSaving(false);
        }
    };

    return (
        <Modal title={`Назначить водителя · бронь #${booking.id}`} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="modal-body">
                    <div className="field">
                        <label>
                            Водитель <span className="req">*</span>
                        </label>
                        <select
                            value={driverId}
                            onChange={(e) => setDriverId(e.target.value)}
                            required
                        >
                            <option value="">Выберите водителя</option>
                            {drivers.map((d) => {
                                const isCurrent = booking.driver?.id === d.id;
                                const busy = d.vehicle && !isCurrent;
                                return (
                                    <option key={d.id} value={d.id} disabled={busy}>
                                        {d.name} (#{d.id})
                                        {isCurrent ? ' — текущий' : busy ? ' — занят' : ''}
                                    </option>
                                );
                            })}
                        </select>
                    </div>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>
                        Отмена
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={
                            saving ||
                            !driverId ||
                            driverId === String(booking.driver?.id || '')
                        }
                    >
                        {saving ? <span className="spinner" /> : 'Назначить'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export function BookingsPage({ refreshTick }) {
    const toast = useToast();
    const [bookings, setBookings] = useState(null);
    const [drivers, setDrivers] = useState([]);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [completing, setCompleting] = useState(null);
    const [cancelling, setCancelling] = useState(null);
    const [assigning, setAssigning] = useState(null);

    const load = useCallback(() => {
        setError(null);
        Promise.all([API.bookings.list(), API.drivers.list()])
            .then(([b, d]) => {
                setBookings(b);
                setDrivers(d);
            })
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        load();
    }, [load, refreshTick]);

    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!bookings) return <div className="skeleton" style={{ height: 420 }} />;

    const count = (s) =>
        s === 'ALL' ? bookings.length : bookings.filter((b) => b.status === s).length;

    const list = bookings
        .filter((b) => filter === 'ALL' || b.status === filter)
        .filter((b) =>
            matchesQuery(
                search,
                b.id,
                b.user?.name,
                b.vehicle?.modelNumber,
                b.vehicle?.registrationNumber,
                b.driver?.name
            )
        )
        .sort((a, b) => b.id - a.id);

    return (
        <div className="page panel">
            <div className="panel-header">
                <div className="tabs">
                    {[
                        ['ALL', 'Все'],
                        ['ACTIVE', 'Активные'],
                        ['COMPLETED', 'Завершённые'],
                        ['CANCELLED', 'Отменённые'],
                    ].map(([k, label]) => (
                        <button
                            key={k}
                            className={`tab ${filter === k ? 'active' : ''}`}
                            onClick={() => setFilter(k)}
                        >
                            {label} · {count(k)}
                        </button>
                    ))}
                </div>
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Поиск по клиенту, авто..."
                />
            </div>

            {list.length ? (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Клиент</th>
                                <th>Автомобиль</th>
                                <th>Период</th>
                                <th>Тип</th>
                                <th>Сумма</th>
                                <th>Статус</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {list.map((b) => {
                                const days = daysBetween(b.bookingDate, b.timing);
                                return (
                                    <tr key={b.id}>
                                        <td className="id-cell">{b.id}</td>
                                        <td>
                                            {b.user ? (
                                                <PersonCell
                                                    name={b.user.name}
                                                    subtitle={b.user.email}
                                                />
                                            ) : (
                                                <span className="muted">—</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="person-name">
                                                {b.vehicle?.modelNumber || '—'}
                                            </div>
                                            <div className="person-sub">
                                                {b.vehicle?.registrationNumber || ''}
                                            </div>
                                        </td>
                                        <td className="nowrap">
                                            <div>
                                                {fmtDate(b.bookingDate)} → {fmtDate(b.timing)}
                                            </div>
                                            <div className="person-sub">{days} дн.</div>
                                        </td>
                                        <td>
                                            <DriverOptionBadge option={b.driverOption} />
                                            {b.driverOption === 'WITH_DRIVER' && (
                                                <div
                                                    className="person-sub"
                                                    style={{ marginTop: 4 }}
                                                >
                                                    {b.driver
                                                        ? b.driver.name
                                                        : 'Водитель не назначен'}
                                                </div>
                                            )}
                                        </td>
                                        <td className="nowrap">
                                            <div className="amount">{money(b.amount)}</div>
                                            <div className="person-sub">
                                                Депозит {money(b.advanceDeposit)}
                                            </div>
                                        </td>
                                        <td>
                                            <BookingStatusBadge status={b.status} />
                                        </td>
                                        <td>
                                            {b.status === 'ACTIVE' && (
                                                <div className="actions">
                                                    {b.driverOption === 'WITH_DRIVER' && (
                                                        <button
                                                            className="btn btn-icon"
                                                            title="Назначить водителя"
                                                            onClick={() => setAssigning(b)}
                                                        >
                                                            <Icon name="steering" />
                                                        </button>
                                                    )}
                                                    <button
                                                        className="btn btn-sm btn-success"
                                                        onClick={() => setCompleting(b)}
                                                    >
                                                        <Icon name="check" /> Завершить
                                                    </button>
                                                    <button
                                                        className="btn btn-sm btn-danger"
                                                        onClick={() => setCancelling(b)}
                                                    >
                                                        <Icon name="x" /> Отменить
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    title={bookings.length ? 'Ничего не найдено' : 'Бронирований пока нет'}
                    text={
                        bookings.length
                            ? 'Попробуйте изменить фильтр'
                            : 'Нажмите «Новая аренда», чтобы создать первое'
                    }
                    icon="calendar"
                />
            )}

            {completing && (
                <ConfirmModal
                    title="Завершить аренду?"
                    message={`Бронирование #${completing.id} будет завершено, автомобиль снова станет доступен.`}
                    confirmText="Завершить"
                    danger={false}
                    onClose={() => setCompleting(null)}
                    onConfirm={async () => {
                        try {
                            await API.bookings.complete(completing.id);
                            toast('success', 'Аренда завершена');
                            load();
                        } catch (err) {
                            toast('error', 'Ошибка', err.message);
                            throw err;
                        }
                    }}
                />
            )}

            {cancelling && (
                <ConfirmModal
                    title="Отменить бронирование?"
                    message={`Бронирование #${cancelling.id} будет отменено.`}
                    confirmText="Отменить бронь"
                    onClose={() => setCancelling(null)}
                    onConfirm={async () => {
                        try {
                            await API.bookings.cancel(cancelling.id);
                            toast('success', 'Бронирование отменено');
                            load();
                        } catch (err) {
                            toast('error', 'Ошибка', err.message);
                            throw err;
                        }
                    }}
                />
            )}

            {assigning && (
                <AssignDriverModal
                    booking={assigning}
                    drivers={drivers}
                    onClose={() => setAssigning(null)}
                    onSaved={load}
                />
            )}
        </div>
    );
}
