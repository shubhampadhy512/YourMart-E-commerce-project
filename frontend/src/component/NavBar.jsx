import "./NavBar.css";
import { useCallback, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import SearchBarTab from "./SearchBarTab";
import { useAuth } from "../context/AuthContext";

const roleLabels = {
    admin: "Admin",
    sales_person: "Sales",
    user: "Customer",
};

function NavBar() {
    const countitem = useSelector((state) => state.cart.cartitem.length);
    const navigate = useNavigate();
    const { user, isLoading, signOut } = useAuth();
    const [searchOpen, setSearchOpen] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    const handleFocus = useCallback(() => setSearchOpen(true), []);
    const handleClose = useCallback(() => setSearchOpen(false), []);
    const handleSearchedItem = useCallback(() => {
        navigate("/searchitem");
    }, [navigate]);

    const handleLogout = async () => {
        setLogoutError("");
        try {
            await signOut();
            navigate("/");
        } catch (error) {
            setLogoutError(error instanceof Error ? error.message : "Unable to sign out.");
        }
    };

    const isShopper = !user || user.role === "user";
    const homeTarget = user && user.role !== "user" ? "/dashboard" : "/";
    const displayName = user?.username || user?.email || "";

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
                        {!isLoading && isShopper && (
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
                                {user && (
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
                            <li>
                                <NavLink
                                    to="/dashboard"
                                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                >
                                    Overview
                                </NavLink>
                            </li>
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
