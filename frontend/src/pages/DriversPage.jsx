import { useState, useEffect, useCallback } from 'react';
import { API } from '../api/client';
import { Icon } from '../components/Icon';
import { PersonCell } from '../components/Badges';
import { EmptyState, ErrorBox, SearchInput } from '../components/Common';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { matchesQuery, parsePositiveInt } from '../utils/format';

function DriverModal({ driver, onClose, onSaved }) {
    const toast = useToast();
    const [name, setName] = useState(driver?.name || '');
    const [contactNumber, setContactNumber] = useState(driver?.contactNumber || '');
    const [age, setAge] = useState(driver?.age ? String(driver.age) : '');
    const [residence, setResidence] = useState(driver?.residence || '');
    const [driverLicenseNumber, setDriverLicenseNumber] = useState(
        driver?.driverLicenseNumber || ''
    );
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedPhone = contactNumber.trim();
        const trimmedResidence = residence.trim();
        const trimmedLicense = driverLicenseNumber.trim();

        if (!trimmedPhone || trimmedPhone.length > 12) {
            toast('error', 'Проверьте форму', 'Телефон обязателен и должен быть до 12 символов');
            return;
        }
        if (!trimmedResidence) {
            toast('error', 'Проверьте форму', 'Укажите город проживания');
            return;
        }
        if (!trimmedLicense) {
            toast('error', 'Проверьте форму', 'Укажите номер водительских прав');
            return;
        }

        if (!driver) {
            if (!trimmedName || trimmedName.length > 20) {
                toast('error', 'Проверьте форму', 'Имя обязательно и должно быть до 20 символов');
                return;
            }
            const parsedAge = parsePositiveInt(age);
            if (!parsedAge || parsedAge < 18) {
                toast('error', 'Проверьте форму', 'Возраст водителя должен быть не меньше 18 лет');
                return;
            }
        }

        setSaving(true);
        try {
            if (driver) {
                await API.drivers.update(driver.id, {
                    contactNumber: trimmedPhone,
                    residence: trimmedResidence,
                    driverLicenseNumber: trimmedLicense,
                });
                toast('success', 'Водитель обновлён');
            } else {
                await API.drivers.create({
                    name: trimmedName,
                    contactNumber: trimmedPhone,
                    age: parsePositiveInt(age),
                    residence: trimmedResidence,
                    driverLicenseNumber: trimmedLicense,
                });
                toast('success', 'Водитель добавлен');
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
            title={driver ? `Редактировать: ${driver.name}` : 'Новый водитель'}
            onClose={onClose}
        >
            <form onSubmit={handleSubmit}>
                <div className="modal-body">
                    {!driver && (
                        <div className="field">
                            <label>
                                Имя <span className="req">*</span>
                            </label>
                            <input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                maxLength={20}
                                placeholder="Алексей Смирнов"
                                required
                                autoFocus
                            />
                        </div>
                    )}
                    <div className={driver ? '' : 'form-row'}>
                        <div className="field">
                            <label>
                                Телефон <span className="req">*</span>
                            </label>
                            <input
                                value={contactNumber}
                                onChange={(e) => setContactNumber(e.target.value)}
                                maxLength={12}
                                placeholder="+79991234567"
                                required
                            />
                        </div>
                        {!driver && (
                            <div className="field">
                                <label>
                                    Возраст <span className="req">*</span>
                                </label>
                                <input
                                    type="number"
                                    min="18"
                                    max="99"
                                    value={age}
                                    onChange={(e) => setAge(e.target.value)}
                                    placeholder="30"
                                    required
                                />
                            </div>
                        )}
                    </div>
                    <div className={driver ? '' : 'form-row'}>
                        <div className="field">
                            <label>
                                Город проживания <span className="req">*</span>
                            </label>
                            <input
                                value={residence}
                                onChange={(e) => setResidence(e.target.value)}
                                placeholder="Москва"
                                required
                            />
                        </div>
                        <div className="field">
                            <label>
                                Номер прав <span className="req">*</span>
                            </label>
                            <input
                                value={driverLicenseNumber}
                                onChange={(e) => setDriverLicenseNumber(e.target.value)}
                                placeholder="77 12 345678"
                                required
                            />
                        </div>
                    </div>
                    {driver && (
                        <div className="hint">
                            {driver.name}, {driver.age} лет · API позволяет редактировать телефон,
                            город и номер прав
                        </div>
                    )}
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>
                        Отмена
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? <span className="spinner" /> : driver ? 'Сохранить' : 'Добавить'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export function DriversPage({ createRequest, refreshTick }) {
    const toast = useToast();
    const [drivers, setDrivers] = useState(null);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null);
    const [creating, setCreating] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const load = useCallback(() => {
        setError(null);
        API.drivers
            .list()
            .then(setDrivers)
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        load();
    }, [load, refreshTick]);

    useEffect(() => {
        if (createRequest > 0) setCreating(true);
    }, [createRequest]);

    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!drivers) return <div className="skeleton" style={{ height: 420 }} />;

    const list = drivers
        .filter((d) =>
            matchesQuery(
                search,
                d.name,
                d.contactNumber,
                d.driverLicenseNumber,
                d.residence,
                d.id
            )
        )
        .sort((a, b) => a.id - b.id);

    return (
        <div className="page panel">
            <div className="panel-header">
                <h3>Всего: {drivers.length}</h3>
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Поиск по имени, правам, городу..."
                />
            </div>

            {list.length ? (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Водитель</th>
                                <th>Телефон</th>
                                <th>Права</th>
                                <th>Город</th>
                                <th>Статус</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {list.map((d) => (
                                <tr key={d.id}>
                                    <td className="id-cell">{d.id}</td>
                                    <td>
                                        <PersonCell name={d.name} subtitle={`${d.age} лет`} />
                                    </td>
                                    <td>{d.contactNumber}</td>
                                    <td>
                                        <span className="plate">{d.driverLicenseNumber}</span>
                                    </td>
                                    <td>{d.residence || '—'}</td>
                                    <td>
                                        {d.vehicle ? (
                                            <span className="badge badge-amber">Занят</span>
                                        ) : (
                                            <span className="badge badge-green">Свободен</span>
                                        )}
                                        {d.vehicle && (
                                            <div className="person-sub" style={{ marginTop: 4 }}>
                                                {d.vehicle.modelNumber}
                                            </div>
                                        )}
                                    </td>
                                    <td>
                                        <div className="actions">
                                            <button
                                                className="btn btn-icon"
                                                title="Редактировать"
                                                onClick={() => setEditing(d)}
                                            >
                                                <Icon name="edit" />
                                            </button>
                                            <button
                                                className="btn btn-icon btn-danger"
                                                title="Удалить"
                                                onClick={() => setDeleting(d)}
                                            >
                                                <Icon name="trash" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <EmptyState
                    title={drivers.length ? 'Ничего не найдено' : 'Водителей пока нет'}
                    text={drivers.length ? 'Измените запрос поиска' : 'Добавьте первого водителя'}
                    icon="steering"
                />
            )}

            {(creating || editing) && (
                <DriverModal
                    driver={editing}
                    onClose={() => {
                        setCreating(false);
                        setEditing(null);
                    }}
                    onSaved={load}
                />
            )}

            {deleting && (
                <ConfirmModal
                    title={`Удалить: ${deleting.name}?`}
                    message={`Водитель ${deleting.name} будет удалён без возможности восстановления.`}
                    confirmText="Удалить"
                    onClose={() => setDeleting(null)}
                    onConfirm={async () => {
                        try {
                            await API.drivers.remove(deleting.id);
                            toast('success', 'Водитель удалён');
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
