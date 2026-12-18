import { useState, useEffect, useCallback } from 'react';
import { API } from '../api/client';
import { Icon } from '../components/Icon';
import { LicensePlate, VehicleBadge } from '../components/Badges';
import { CarIllustration } from '../components/CarIllustration';
import { EmptyState, ErrorBox, SearchInput } from '../components/Common';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { colorsFor, matchesQuery } from '../utils/format';

function VehicleModal({ vehicle, onClose, onSaved }) {
    const toast = useToast();
    const [modelNumber, setModelNumber] = useState(vehicle?.modelNumber || '');
    const [registrationNumber, setRegistrationNumber] = useState(vehicle?.registrationNumber || '');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedModel = modelNumber.trim();
        const trimmedReg = registrationNumber.trim();
        if (!trimmedModel || !trimmedReg) {
            toast('error', 'Проверьте форму', 'Марка/модель и гос. номер не могут быть пустыми');
            return;
        }
        setSaving(true);
        try {
            if (vehicle) {
                await API.vehicles.update(vehicle.id, {
                    modelNumber: trimmedModel,
                    registrationNumber: trimmedReg,
                });
                toast('success', 'Автомобиль обновлён', trimmedModel);
            } else {
                await API.vehicles.create({
                    modelNumber: trimmedModel,
                    registrationNumber: trimmedReg,
                });
                toast('success', 'Автомобиль поставлен в шоурум', trimmedModel);
            }
            onSaved();
            onClose();
        } catch (err) {
            toast('error', 'Не удалось сохранить', err.message);
            setSaving(false);
        }
    };

    return (
        <Modal
            title={vehicle ? 'Редактировать автомобиль' : 'Добавить автомобиль в парк'}
            onClose={onClose}
        >
            <form onSubmit={handleSubmit}>
                <div className="modal-body">
                    <div className="field">
                        <label>
                            Марка и модель <span className="req">*</span>
                        </label>
                        <input
                            value={modelNumber}
                            onChange={(e) => setModelNumber(e.target.value)}
                            placeholder="Porsche 911 Carrera S"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="field">
                        <label>
                            Государственный номер <span className="req">*</span>
                        </label>
                        <input
                            value={registrationNumber}
                            onChange={(e) => setRegistrationNumber(e.target.value)}
                            placeholder="A 911 AA 777"
                            required
                        />
                    </div>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>
                        Отмена
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? <span className="spinner" /> : vehicle ? 'Сохранить' : 'Поставить в парк'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export function VehiclesPage({ onRentVehicle, createRequest, refreshTick }) {
    const toast = useToast();
    const [vehicles, setVehicles] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('ALL');
    const [editing, setEditing] = useState(null);
    const [creating, setCreating] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const load = useCallback(() => {
        setError(null);
        Promise.all([
            API.vehicles.list(),
            API.bookings.list().catch(() => []),
            API.drivers.list().catch(() => []),
        ])
            .then(([v, b, d]) => {
                setVehicles(v || []);
                setBookings(Array.isArray(b) ? b : []);
                setDrivers(Array.isArray(d) ? d : []);
            })
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        load();
    }, [load, refreshTick]);

    useEffect(() => {
        if (createRequest > 0) setCreating(true);
    }, [createRequest]);

    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!vehicles) {
        return (
            <div className="cars">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="skeleton" style={{ height: 320 }} />
                ))}
            </div>
        );
    }

    const list = vehicles
        .filter((v) => filter === 'ALL' || v.availability === filter)
        .filter((v) => matchesQuery(search, v.modelNumber, v.registrationNumber, v.id))
        .sort((a, b) => a.id - b.id);

    return (
        <div className="page">
            <div className="toolbar" style={{ marginBottom: 22 }}>
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Поиск по марке, модели или гос. номеру..."
                />
                <div className="tabs">
                    {[
                        ['ALL', `Весь парк (${vehicles.length})`],
                        [
                            'AVAILABLE',
                            `В наличии (${vehicles.filter((v) => v.availability === 'AVAILABLE').length})`,
                        ],
                        [
                            'NON_AVAILABLE',
                            `На выезде (${vehicles.filter((v) => v.availability !== 'AVAILABLE').length})`,
                        ],
                    ].map(([k, label]) => (
                        <button
                            key={k}
                            className={`tab ${filter === k ? 'active' : ''}`}
                            onClick={() => setFilter(k)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="cars">
                {list.length ? (
                    list.map((v) => {
                        const [colorA] = colorsFor(v.modelNumber);
                        const vehicleBookings = bookings.filter(
                            (b) => String(b.vehicle?.id) === String(v.id)
                        );
                        const activeBooking = vehicleBookings.find((b) => b.status === 'ACTIVE');
                        const assignedDriver =
                            activeBooking?.driver ||
                            drivers.find((d) => String(d.vehicle?.id) === String(v.id));
                        return (
                            <div key={v.id} className="panel car">
                                <div
                                    className="car-visual"
                                    style={{
                                        background: `radial-gradient(120% 90% at 50% 10%, ${colorA}2e 0%, rgba(12,15,22,0.95) 80%)`,
                                    }}
                                >
                                    <span className="car-id">
                                        ID #{String(v.id).padStart(2, '0')}
                                    </span>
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
                                                    : 'Готов к выезду'}
                                            </div>
                                        </div>
                                        <LicensePlate number={v.registrationNumber} />
                                    </div>

                                    <div className="car-specs">
                                        <div className="spec-pill">
                                            <span className="mono-xs">СТАТУС БД</span>
                                            <strong>{v.availability}</strong>
                                        </div>
                                        <div className="spec-pill">
                                            <span className="mono-xs">ШОФЁР</span>
                                            <strong>{assignedDriver ? assignedDriver.name : '—'}</strong>
                                        </div>
                                        <div className="spec-pill">
                                            <span className="mono-xs">БРОНЕЙ</span>
                                            <strong>{vehicleBookings.length}</strong>
                                        </div>
                                    </div>

                                    <div className="car-actions">
                                        {v.availability === 'AVAILABLE' ? (
                                            <button
                                                className="btn btn-primary btn-sm"
                                                onClick={() => onRentVehicle(v.id)}
                                            >
                                                <Icon name="key" /> Оформить выезд
                                            </button>
                                        ) : (
                                            <button className="btn btn-sm" disabled>
                                                <Icon name="ban" /> В прокате
                                            </button>
                                        )}
                                        <button
                                            className="btn btn-icon"
                                            title="Редактировать"
                                            onClick={() => setEditing(v)}
                                        >
                                            <Icon name="edit" />
                                        </button>
                                        <button
                                            className="btn btn-icon btn-danger"
                                            title="Списать из парка"
                                            onClick={() => setDeleting(v)}
                                        >
                                            <Icon name="trash" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="panel" style={{ gridColumn: '1 / -1' }}>
                        <EmptyState
                            title={vehicles.length ? 'Автомобили не найдены' : 'Шоурум пуст'}
                            text={
                                vehicles.length
                                    ? 'Измените параметры поиска или фильтр'
                                    : 'Поставьте первый автомобиль в автопарк'
                            }
                            icon="car"
                        />
                    </div>
                )}
            </div>

            {(creating || editing) && (
                <VehicleModal
                    vehicle={editing}
                    onClose={() => {
                        setCreating(false);
                        setEditing(null);
                    }}
                    onSaved={load}
                />
            )}

            {deleting && (
                <ConfirmModal
                    title="Списать автомобиль из парка?"
                    message={`Автомобиль ${deleting.modelNumber} (${deleting.registrationNumber}) будет удалён из базы автопарка.`}
                    confirmText="Удалить"
                    onClose={() => setDeleting(null)}
                    onConfirm={async () => {
                        try {
                            await API.vehicles.remove(deleting.id);
                            toast('success', 'Автомобиль удалён');
                            load();
                        } catch (err) {
                            toast('error', 'Не удалось удалить', err.message);
                            throw err;
                        }
                    }}
                />
            )}
        </div>
    );
}
