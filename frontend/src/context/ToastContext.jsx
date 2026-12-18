import { createContext, useContext, useState, useCallback } from 'react';
import { Icon } from '../components/Icon';

const ToastContext = createContext(null);

let nextId = 1;

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const toast = useCallback((type, title, message = '') => {
        const id = nextId++;
        setToasts((prev) => [...prev, { id, type, title, message }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, type === 'error' ? 5500 : 3200);
    }, []);

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div className="toasts">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast ${t.type}`}>
                        <Icon
                            name={t.type === 'success' ? 'checkCircle' : 'alert'}
                            className="toast-icon"
                        />
                        <div>
                            <div className="toast-title">{t.title}</div>
                            {t.message && <div className="toast-msg">{t.message}</div>}
                        </div>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    return useContext(ToastContext);
}
