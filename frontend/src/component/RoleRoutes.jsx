import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { SkeletonBlock } from "./Skeletons";

function SessionLoading() {
    return (
        <div className="role-route-skeleton" role="status" aria-label="Checking your session">
            <SkeletonBlock />
            <SkeletonBlock />
        </div>
    );
}

export function RequireRole({ allowedRoles }) {
    const { user, isLoading, sessionError } = useAuth();
    const location = useLocation();

    if (isLoading) return <SessionLoading />;
    if (sessionError) {
        return <p className="role-route-status" role="alert">{sessionError}</p>;
    }
    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
}

export function StorefrontAccess() {
    const { user, isLoading } = useAuth();

    if (isLoading) return <SessionLoading />;
    if (user && !["user", "sales_person"].includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
}
