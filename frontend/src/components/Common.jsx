import { Icon } from './Icon';

export function EmptyState({ title, text, icon = 'inbox' }) {
    return (
        <div className="empty">
            <Icon name={icon} />
            <h4>{title}</h4>
            <p>{text}</p>
        </div>
    );
}

export function ErrorBox({ message, onRetry }) {
    return (
        <div className="error-box page">
            <h4>Не удалось загрузить данные</h4>
            <p>{message}</p>
            <button className="btn" onClick={onRetry}>
                <Icon name="refresh" /> Повторить
            </button>
        </div>
    );
}

export function SearchInput({ value, onChange, placeholder }) {
    return (
        <div className="search">
            <Icon name="search" />
            <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
            />
        </div>
    );
}
