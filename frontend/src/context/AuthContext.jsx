import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [sessionError, setSessionError] = useState("");

    const refreshSession = useCallback(async () => {
        setIsLoading(true);
        setSessionError("");

        try {
            const result = await apiRequest("/api/v1/user/user");
            setUser(result.body || null);
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                setUser(null);
            } else {
                setSessionError(
                    error instanceof TypeError
                        ? "Unable to reach the server to verify your session."
                        : error instanceof Error
                            ? error.message
                            : "Unable to verify your session."
                );
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshSession();
    }, [refreshSession]);

    const signIn = useCallback((authenticatedUser) => {
        setUser(authenticatedUser);
        setSessionError("");
    }, []);

    const signOut = useCallback(async () => {
        await apiRequest("/api/v1/user/logout", { method: "POST" });
        setUser(null);
        setSessionError("");
    }, []);

    const value = useMemo(() => ({
        user,
        isLoading,
        sessionError,
        refreshSession,
        signIn,
        signOut,
    }), [user, isLoading, sessionError, refreshSession, signIn, signOut]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider.");
    }
    return context;
}
