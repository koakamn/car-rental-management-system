import { useState, useEffect, useCallback } from 'react';
import { API } from '../api/client';
import { Icon } from '../components/Icon';
import { PersonCell, UserStatusBadge } from '../components/Badges';
import { EmptyState, ErrorBox, SearchInput } from '../components/Common';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import {
    fmtDate,
    isAtLeast18,
    isValidEmail,
    matchesQuery,
    maxDobFor18ISO,
} from '../utils/format';

function UserModal({ user, onClose, onSaved }) {
    const toast = useToast();
    const maxDob = maxDobFor18ISO();
    const [name, setName] = useState(user?.name || '');
    const [contactNumber, setContactNumber] = useState(user?.contactNumber || '');
    const [email, setEmail] = useState(user?.email || '');
    const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || '');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedPhone = contactNumber.trim();
        const trimmedEmail = email.trim();

        if (!trimmedName || trimmedName.length > 20) {
            toast('error', 'Проверьте форму', 'Имя обязательно и должно быть до 20 символов');
            return;
        }
        if (!trimmedPhone || trimmedPhone.length > 12) {
            toast('error', 'Проверьте форму', 'Телефон обязателен и должен быть до 12 символов');
            return;
        }
        if (!trimmedEmail || trimmedEmail.length > 50 || !isValidEmail(trimmedEmail)) {
            toast('error', 'Проверьте форму', 'Укажите корректный email до 50 символов');
            return;
        }
        if (!user && !isAtLeast18(dateOfBirth)) {
            toast('error', 'Проверьте форму', 'Клиенту должно быть не меньше 18 лет');
            return;
        }

        setSaving(true);
        try {
            if (user) {
                await API.users.update(user.id, {
                    name: trimmedName,
                    contactNumber: trimmedPhone,
                    email: trimmedEmail,
                });
                toast('success', 'Клиент обновлён', trimmedName);
            } else {
                await API.users.create({
                    name: trimmedName,
                    contactNumber: trimmedPhone,
                    email: trimmedEmail,
                    dateOfBirth,
                });
                toast('success', 'Клиент добавлен', trimmedName);
            }
            onSaved();
            onClose();
        } catch (err) {
            toast('error', 'Не удалось сохранить', err.message);
            setSaving(false);
        }
    };

    return (
        <Modal title={user ? 'Редактировать клиента' : 'Новый клиент'} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="modal-body">
                    <div className="field">
                        <label>
                            Имя <span className="req">*</span>
                        </label>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={20}
                            placeholder="Иван Петров"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="form-row">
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
                        <div className="field">
                            <label>
                                Email <span className="req">*</span>
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                maxLength={50}
                                placeholder="ivan@mail.ru"
                                required
                            />
                        </div>
                    </div>
                    {!user && (
                        <div className="field">
                            <label>
                                Дата рождения <span className="req">*</span>
                            </label>
                            <input
                                type="date"
                                max={maxDob}
                                value={dateOfBirth}
                                onChange={(e) => setDateOfBirth(e.target.value)}
                                required
                            />
                            <div className="hint">Клиенту должно быть не меньше 18 лет</div>
                        </div>
                    )}
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>
                        Отмена
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? <span className="spinner" /> : user ? 'Сохранить' : 'Добавить'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export function UsersPage({ createRequest, refreshTick }) {
    const [users, setUsers] = useState(null);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null);
    const [creating, setCreating] = useState(false);

    const load = useCallback(() => {
        setError(null);
        API.users
            .list()
            .then(setUsers)
            .catch((err) => setError(err.message));
    }, []);

    useEffect(() => {
        load();
    }, [load, refreshTick]);

    useEffect(() => {
        if (createRequest > 0) setCreating(true);
    }, [createRequest]);

    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!users) return <div className="skeleton" style={{ height: 420 }} />;

    const list = users
        .filter((u) => matchesQuery(search, u.name, u.email, u.contactNumber, u.id))
        .sort((a, b) => a.id - b.id);

    return (
        <div className="page panel">
            <div className="panel-header">
                <h3>Всего: {users.length}</h3>
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Поиск по имени, email, телефону..."
                />
            </div>

            {list.length ? (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Клиент</th>
                                <th>Телефон</th>
                                <th>Дата рождения</th>
                                <th>Статус</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {list.map((u) => (
                                <tr key={u.id}>
                                    <td className="id-cell">{u.id}</td>
                                    <td>
                                        <PersonCell name={u.name} subtitle={u.email} />
                                    </td>
                                    <td>{u.contactNumber}</td>
                                    <td className="nowrap">{fmtDate(u.dateOfBirth)}</td>
                                    <td>
                                        <UserStatusBadge status={u.userStatus} />
                                    </td>
                                    <td>
                                        <div className="actions">
                                            <button
                                                className="btn btn-icon"
                                                title="Редактировать"
                                                onClick={() => setEditing(u)}
                                            >
                                                <Icon name="edit" />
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
                    title={users.length ? 'Ничего не найдено' : 'Клиентов пока нет'}
                    text={users.length ? 'Измените запрос поиска' : 'Добавьте первого клиента'}
                    icon="users"
                />
            )}

            {(creating || editing) && (
                <UserModal
                    user={editing}
                    onClose={() => {
                        setCreating(false);
                        setEditing(null);
                    }}
                    onSaved={load}
                />
            )}
        </div>
    );
}
