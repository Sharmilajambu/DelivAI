import { useState, useCallback } from 'react';

let toastId = 0;

export function useToast() {
    const [toasts, setToasts] = useState([]);

    const show = useCallback((message, type = 'info', duration = 3500) => {
        const id = ++toastId;
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, duration);
    }, []);

    return { toasts, show };
}

export function ToastContainer({ toasts }) {
    return (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {toasts.map(t => (
                <div key={t.id} className={`toast toast-${t.type}`}>
                    <span>
                        {t.type === 'success' ? '✓' : t.type === 'error' ? '✗' : 'ℹ'}
                    </span>
                    {t.message}
                </div>
            ))}
        </div>
    );
}