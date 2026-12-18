import { useEffect, useState } from 'react';
import { Icon } from './Icon';

export function Modal({ title, onClose, children, footer }) {
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div
            className="modal-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="modal" role="dialog" aria-modal="true">
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button className="btn btn-icon" onClick={onClose} aria-label="Закрыть">
                        <Icon name="x" />
                    </button>
                </div>
                {children}
                {footer}
            </div>
        </div>
    );
}

export function ConfirmModal({
    title,
    message,
    confirmText = 'Подтвердить',
    danger = true,
    onConfirm,
    onClose,
}) {
    const [loading, setLoading] = useState(false);

    const handleConfirm = async () => {
        setLoading(true);
        try {
            await onConfirm();
            onClose();
        } catch {
            setLoading(false);
        }
    };

    return (
        <Modal
            title={title}
            onClose={onClose}
            footer={
                <div className="modal-footer">
                    <button className="btn" onClick={onClose} disabled={loading}>
                        Отмена
                    </button>
                    <button
                        className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
                        onClick={handleConfirm}
                        disabled={loading}
                    >
                        {loading ? <span className="spinner" /> : confirmText}
                    </button>
                </div>
            }
        >
            <div className="modal-body">
                <p className="modal-text">{message}</p>
            </div>
        </Modal>
    );
}
