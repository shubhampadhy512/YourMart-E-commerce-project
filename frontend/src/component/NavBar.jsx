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
import { useAuth } from "../context/useAuth";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import { SkeletonBlock } from "./Skeletons";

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

const profileDraftFor = (account) => ({
    username: account.username || "",
    phonenumber: account.phonenumber || "",
    addresses: account.addresses || "",
    storename: account.storename || "",
});

function NavBar() {
    const countitem = useSelector((state) => state.cart.cartitem.reduce(
        (total, item) => total + Number(item.quantity || 1),
        0
    ));
    const location = useLocation();
    const navigate = useNavigate();
    const { user, isLoading, signOut, updateUser } = useAuth();
    const showToast = useToast();
    const [searchOpen, setSearchOpen] = useState(false);
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [profileDraft, setProfileDraft] = useState(null);
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileFeedback, setProfileFeedback] = useState(null);
    const [logoutError, setLogoutError] = useState("");
    const [pendingRequestCount, setPendingRequestCount] = useState(0);

    const handleFocus = useCallback(() => setSearchOpen(true), []);
    const handleClose = useCallback(() => setSearchOpen(false), []);
    const handleSearchedItem = useCallback(() => {
        navigate("/searchitem");
    }, [navigate]);

    const openProfile = () => {
        if (profileOpen) return;
        setProfileDraft(profileDraftFor(user));
        setProfileFeedback(null);
        setProfileOpen(true);
    };

    const closeProfile = () => setProfileOpen(false);

    const updateProfileDraft = (event) => {
        setProfileDraft((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const saveProfile = async (event) => {
        event.preventDefault();
        setProfileFeedback(null);
        setProfileSaving(true);
        try {
            const result = await apiRequest("/api/v1/user/updateuserdetails", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(profileDraft),
            });
            if (!result.user) throw new Error("The server did not return updated account details.");
            updateUser(result.user);
            setProfileDraft(profileDraftFor(result.user));
            setProfileFeedback({
                type: "success",
                message: result.message || "Your account details were updated.",
            });
            showToast(result.message || "Your account details were updated.");
        } catch (error) {
            setProfileFeedback({
                type: "error",
                message: error instanceof Error ? error.message : "Unable to update your account details.",
            });
        } finally {
            setProfileSaving(false);
        }
    };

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
            showToast("You have been signed out.");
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
                        <span className="nav-loading" role="status" aria-label="Checking account">
                            <SkeletonBlock className="nav-loading-avatar" />
                            <SkeletonBlock className="nav-loading-label" />
                        </span>
                    ) : user ? (
                        <>
                            <div
                                className="nav-profile-menu"
                                onBlur={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget)) closeProfile();
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === "Escape") closeProfile();
                                }}
                                onMouseEnter={openProfile}
                                onMouseLeave={(event) => {
                                    const profileForm = event.currentTarget.querySelector(".nav-profile-form");
                                    if (!profileForm?.contains(document.activeElement)) closeProfile();
                                }}
                            >
                                <button
                                    aria-controls="nav-profile-panel"
                                    aria-expanded={profileOpen}
                                    aria-haspopup="dialog"
                                    className="nav-user nav-profile-trigger"
                                    onClick={() => profileOpen ? closeProfile() : openProfile()}
                                    title={displayName}
                                    type="button"
                                >
                                    <span aria-hidden="true" className="nav-avatar">
                                        {displayName.charAt(0).toUpperCase()}
                                    </span>
                                    <span className="nav-user-details">
                                        <strong>{displayName}</strong>
                                        <small>{roleLabels[user.role] || "Account"}</small>
                                    </span>
                                </button>
                                {profileOpen && profileDraft && (
                                    <section
                                        aria-labelledby="nav-profile-title"
                                        className="nav-profile-panel"
                                        id="nav-profile-panel"
                                        role="dialog"
                                    >
                                        <div className="nav-profile-heading">
                                            <div>
                                                <span>YOUR ACCOUNT</span>
                                                <h2 id="nav-profile-title">Personal details</h2>
                                            </div>
                                            <button
                                                aria-label="Close account details"
                                                className="nav-profile-close"
                                                onClick={closeProfile}
                                                type="button"
                                            >
                                                ×
                                            </button>
                                        </div>
                                        <form className="nav-profile-form" onSubmit={saveProfile}>
                                            <label>
                                                <span>Full name</span>
                                                <input
                                                    autoComplete="name"
                                                    maxLength="120"
                                                    name="username"
                                                    onChange={updateProfileDraft}
                                                    required
                                                    value={profileDraft.username}
                                                />
                                            </label>
                                            <div className="nav-profile-email">
                                                <span>Email</span>
                                                <strong>{user.email}</strong>
                                                <small>Email changes require account verification.</small>
                                            </div>
                                            <label>
                                                <span>Phone number</span>
                                                <input
                                                    autoComplete="tel"
                                                    maxLength="32"
                                                    name="phonenumber"
                                                    onChange={updateProfileDraft}
                                                    required
                                                    type="tel"
                                                    value={profileDraft.phonenumber}
                                                />
                                            </label>
                                            <label>
                                                <span>Address</span>
                                                <textarea
                                                    autoComplete="street-address"
                                                    maxLength="500"
                                                    name="addresses"
                                                    onChange={updateProfileDraft}
                                                    required
                                                    rows="3"
                                                    value={profileDraft.addresses}
                                                />
                                            </label>
                                            {user.role === "sales_person" && (
                                                <label>
                                                    <span>Store name</span>
                                                    <input
                                                        autoComplete="organization"
                                                        maxLength="80"
                                                        name="storename"
                                                        onChange={updateProfileDraft}
                                                        value={profileDraft.storename}
                                                    />
                                                </label>
                                            )}
                                            {profileFeedback && (
                                                <p className={`nav-profile-feedback is-${profileFeedback.type}`} role={profileFeedback.type === "error" ? "alert" : "status"}>
                                                    {profileFeedback.message}
                                                </p>
                                            )}
                                            <div className="nav-profile-actions">
                                                <button
                                                    className="nav-profile-cancel"
                                                    onClick={closeProfile}
                                                    type="button"
                                                >
                                                    Close
                                                </button>
                                                <button
                                                    className="nav-profile-save"
                                                    disabled={profileSaving}
                                                    type="submit"
                                                >
                                                    {profileSaving ? "Saving…" : "Save details"}
                                                </button>
                                            </div>
                                        </form>
                                    </section>
                                )}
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
