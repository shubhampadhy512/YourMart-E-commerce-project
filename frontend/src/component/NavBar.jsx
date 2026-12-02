import "./NavBar.css";
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
    BarChart3,
    ChevronDown,
    LayoutDashboard,
    Package,
    ShoppingBag,
    Tags,
    UsersRound,
} from "lucide-react";
import SearchBarTab from "./SearchBarTab";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

const roleLabels = {
    admin: "Admin",
    sales_person: "Sales",
    user: "Customer",
};

const adminSections = [
    { id: "overview", label: "Overview", Icon: LayoutDashboard },
    { id: "users", label: "Users", Icon: UsersRound },
    { id: "products", label: "Products", Icon: Package },
    { id: "orders", label: "Orders", Icon: ShoppingBag },
    { id: "categories", label: "Categories", Icon: Tags },
    { id: "reports", label: "Reports", Icon: BarChart3 },
];

function NavBar() {
    const countitem = useSelector((state) => state.cart.cartitem.length);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isLoading, signOut } = useAuth();
    const [searchOpen, setSearchOpen] = useState(false);
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const [pendingRequestCount, setPendingRequestCount] = useState(0);

    const handleFocus = useCallback(() => setSearchOpen(true), []);
    const handleClose = useCallback(() => setSearchOpen(false), []);
    const handleSearchedItem = useCallback(() => {
        navigate("/searchitem");
    }, [navigate]);

    useEffect(() => {
        if (isLoading || user?.role !== "admin") return undefined;

        const controller = new AbortController();
        apiRequest("/api/v1/user/admin/sales-role-requests?status=pending", {
            signal: controller.signal,
        })
            .then((result) => {
                if (!controller.signal.aborted) {
                    setPendingRequestCount(Array.isArray(result.requests) ? result.requests.length : 0);
                }
            })
            .catch((error) => {
                if (error.name !== "AbortError") {
                    console.error("Unable to load the pending seller request count.", error);
                }
            });

        return () => controller.abort();
    }, [isLoading, user?.role]);

    const handleLogout = async () => {
        setLogoutError("");
        try {
            await signOut();
            navigate("/");
        } catch (error) {
            setLogoutError(error instanceof Error ? error.message : "Unable to sign out.");
        }
    };

    const canShop = !user || ["user", "sales_person"].includes(user.role);
    const homeTarget = user?.role === "admin" ? "/dashboard" : "/";
    const displayName = user?.username || user?.email || "";
    const requestedAdminSection = new URLSearchParams(location.search).get("tab");
    const activeAdminSection = adminSections.some((section) => section.id === requestedAdminSection)
        ? requestedAdminSection
        : "overview";

    return (
        <>
            <nav aria-label="Main navigation" className="navbar">
                <Link
                    aria-label="YourMart home"
                    className="logo"
                    onClick={handleClose}
                    to={homeTarget}
                >
                    <span aria-hidden="true" className="logo-mark">Y</span>
                    <span className="logo-wordmark">
                        <span>YourMart</span>
                        <small>EVERYDAY, MADE BETTER</small>
                    </span>
                </Link>

                <div className="nav-main">
                    <ul className="nav-links">
                        {!isLoading && canShop && (
                            <>
                                <li className="nav-search-item">
                                    <SearchBarTab
                                        searchOpen={searchOpen}
                                        onFocus={handleFocus}
                                        onClose={handleClose}
                                        onSearchSelect={handleSearchedItem}
                                    />
                                </li>
                                <li>
                                    <NavLink
                                        end
                                        to="/"
                                        onClick={handleClose}
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                        Shop
                                    </NavLink>
                                </li>
                                <li>
                                    <NavLink
                                        to="/addcart"
                                        onClick={handleClose}
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                            <svg
                                                aria-hidden="true"
                                                className="nav-cart-icon"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L22 8H6"
                                                    stroke="currentColor"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="1.8"
                                                />
                                                <circle cx="10" cy="20" r="1" fill="currentColor" />
                                                <circle cx="18" cy="20" r="1" fill="currentColor" />
                                            </svg>
                                            Cart <span className="cart-count">{countitem}</span>
                                    </NavLink>
                                </li>
                                {user?.role === "user" && (
                                    <li>
                                        <NavLink
                                            to="/dashboard"
                                            className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                        >
                                            My account
                                        </NavLink>
                                    </li>
                                )}
                            </>
                        )}

                        {!isLoading && user?.role === "sales_person" && (
                            <>
                                <li>
                                    <NavLink
                                        to="/dashboard"
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                        Overview
                                    </NavLink>
                                </li>
                                <li>
                                    <NavLink
                                        to="/sales/products"
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                        My products
                                    </NavLink>
                                </li>
                            </>
                        )}

                        {!isLoading && user?.role === "admin" && (
                            <>
                                <li>
                                    <NavLink
                                        to="/dashboard"
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                        Workspace
                                    </NavLink>
                                </li>
                                <li
                                    className={`nav-admin-menu${adminMenuOpen ? " is-open" : ""}`}
                                    onBlur={(event) => {
                                        if (!event.currentTarget.contains(event.relatedTarget)) setAdminMenuOpen(false);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === "Escape") setAdminMenuOpen(false);
                                    }}
                                    onMouseEnter={() => setAdminMenuOpen(true)}
                                    onMouseLeave={() => setAdminMenuOpen(false)}
                                >
                                    <button
                                        aria-controls="admin-navbar-sections"
                                        aria-expanded={adminMenuOpen}
                                        className={`nav-link nav-admin-toggle${location.pathname === "/admin" ? " active" : ""}`}
                                        onClick={() => setAdminMenuOpen((isOpen) => !isOpen)}
                                        onFocus={() => setAdminMenuOpen(true)}
                                        type="button"
                                    >
                                        Admin <ChevronDown aria-hidden="true" className="nav-admin-chevron" size={15} strokeWidth={2} />
                                    </button>
                                    <div aria-label="Admin sections" className="nav-admin-dropdown" id="admin-navbar-sections">
                                        <div className="nav-admin-dropdown-heading">
                                            <strong>Admin workspace</strong>
                                            <span>Manage your store</span>
                                        </div>
                                        {adminSections.map((section) => (
                                            <Link
                                                key={section.id}
                                                aria-current={location.pathname === "/admin" && activeAdminSection === section.id
                                                    ? "page"
                                                    : undefined}
                                                onClick={() => setAdminMenuOpen(false)}
                                                to={`/admin?tab=${section.id}`}
                                                className={location.pathname === "/admin" && activeAdminSection === section.id
                                                    ? "active"
                                                    : ""}
                                            >
                                                <span className="nav-admin-section-icon">
                                                    <section.Icon aria-hidden="true" size={16} strokeWidth={1.8} />
                                                </span>
                                                <span>{section.label}</span>
                                            </Link>
                                        ))}
                                    </div>
                                </li>
                                <li>
                                    <NavLink
                                        to="/admin/sales-role-requests"
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                        Seller requests
                                        {pendingRequestCount > 0 && (
                                            <span aria-label={`${pendingRequestCount} pending seller requests`} className="nav-pending-badge">
                                                {pendingRequestCount}
                                            </span>
                                        )}
                                    </NavLink>
                                </li>
                            </>
                        )}
                    </ul>
                </div>

                <div className="nav-account">
                    {isLoading ? (
                        <span className="nav-loading" role="status">Checking account…</span>
                    ) : user ? (
                        <>
                            <div className="nav-user" title={displayName}>
                                <span aria-hidden="true" className="nav-avatar">
                                    {displayName.charAt(0).toUpperCase()}
                                </span>
                                <span className="nav-user-details">
                                    <strong>{displayName}</strong>
                                    <small>{roleLabels[user.role] || "Account"}</small>
                                </span>
                            </div>
                            <button className="nav-logout" onClick={handleLogout} type="button">
                                Sign out
                            </button>
                        </>
                    ) : (
                        <>
                            <NavLink
                                className={({ isActive }) => isActive ? "nav-link nav-signin active" : "nav-link nav-signin"}
                                onClick={handleClose}
                                to="/login"
                            >
                                Sign in
                            </NavLink>
                            <NavLink
                                className={({ isActive }) => isActive ? "nav-join active" : "nav-join"}
                                onClick={handleClose}
                                to="/register"
                            >
                                Create account
                            </NavLink>
                        </>
                    )}
                </div>
            </nav>
            {logoutError && <p className="nav-error" role="alert">{logoutError}</p>}
            {searchOpen && (
                <button
                    aria-label="Close search suggestions"
                    className="overlay"
                    onClick={handleClose}
                    type="button"
                />
            )}
        </>
    );
}

export default NavBar;
