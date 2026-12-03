import { createContext, useContext } from "react";

const ToastContext = createContext(null);

export default ToastContext;

export function useToast() {
    const context = useContext(ToastContext);
    if (!context?.showToast) {
        throw new Error("useToast must be used within a ToastProvider.");
    }
    return context.showToast;
}
