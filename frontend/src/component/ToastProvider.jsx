import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ToastContext from "../context/ToastContext";
import "./Toast.css";

export function ToastProvider({ children }) {
    const [toast, setToast] = useState(null);
    const nextToastId = useRef(0);

    const showToast = useCallback((message, type = "success") => {
        if (typeof message !== "string" || !message.trim()) return;

        nextToastId.current += 1;
        setToast({
            id: nextToastId.current,
            message: message.trim(),
            type: ["success", "error", "info"].includes(type) ? type : "success",
        });
    }, []);

    const dismissToast = useCallback(() => setToast(null), []);
    const contextValue = useMemo(() => ({ showToast }), [showToast]);

    useEffect(() => {
        if (!toast) return undefined;
        const timeout = window.setTimeout(dismissToast, 4000);
        return () => window.clearTimeout(timeout);
    }, [toast, dismissToast]);

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            {toast && (
                <div
                    className={`app-toast app-toast-${toast.type}`}
                    key={toast.id}
                    role={toast.type === "error" ? "alert" : "status"}
                    aria-live={toast.type === "error" ? "assertive" : "polite"}
                    aria-atomic="true"
                >
                    <span className="app-toast-icon" aria-hidden="true">
                        {toast.type === "success" ? "✓" : toast.type === "error" ? "!" : "i"}
                    </span>
                    <p>{toast.message}</p>
                    <button aria-label="Dismiss notification" onClick={dismissToast} type="button">
                        ×
                    </button>
                </div>
            )}
        </ToastContext.Provider>
    );
}
