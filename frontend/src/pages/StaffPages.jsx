import { useState, useEffect, useCallback } from 'react';
import { API } from '../api/client';
import { Icon } from '../components/Icon';
import { PersonCell } from '../components/Badges';
import { EmptyState, ErrorBox, SearchInput } from '../components/Common';
import { ConfirmModal, Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { isValidEmail, matchesQuery } from '../utils/format';

function ContactModal({
    item,
    titleNew,
    titleEdit,
    nameMax,
    emailMax,
    apiGroup,
    onClose,
    onSaved,
}) {
    const toast = useToast();
    const [name, setName] = useState(item?.name || '');
    const [email, setEmail] = useState(item?.email || '');
    const [contactNumber, setContactNumber] = useState(item?.contactNumber || '');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedPhone = contactNumber.trim();

        if (!trimmedName || trimmedName.length > nameMax) {
            toast('error', 'Проверьте форму', `Имя обязательно и должно быть до ${nameMax} символов`);
            return;
        }
        if (!trimmedEmail || trimmedEmail.length > emailMax || !isValidEmail(trimmedEmail)) {
            toast('error', 'Проверьте форму', `Укажите корректный email до ${emailMax} символов`);
            return;
        }
        if (!trimmedPhone || trimmedPhone.length > 12) {
            toast('error', 'Проверьте форму', 'Телефон обязателен и должен быть до 12 символов');
            return;
        }

        setSaving(true);
        try {
            if (item) {
                await apiGroup.update(item.id, {
                    name: trimmedName,
                    email: trimmedEmail,
                    contactNumber: trimmedPhone,
                });
                toast('success', 'Изменения сохранены', trimmedName);
            } else {
                await apiGroup.create({
                    name: trimmedName,
                    email: trimmedEmail,
                    contactNumber: trimmedPhone,
                });
                toast('success', 'Запись добавлена', trimmedName);
            }
            onSaved();
            onClose();
        } catch (err) {
            toast('error', 'Не удалось сохранить', err.message);
            setSaving(false);
        }
    };

    return (
        <Modal title={item ? titleEdit : titleNew} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="modal-body">
                    <div className="field">
                        <label>
                            Имя <span className="req">*</span>
                        </label>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={nameMax}
                            placeholder="Мария Иванова"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="form-row">
                        <div className="field">
                            <label>
                                Email <span className="req">*</span>
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                maxLength={emailMax}
                                placeholder="maria@driveon.io"
                                required
                            />
                        </div>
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
                    </div>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>
                        Отмена
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? <span className="spinner" /> : item ? 'Сохранить' : 'Добавить'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

function PeopleContactPage({
    apiGroup,
    roleLabel,
    titleNew,
    titleEdit,
    emptyTitle,
    emptyText,
    emptyIcon,
    nameMax,
    emailMax,
    showDesignation,
    createRequest,
    refreshTick,
}) {
    const toast = useToast();
    const [items, setItems] = useState(null);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null);
    const [creating, setCreating] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const load = useCallback(() => {
        setError(null);
        apiGroup
            .list()
            .then(setItems)
            .catch((err) => setError(err.message));
    }, [apiGroup]);

    useEffect(() => {
        load();
    }, [load, refreshTick]);

    useEffect(() => {
        if (createRequest > 0) setCreating(true);
    }, [createRequest]);

    if (error) return <ErrorBox message={error} onRetry={load} />;
    if (!items) return <div className="skeleton" style={{ height: 420 }} />;

    const hasDesignation = showDesignation && items.some((i) => i.designation);

    const list = items
        .filter((i) =>
            matchesQuery(search, i.name, i.email, i.contactNumber, i.designation, i.id)
        )
        .sort((a, b) => a.id - b.id);

    return (
        <div className="page panel">
            <div className="panel-header">
                <h3>Всего: {items.length}</h3>
                <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Поиск по имени, email..."
                />
            </div>

            {list.length ? (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>{roleLabel}</th>
                                <th>Телефон</th>
                                {hasDesignation && <th>Должность</th>}
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {list.map((i) => (
                                <tr key={i.id}>
                                    <td className="id-cell">{i.id}</td>
                                    <td>
                                        <PersonCell name={i.name} subtitle={i.email} />
                                    </td>
                                    <td>{i.contactNumber}</td>
                                    {hasDesignation && (
                                        <td>
                                            {i.designation ? (
                                                <span className="badge badge-violet">
                                                    {i.designation}
                                                </span>
                                            ) : (
                                                <span className="muted">—</span>
                                            )}
                                        </td>
                                    )}
                                    <td>
                                        <div className="actions">
                                            <button
                                                className="btn btn-icon"
                                                title="Редактировать"
                                                onClick={() => setEditing(i)}
                                            >
                                                <Icon name="edit" />
                                            </button>
                                            <button
                                                className="btn btn-icon btn-danger"
                                                title="Удалить"
                                                onClick={() => setDeleting(i)}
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
                    title={items.length ? 'Ничего не найдено' : emptyTitle}
                    text={items.length ? 'Измените запрос поиска' : emptyText}
                    icon={emptyIcon}
                />
            )}

            {(creating || editing) && (
                <ContactModal
                    item={editing}
                    titleNew={titleNew}
                    titleEdit={titleEdit}
                    nameMax={nameMax}
                    emailMax={emailMax}
                    apiGroup={apiGroup}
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
                    message={`${roleLabel} ${deleting.name} будет удалён без возможности восстановления.`}
                    confirmText="Удалить"
                    onClose={() => setDeleting(null)}
                    onConfirm={async () => {
                        try {
                            await apiGroup.remove(deleting.id);
                            toast('success', 'Запись удалена');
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

export function EmployeesPage(props) {
    return (
        <PeopleContactPage
            apiGroup={API.employees}
            roleLabel="Сотрудник"
            titleNew="Новый сотрудник"
            titleEdit="Редактировать сотрудника"
            emptyTitle="Сотрудников пока нет"
            emptyText="Добавьте первого сотрудника"
            emptyIcon="briefcase"
            nameMax={40}
            emailMax={40}
            showDesignation={true}
            {...props}
        />
    );
}

export function AdminsPage(props) {
    return (
        <PeopleContactPage
            apiGroup={API.admins}
            roleLabel="Администратор"
            titleNew="Новый администратор"
            titleEdit="Редактировать администратора"
            emptyTitle="Администраторов пока нет"
            emptyText="Добавьте первого администратора"
            emptyIcon="shield"
            nameMax={20}
            emailMax={50}
            showDesignation={false}
            {...props}
        />
    );
}
