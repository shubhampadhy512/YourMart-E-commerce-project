import "./NavBar.css";
import { NavLink } from "react-router-dom";
import SearchBarTab from "./SearchBarTab";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useAuth } from "../context/AuthContext";

function NavBar() {
    const countitem = useSelector(state => state.cart.cartitem.length);
    const navigate = useNavigate();
    const { user, isLoading, signOut } = useAuth();
    const [searchOpen, setSearchOpen] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const handleFocus = useCallback(() => {
        setSearchOpen(true);
    }, []);

    const handleClose = useCallback(() => {
        setSearchOpen(false);
    }, []);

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

    return (
        <div className="body">
            <nav aria-label="Main navigation" className="navbar">
                <div className="logo">YourMart</div>
                <ul className="nav-links">
                    {!isLoading && isShopper && (
                        <>
                            <li>
                                <SearchBarTab
                                    searchOpen={searchOpen}
                                    onFocus={handleFocus}
                                    onClose={handleClose}
                                    onSearchSelect={handleSearchedItem}
                                />
                            </li>
                            <li>
                                <NavLink
                                    to="/"
                                    onClick={() => setSearchOpen(false)}
                                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                >
                                    Home
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to="/addcart"
                                    onClick={() => setSearchOpen(false)}
                                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                >
                                    Cart ({countitem})
                                </NavLink>
                            </li>
                        </>
                    )}
                    {!isLoading && user?.role === "sales_person" && (
                        <>
                            <li>
                                <NavLink
                                    to="/dashboard"
                                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                >
                                    Workspace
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
                                Admin workspace
                            </NavLink>
                        </li>
                    )}
                    {!isLoading && user && (
                        <>
                            {user.role === "user" && (
                                <li>
                                    <NavLink
                                        to="/dashboard"
                                        className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                    >
                                        My account
                                    </NavLink>
                                </li>
                            )}
                            <li>
                                <button className="nav-logout" onClick={handleLogout} type="button">
                                    Sign out
                                </button>
                            </li>
                        </>
                    )}
                    {!isLoading && !user && (
                        <>
                            <li>
                                <NavLink
                                    to="/login"
                                    onClick={() => setSearchOpen(false)}
                                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                >
                                    Sign in
                                </NavLink>
                            </li>
                            <li>
                                <NavLink
                                    to="/register"
                                    onClick={() => setSearchOpen(false)}
                                    className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                                >
                                    Sign up
                                </NavLink>
                            </li>
                        </>
                    )}
                </ul>
            </nav>
            {logoutError && <p className="nav-error" role="alert">{logoutError}</p>}
            {searchOpen && <div className="overlay" onClick={() => setSearchOpen(false)} />}
        </div>
    )
}
export default NavBar;