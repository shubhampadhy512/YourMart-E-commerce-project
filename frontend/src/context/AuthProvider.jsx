import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../lib/api";
import { AuthContext } from "./AuthContext";

function getSessionError(error) {
    if (error instanceof ApiError && error.status === 401) return "";
    return error instanceof TypeError
        ? "Unable to reach the server to verify your session."
        : error instanceof Error
            ? error.message
            : "Unable to verify your session.";
}

function fetchSession() {
    return apiRequest("/api/v1/user/user")
        .then((result) => ({ user: result.body || null, error: "" }))
        .catch((error) => ({ user: null, error: getSessionError(error) }));
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [sessionError, setSessionError] = useState("");

    const refreshSession = useCallback(async () => {
        setIsLoading(true);
        setSessionError("");
        const session = await fetchSession();
        setUser(session.user);
        setSessionError(session.error);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        let isActive = true;
        fetchSession().then((session) => {
            if (!isActive) return;
            setUser(session.user);
            setSessionError(session.error);
            setIsLoading(false);
        });
        return () => {
            isActive = false;
        };
    }, []);

    const signIn = useCallback((authenticatedUser) => {
        setUser(authenticatedUser);
        setSessionError("");
    }, []);

    const updateUser = useCallback((updatedUser) => {
        setUser(updatedUser);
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
        updateUser,
        signOut,
    }), [user, isLoading, sessionError, refreshSession, signIn, updateUser, signOut]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
