import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/ToastContext";
import { apiRequest } from "../lib/api";
import { getAllCatalogProducts, normalizeCatalogProduct } from "../lib/catalogProducts";
import { AdminOverviewSkeleton, SkeletonList, SkeletonTable } from "./Skeletons";
import "./AdminDashboard.css";

const sections = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users" },
    { id: "products", label: "Products" },
    { id: "orders", label: "Orders" },
    { id: "categories", label: "Categories" },
    { id: "reports", label: "Reports" },
];

const emptyStats = {
    totalSales: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalProducts: 0,
};

const emptyProduct = {
    name: "",
    description: "",
    category: "",
    price: "",
    quantityForSale: "",
    image: null,
};

function money(value) {
    const amount = Number(value);
    return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
}

function dateLabel(value, options = { dateStyle: "medium" }) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, options);
}

function getErrorMessage(error, fallback) {
    return error instanceof Error ? error.message : fallback;
}

function OrdersTable({ orders, onDetails, onStatusChange, busyOrderId, compact = false }) {
    if (!orders.length) return <p className="admin-empty">No orders found.</p>;

    return (
        <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th scope="col">Order</th>
                        <th scope="col">Customer</th>
                        <th scope="col">Date</th>
                        <th scope="col">Total</th>
                        <th scope="col">Status</th>
                        {!compact && <th scope="col">Actions</th>}
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => (
                        <tr key={order._id}>
                            <td data-label="Order">#{String(order._id).slice(-8).toUpperCase()}</td>
                            <td data-label="Customer">{order.user?.username || order.user?.email || "Customer"}</td>
                            <td data-label="Date">{dateLabel(order.createdAt)}</td>
                            <td data-label="Total">{money(order.totalAmount)}</td>
                            <td data-label="Status">
                                <span className={`admin-status-pill is-${order.status || "unknown"}`}>
                                    {order.status || "Unknown"}
                                </span>
                            </td>
                            {!compact && (
                                <td data-label="Actions" className="admin-table-actions">
                                    <button className="admin-text-button" onClick={() => onDetails(order)} type="button">
                                        Details
                                    </button>
                                    {order.status === "placed" && (
                                        <>
                                            <button
                                                className="admin-text-button"
                                                disabled={busyOrderId === order._id}
                                                onClick={() => onStatusChange(order, "shipped")}
                                                type="button"
                                            >
                                                Ship
                                            </button>
                                            <button
                                                className="admin-text-button is-danger"
                                                disabled={busyOrderId === order._id}
                                                onClick={() => onStatusChange(order, "cancelled")}
                                                type="button"
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    )}
                                    {order.status === "shipped" && (
                                        <>
                                            <button
                                                className="admin-text-button"
                                                disabled={busyOrderId === order._id}
                                                onClick={() => onStatusChange(order, "delivered")}
                                                type="button"
                                            >
                                                Deliver
                                            </button>
                                            <button
                                                className="admin-text-button is-danger"
                                                disabled={busyOrderId === order._id}
                                                onClick={() => onStatusChange(order, "cancelled")}
                                                type="button"
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    )}
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function AdminDashboard() {
    const showToast = useToast();
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const requestedSection = searchParams.get("tab");
    const activeSection = sections.some((section) => section.id === requestedSection)
        ? requestedSection
        : "overview";
    const [stats, setStats] = useState(emptyStats);
    const [salesOverTime, setSalesOverTime] = useState([]);
    const [recentOrders, setRecentOrders] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [salesBySeller, setSalesBySeller] = useState([]);
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [activityLog, setActivityLog] = useState([]);
    const [users, setUsers] = useState([]);
    const [userSearch, setUserSearch] = useState("");
    const [userRoleFilter, setUserRoleFilter] = useState("");
    const [userRoleDrafts, setUserRoleDrafts] = useState({});
    const [products, setProducts] = useState([]);
    const [productSearch, setProductSearch] = useState("");
    const [productCategoryFilter, setProductCategoryFilter] = useState("");
    const [productSellerFilter, setProductSellerFilter] = useState("");
    const [categories, setCategories] = useState([]);
    const [catalogCategories, setCatalogCategories] = useState([]);
    const [categoryName, setCategoryName] = useState("");
    const [editingCategoryId, setEditingCategoryId] = useState("");
    const [editingCategoryName, setEditingCategoryName] = useState("");
    const [orders, setOrders] = useState([]);
    const [orderStatus, setOrderStatus] = useState("");
    const [orderFrom, setOrderFrom] = useState("");
    const [orderTo, setOrderTo] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [productForm, setProductForm] = useState(emptyProduct);
    const [editingProductId, setEditingProductId] = useState("");
    const [editingProductHasImage, setEditingProductHasImage] = useState(false);
    const [busyOrderId, setBusyOrderId] = useState("");
    const [busyUserId, setBusyUserId] = useState("");
    const [busyProduct, setBusyProduct] = useState(false);
    const [busyCategoryId, setBusyCategoryId] = useState("");
    const [busyCategory, setBusyCategory] = useState(false);
    const [loading, setLoading] = useState({
        stats: true,
        users: true,
        products: true,
        categories: true,
        orders: true,
    });
    const [errors, setErrors] = useState({});
    const [notice, setNotice] = useState("");

    const notifySuccess = (message) => {
        setNotice(message);
        showToast(message);
    };

    const setError = useCallback((key, message) => {
        setErrors((current) => ({ ...current, [key]: message }));
    }, []);

    const loadStats = useCallback(async () => {
        setLoading((current) => ({ ...current, stats: true }));
        setError("stats", "");
        try {
            const result = await apiRequest("/api/admin/stats");
            setStats({ ...emptyStats, ...(result.stats || {}) });
            setSalesOverTime(Array.isArray(result.salesOverTime) ? result.salesOverTime : []);
            setRecentOrders(Array.isArray(result.recentOrders) ? result.recentOrders : []);
            setTopProducts(Array.isArray(result.topProducts) ? result.topProducts : []);
            setSalesBySeller(Array.isArray(result.salesBySeller) ? result.salesBySeller : []);
            setLowStockProducts(Array.isArray(result.lowStockProducts) ? result.lowStockProducts : []);
            setActivityLog(Array.isArray(result.activityLog) ? result.activityLog : []);
        } catch (error) {
            setError("stats", getErrorMessage(error, "Unable to load dashboard statistics."));
        } finally {
            setLoading((current) => ({ ...current, stats: false }));
        }
    }, [setError]);

    const loadUsers = useCallback(async () => {
        setLoading((current) => ({ ...current, users: true }));
        setError("users", "");
        try {
            const params = new URLSearchParams();
            if (userSearch.trim()) params.set("search", userSearch.trim());
            if (userRoleFilter) params.set("role", userRoleFilter);
            const result = await apiRequest(`/api/admin/users?${params.toString()}`);
            setUsers(Array.isArray(result.users) ? result.users : []);
        } catch (error) {
            setError("users", getErrorMessage(error, "Unable to load users."));
        } finally {
            setLoading((current) => ({ ...current, users: false }));
        }
    }, [setError, userSearch, userRoleFilter]);

    const loadProducts = useCallback(async () => {
        setLoading((current) => ({ ...current, products: true }));
        setError("products", "");
        try {
            const result = await getAllCatalogProducts();
            setProducts(result.map(normalizeCatalogProduct));
        } catch (error) {
            setError("products", getErrorMessage(error, "Unable to load catalog products."));
        } finally {
            setLoading((current) => ({ ...current, products: false }));
        }
    }, [setError]);

    const loadCategories = useCallback(async () => {
        setLoading((current) => ({ ...current, categories: true }));
        setError("categories", "");
        try {
            const [adminResult, catalogResult] = await Promise.all([
                apiRequest("/api/admin/categories"),
                apiRequest("/api/categories").catch(() => null),
            ]);
            setCategories(Array.isArray(adminResult.categories) ? adminResult.categories : []);
            setCatalogCategories(Array.isArray(catalogResult?.categories) ? catalogResult.categories : []);
        } catch (error) {
            setError("categories", getErrorMessage(error, "Unable to load categories."));
        } finally {
            setLoading((current) => ({ ...current, categories: false }));
        }
    }, [setError]);

    const loadOrders = useCallback(async () => {
        setLoading((current) => ({ ...current, orders: true }));
        setError("orders", "");
        try {
            const params = new URLSearchParams();
            if (orderStatus) params.set("status", orderStatus);
            if (orderFrom) params.set("from", orderFrom);
            if (orderTo) params.set("to", orderTo);
            const result = await apiRequest(`/api/orders?${params.toString()}`);
            setOrders(Array.isArray(result.orders) ? result.orders : []);
        } catch (error) {
            setError("orders", getErrorMessage(error, "Unable to load orders."));
        } finally {
            setLoading((current) => ({ ...current, orders: false }));
        }
    }, [orderStatus, orderFrom, orderTo, setError]);

    useEffect(() => {
        let isActive = true;
        Promise.resolve().then(() => {
            if (!isActive) return;
            loadStats();
            loadUsers();
            loadProducts();
            loadCategories();
            loadOrders();
        });
        return () => {
            isActive = false;
        };
    }, [loadStats, loadUsers, loadProducts, loadCategories, loadOrders]);

    useEffect(() => {
        if (!selectedOrder) return undefined;
        const closeOnEscape = (event) => {
            if (event.key === "Escape") setSelectedOrder(null);
        };
        document.addEventListener("keydown", closeOnEscape);
        return () => document.removeEventListener("keydown", closeOnEscape);
    }, [selectedOrder]);

    const productSellers = useMemo(() => {
        const sellers = new Map();
        products.forEach((product) => {
            const sellerName = product.seller?.username || product.brand || "YourMart seller";
            const sellerId = product.seller?._id || product.seller?.id || sellerName;
            sellers.set(String(sellerId), { id: String(sellerId), name: sellerName });
        });
        return [...sellers.values()].sort((a, b) => a.name.localeCompare(b.name));
    }, [products]);

    const availableCategories = useMemo(() => {
        const names = new Set([
            ...categories.map((category) => category.name),
            ...catalogCategories.map((category) => category.name),
        ].filter(Boolean));
        return [...names].sort((a, b) => a.localeCompare(b));
    }, [categories, catalogCategories]);

    const filteredProducts = useMemo(() => {
        const search = productSearch.trim().toLowerCase();
        return products.filter((product) => {
            const sellerName = product.seller?.username || product.brand || "";
            const sellerId = String(product.seller?._id || product.seller?.id || sellerName);
            return (!search || `${product.name} ${product.description || ""}`.toLowerCase().includes(search))
                && (!productCategoryFilter || product.category === productCategoryFilter)
                && (!productSellerFilter || sellerId === productSellerFilter);
        });
    }, [products, productSearch, productCategoryFilter, productSellerFilter]);

    const chartPoints = useMemo(() => {
        if (!salesOverTime.length) return "";
        const values = salesOverTime.map((item) => Number(item.sales) || 0);
        const max = Math.max(...values, 1);
        const width = 640;
        const height = 220;
        return values.map((value, index) => {
            const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
            const y = height - (value / max) * (height - 24) - 12;
            return `${x},${y}`;
        }).join(" ");
    }, [salesOverTime]);

    const updateUserRole = async (targetUser) => {
        const role = userRoleDrafts[targetUser._id] || targetUser.role;
        if (role === targetUser.role || targetUser._id === user?._id) return;
        const roleLabel = role === "sales_person" ? "Sales" : role;
        if (!window.confirm(`Change ${targetUser.username || targetUser.email} to the ${roleLabel} role?`)) return;
        setBusyUserId(targetUser._id);
        setError("users", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/admin/users/${encodeURIComponent(targetUser._id)}/role`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role }),
            });
            const updatedUser = result.user;
            setUsers((current) => current.map((item) => (
                item._id === targetUser._id ? { ...item, ...updatedUser } : item
            )));
            setUserRoleDrafts((current) => {
                const next = { ...current };
                delete next[targetUser._id];
                return next;
            });
            notifySuccess("User role updated.");
        } catch (error) {
            setError("users", getErrorMessage(error, "Unable to update this user's role."));
        } finally {
            setBusyUserId("");
        }
    };

    const setUserBlocked = async (targetUser) => {
        const nextBlocked = !targetUser.isBlocked;
        if (!window.confirm(nextBlocked
            ? `Block ${targetUser.username || targetUser.email}?`
            : `Unblock ${targetUser.username || targetUser.email}?`)) return;
        setBusyUserId(targetUser._id);
        setError("users", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/admin/users/${encodeURIComponent(targetUser._id)}/blocked`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ blocked: nextBlocked }),
            });
            setUsers((current) => current.map((item) => (
                item._id === targetUser._id ? { ...item, ...(result.user || { isBlocked: nextBlocked }) } : item
            )));
            notifySuccess(result.message || "User access updated.");
        } catch (error) {
            setError("users", getErrorMessage(error, "Unable to update this user's access."));
        } finally {
            setBusyUserId("");
        }
    };

    const deleteUser = async (targetUser) => {
        if (!window.confirm(`Permanently delete ${targetUser.username || targetUser.email}? This also removes their products.`)) return;
        setBusyUserId(targetUser._id);
        setError("users", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/admin/users/${encodeURIComponent(targetUser._id)}`, {
                method: "DELETE",
            });
            setUsers((current) => current.filter((item) => item._id !== targetUser._id));
            notifySuccess(result.message || "User deleted.");
            void Promise.all([loadUsers(), loadProducts(), loadStats()]);
        } catch (error) {
            setError("users", getErrorMessage(error, "Unable to delete this user."));
        } finally {
            setBusyUserId("");
        }
    };

    const resetProductForm = () => {
        setProductForm(emptyProduct);
        setEditingProductId("");
        setEditingProductHasImage(false);
    };

    const submitProduct = async (event) => {
        event.preventDefault();
        setBusyProduct(true);
        setError("products", "");
        setNotice("");
        const body = new FormData();
        body.append("name", productForm.name.trim());
        body.append("description", productForm.description.trim());
        body.append("category", productForm.category.trim() || "Other");
        body.append("price", productForm.price);
        body.append("quantityForSale", productForm.quantityForSale);
        if (productForm.image) body.append("image", productForm.image);
        const path = editingProductId ? `/api/products/${encodeURIComponent(editingProductId)}` : "/api/products";
        try {
            const result = await apiRequest(path, { method: editingProductId ? "PUT" : "POST", body });
            notifySuccess(result.message || "Product saved.");
            resetProductForm();
            await Promise.all([loadProducts(), loadStats()]);
        } catch (error) {
            setError("products", getErrorMessage(error, "Unable to save this product."));
        } finally {
            setBusyProduct(false);
        }
    };

    const editProduct = (product) => {
        setEditingProductId(product._id);
        setEditingProductHasImage(Boolean(product.imageUrl));
        setProductForm({
            name: product.name || "",
            description: product.description || "",
            category: product.category || "",
            price: String(product.price ?? ""),
            quantityForSale: String(product.quantityForSale ?? product.stock ?? 0),
            image: null,
        });
    };

    const deleteProduct = async (product) => {
        if (!window.confirm(`Delete "${product.name}" from the catalog?`)) return;
        setError("products", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/products/${encodeURIComponent(product._id)}`, { method: "DELETE" });
            if (editingProductId === product._id) resetProductForm();
            notifySuccess(result.message || "Product deleted.");
            await Promise.all([loadProducts(), loadStats()]);
        } catch (error) {
            setError("products", getErrorMessage(error, "Unable to delete this product."));
        }
    };

    const changeOrderStatus = async (order, status) => {
        if (status === "cancelled" && !window.confirm("Cancel this order?")) return;
        setBusyOrderId(order._id);
        setError("orders", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/orders/${encodeURIComponent(order._id)}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status }),
            });
            const updated = result.order;
            setOrders((current) => current.map((item) => item._id === order._id ? { ...item, ...updated } : item));
            setRecentOrders((current) => current.map((item) => item._id === order._id ? { ...item, ...updated } : item));
            if (selectedOrder?._id === order._id) setSelectedOrder((current) => ({ ...current, ...updated }));
            notifySuccess(`Order updated to ${status}.`);
            void loadStats();
        } catch (error) {
            setError("orders", getErrorMessage(error, "Unable to update this order."));
        } finally {
            setBusyOrderId("");
        }
    };

    const addCategory = async (event) => {
        event.preventDefault();
        if (!categoryName.trim()) return;
        setBusyCategory(true);
        setError("categories", "");
        setNotice("");
        try {
            const result = await apiRequest("/api/admin/categories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: categoryName.trim() }),
            });
            await loadCategories();
            setCategoryName("");
            notifySuccess(result.message || "Category added.");
        } catch (error) {
            setError("categories", getErrorMessage(error, "Unable to add this category."));
        } finally {
            setBusyCategory(false);
        }
    };

    const saveCategoryName = async (category) => {
        if (!editingCategoryName.trim()) return;
        setBusyCategoryId(category._id);
        setError("categories", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/admin/categories/${encodeURIComponent(category._id)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: editingCategoryName.trim() }),
            });
            setCategories((current) => current.map((item) => (
                item._id === category._id ? { ...item, ...(result.category || { name: editingCategoryName.trim() }) } : item
            )));
            setEditingCategoryId("");
            setEditingCategoryName("");
            notifySuccess(result.message || "Category renamed.");
        } catch (error) {
            setError("categories", getErrorMessage(error, "Unable to rename this category."));
        } finally {
            setBusyCategoryId("");
        }
    };

    const deleteCategory = async (category) => {
        if (!window.confirm(`Delete the "${category.name}" category?`)) return;
        setBusyCategoryId(category._id);
        setError("categories", "");
        setNotice("");
        try {
            const result = await apiRequest(`/api/admin/categories/${encodeURIComponent(category._id)}`, { method: "DELETE" });
            setCategories((current) => current.filter((item) => item._id !== category._id));
            notifySuccess(result.message || "Category deleted.");
        } catch (error) {
            setError("categories", getErrorMessage(error, "Unable to delete this category."));
        } finally {
            setBusyCategoryId("");
        }
    };

    const exportCsv = () => {
        const escapeCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
        const rows = [
            ["Product", "Units sold", "Revenue"],
            ...topProducts.map((item) => [item.name, item.quantitySold, item.revenue]),
        ];
        const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "yourmart-top-products.csv";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        showToast("CSV report exported.");
    };

    const refreshActive = () => {
        setNotice("");
        if (activeSection === "overview" || activeSection === "reports") void loadStats();
        if (activeSection === "users") void loadUsers();
        if (activeSection === "products") void loadProducts();
        if (activeSection === "orders") void loadOrders();
        if (activeSection === "categories") void loadCategories();
    };

    const sellerRequestsLink = createElement(
        Link,
        { className: "admin-request-link", to: "/admin/sales-role-requests" },
        createElement("span", { "aria-hidden": "true" }, "↗"),
        createElement(
            "span",
            null,
            createElement("strong", null, "Seller requests"),
            createElement("small", null, "Review access applications")
        )
    );

    return (
        <main className="admin-dashboard">
            <div className="admin-dashboard-shell">
                <header className="admin-dashboard-header">
                    <div>
                        <span className="admin-eyebrow">STORE OPERATIONS / {sections.find((section) => section.id === activeSection)?.label.toUpperCase()}</span>
                        <h1>Admin workspace</h1>
                        <p>Manage your store, customers, catalog, and fulfillment.</p>
                    </div>
                    <div className="admin-header-actions">
                        {sellerRequestsLink}
                        <button className="admin-button is-secondary" onClick={refreshActive} type="button">
                            Refresh data
                        </button>
                    </div>
                </header>

                {notice && <p className="admin-notice" role="status">{notice}</p>}

                <div
                    className="admin-panel"
                    id={`admin-panel-${activeSection}`}
                    tabIndex={0}
                >
                    {activeSection === "overview" && (
                        <section aria-label="Store overview">
                            {errors.stats && <p className="admin-error" role="alert">{errors.stats}</p>}
                            {loading.stats ? (
                                <AdminOverviewSkeleton />
                            ) : (
                                <>
                                    <div className="admin-stat-grid">
                                        {[
                                            ["Total sales", money(stats.totalSales), "Across all orders"],
                                            ["Orders", stats.totalOrders, "Storewide orders"],
                                            ["Users", stats.totalUsers, "Registered accounts"],
                                            ["Products", stats.totalProducts, "Catalog listings"],
                                        ].map(([label, value, caption]) => (
                                            <article className="admin-stat-card" key={label}>
                                                <span>{label}</span><strong>{value}</strong><small>{caption}</small>
                                            </article>
                                        ))}
                                    </div>
                                    <section className="admin-card admin-chart-card">
                                        <div className="admin-card-heading">
                                            <div><span className="admin-card-kicker">PERFORMANCE</span><h2>Sales over time</h2></div>
                                            <span className="admin-chart-total">{money(stats.totalSales)} total</span>
                                        </div>
                                        {salesOverTime.length ? (
                                            <div className="admin-chart">
                                                <svg aria-label="Sales over time line chart" role="img" viewBox="0 0 640 220" preserveAspectRatio="none">
                                                    <line x1="0" x2="640" y1="208" y2="208" />
                                                    <line x1="0" x2="640" y1="112" y2="112" />
                                                    <polyline points={chartPoints} />
                                                </svg>
                                                <div className="admin-chart-labels">
                                                    {salesOverTime.map((item, index) => (
                                                        <span key={`${item.period}-${index}`}>{item.period}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : <p className="admin-empty">No sales trend data available yet.</p>}
                                    </section>
                                    <section className="admin-card">
                                        <div className="admin-card-heading">
                                            <div><span className="admin-card-kicker">FULFILLMENT</span><h2>Recent orders</h2></div>
                                            <button className="admin-text-button" onClick={() => setSearchParams({ tab: "orders" })} type="button">View all →</button>
                                        </div>
                                        {createElement(OrdersTable, {
                                            compact: true,
                                            onDetails: setSelectedOrder,
                                            onStatusChange: changeOrderStatus,
                                            orders: recentOrders,
                                            busyOrderId,
                                        })}
                                    </section>
                                </>
                            )}
                        </section>
                    )}

                    {activeSection === "users" && (
                        <section className="admin-card" aria-labelledby="admin-users-heading">
                            <div className="admin-card-heading">
                                <div><span className="admin-card-kicker">ACCESS</span><h2 id="admin-users-heading">User management</h2></div>
                                <span className="admin-count">{users.length} accounts</span>
                            </div>
                            <div className="admin-filter-row admin-user-filters">
                                <label className="admin-field admin-search-field">
                                    <span>Search users</span>
                                    <input onChange={(event) => setUserSearch(event.target.value)} placeholder="Name or email" value={userSearch} />
                                </label>
                                <label className="admin-field">
                                    <span>Role</span>
                                    <select onChange={(event) => setUserRoleFilter(event.target.value)} value={userRoleFilter}>
                                        <option value="">All roles</option>
                                        <option value="user">Customer</option>
                                        <option value="sales_person">Seller</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                </label>
                                <button className="admin-button" disabled={loading.users} onClick={loadUsers} type="button">
                                    {loading.users ? "Searching…" : "Search"}
                                </button>
                            </div>
                            {errors.users && <p className="admin-error" role="alert">{errors.users}</p>}
                            {loading.users ? <SkeletonTable columns={4} label="Loading users" rows={5} /> : users.length === 0 ? (
                                <p className="admin-empty">No users match these filters.</p>
                            ) : (
                                <div className="admin-table-wrap">
                                    <table className="admin-table">
                                        <thead><tr><th scope="col">User</th><th scope="col">Joined</th><th scope="col">Current role</th><th scope="col">Update access</th><th scope="col">Account</th></tr></thead>
                                        <tbody>
                                            {users.map((targetUser) => {
                                                const ownAccount = targetUser._id === user?._id;
                                                const selectedRole = userRoleDrafts[targetUser._id] || targetUser.role;
                                                return (
                                                    <tr key={targetUser._id}>
                                                        <td data-label="User"><strong>{targetUser.username || "—"}</strong><small className="admin-cell-subtitle">{targetUser.email}</small></td>
                                                        <td data-label="Joined">{dateLabel(targetUser.createdAt)}</td>
                                                        <td data-label="Current role"><span className="admin-role-pill">{targetUser.role}</span></td>
                                                        <td data-label="Update access" className="admin-inline-actions">
                                                            <label className="admin-visually-hidden" htmlFor={`role-${targetUser._id}`}>Role for {targetUser.username || targetUser.email}</label>
                                                            <select
                                                                disabled={ownAccount || busyUserId === targetUser._id}
                                                                id={`role-${targetUser._id}`}
                                                                onChange={(event) => setUserRoleDrafts((current) => ({ ...current, [targetUser._id]: event.target.value }))}
                                                                value={selectedRole}
                                                            >
                                                                <option value="user">Customer</option><option value="sales_person">Sales</option><option value="admin">Admin</option>
                                                            </select>
                                                            <button
                                                                className="admin-button is-small"
                                                                disabled={ownAccount || selectedRole === targetUser.role || busyUserId === targetUser._id}
                                                                onClick={() => updateUserRole(targetUser)}
                                                                type="button"
                                                            >
                                                                {busyUserId === targetUser._id ? "Saving…" : "Save"}
                                                            </button>
                                                        </td>
                                                        <td data-label="Account" className="admin-inline-actions">
                                                            <button
                                                                className="admin-button is-secondary is-small"
                                                                disabled={ownAccount || targetUser.role === "admin" || busyUserId === targetUser._id}
                                                                onClick={() => setUserBlocked(targetUser)}
                                                                type="button"
                                                            >
                                                                {targetUser.isBlocked ? "Unblock" : "Block"}
                                                            </button>
                                                            <button
                                                                className="admin-text-button is-danger"
                                                                disabled={ownAccount || targetUser.role === "admin" || busyUserId === targetUser._id}
                                                                onClick={() => deleteUser(targetUser)}
                                                                type="button"
                                                            >
                                                                Delete
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    )}

                    {activeSection === "products" && (
                        <section className="admin-card" aria-labelledby="admin-products-heading">
                            <div className="admin-card-heading">
                                <div><span className="admin-card-kicker">CATALOG</span><h2 id="admin-products-heading">Product management</h2></div>
                                <span aria-live="polite" className="admin-count">
                                    {loading.products ? "Loading products…" : `${filteredProducts.length} ${filteredProducts.length === 1 ? "product" : "products"}`}
                                </span>
                            </div>
                            {errors.products && <p className="admin-error" role="alert">{errors.products}</p>}
                            <div className="admin-product-layout">
                                <form className="admin-product-form" onSubmit={submitProduct}>
                                    <h3>{editingProductId ? "Edit product" : "Create product"}</h3>
                                    <label className="admin-field"><span>Product name</span><input maxLength={120} onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))} required value={productForm.name} /></label>
                                    <label className="admin-field"><span>Description</span><textarea maxLength={2000} onChange={(event) => setProductForm((current) => ({ ...current, description: event.target.value }))} rows={3} value={productForm.description} /></label>
                                    <label className="admin-field"><span>Category</span>
                                        <select onChange={(event) => setProductForm((current) => ({ ...current, category: event.target.value }))} value={productForm.category}>
                                            <option value="">Choose category</option>{availableCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                                            {productForm.category && !availableCategories.includes(productForm.category) && <option value={productForm.category}>{productForm.category}</option>}
                                        </select>
                                    </label>
                                    <div className="admin-form-columns">
                                        <label className="admin-field"><span>Price</span><input min="0.01" onChange={(event) => setProductForm((current) => ({ ...current, price: event.target.value }))} required step="0.01" type="number" value={productForm.price} /></label>
                                        <label className="admin-field"><span>Quantity</span><input min="0" onChange={(event) => setProductForm((current) => ({ ...current, quantityForSale: event.target.value }))} required step="1" type="number" value={productForm.quantityForSale} /></label>
                                    </div>
                                    <label className="admin-field"><span>Image {editingProductId && <small>(leave blank to keep current image)</small>}</span>
                                        <input accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => setProductForm((current) => ({ ...current, image: event.target.files?.[0] || null }))} required={!editingProductId || !editingProductHasImage} type="file" />
                                    </label>
                                    <div className="admin-form-actions">
                                        <button className="admin-button" disabled={busyProduct} type="submit">{busyProduct ? "Saving…" : editingProductId ? "Save changes" : "Create product"}</button>
                                        {editingProductId && <button className="admin-button is-secondary" onClick={resetProductForm} type="button">Cancel</button>}
                                    </div>
                                </form>

                                <div className="admin-product-inventory">
                                    <div className="admin-filter-row">
                                        <label className="admin-field admin-search-field"><span>Search products</span><input onChange={(event) => setProductSearch(event.target.value)} placeholder="Name or description" value={productSearch} /></label>
                                        <label className="admin-field"><span>Category</span>
                                            <select onChange={(event) => setProductCategoryFilter(event.target.value)} value={productCategoryFilter}>
                                                <option value="">All categories</option>{availableCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                                            </select>
                                        </label>
                                        <label className="admin-field"><span>Seller</span>
                                            <select onChange={(event) => setProductSellerFilter(event.target.value)} value={productSellerFilter}>
                                                <option value="">All sellers</option>{productSellers.map((seller) => <option key={seller.id} value={seller.id}>{seller.name}</option>)}
                                            </select>
                                        </label>
                                    </div>
                                    {loading.products ? <SkeletonList className="skeleton-admin-products" count={4} label="Loading products" /> : products.length === 0 ? (
                                        errors.products ? null : <p className="admin-empty">There are no products in the catalog yet. Add the first one using the form.</p>
                                    ) : filteredProducts.length === 0 ? (
                                        <p className="admin-empty">No products match these filters.</p>
                                    ) : (
                                        <div className="admin-product-list">
                                            {filteredProducts.map((product) => (
                                                <article className="admin-product-row" key={product._id}>
                                                    {product.imageUrl ? <img alt="" loading="lazy" src={product.imageUrl} /> : <div aria-hidden="true" className="admin-product-placeholder">YM</div>}
                                                    <div className="admin-product-copy">
                                                        <h3>{product.name}</h3><p>{product.category || "Other"} · {product.seller?.username || product.brand || "Seller"}</p>
                                                        <strong>{money(product.price)}</strong>
                                                    </div>
                                                    <div className="admin-product-actions">
                                                        <button className="admin-text-button" onClick={() => editProduct(product)} type="button">Edit</button>
                                                        <button className="admin-text-button is-danger" onClick={() => deleteProduct(product)} type="button">Delete</button>
                                                    </div>
                                                </article>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>
                    )}

                    {activeSection === "orders" && (
                        <section className="admin-card" aria-labelledby="admin-orders-heading">
                            <div className="admin-card-heading">
                                <div><span className="admin-card-kicker">FULFILLMENT</span><h2 id="admin-orders-heading">Orders</h2></div>
                                <span className="admin-count">{orders.length} orders</span>
                            </div>
                            <div className="admin-filter-row admin-order-filters">
                                <label className="admin-field"><span>Status</span><select onChange={(event) => setOrderStatus(event.target.value)} value={orderStatus}><option value="">All statuses</option><option value="placed">Placed</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label>
                                <label className="admin-field"><span>From</span><input onChange={(event) => setOrderFrom(event.target.value)} type="date" value={orderFrom} /></label>
                                <label className="admin-field"><span>To</span><input onChange={(event) => setOrderTo(event.target.value)} type="date" value={orderTo} /></label>
                                <button className="admin-button" disabled={loading.orders} onClick={loadOrders} type="button">{loading.orders ? "Filtering…" : "Apply filters"}</button>
                            </div>
                            {errors.orders && <p className="admin-error" role="alert">{errors.orders}</p>}
                            {loading.orders ? <SkeletonTable columns={5} label="Loading orders" rows={5} /> : createElement(OrdersTable, {
                                onDetails: setSelectedOrder,
                                onStatusChange: changeOrderStatus,
                                orders,
                                busyOrderId,
                            })}
                        </section>
                    )}

                    {activeSection === "categories" && (
                        <section className="admin-card" aria-labelledby="admin-categories-heading">
                            <div className="admin-card-heading">
                                <div><span className="admin-card-kicker">CATALOG ORGANIZATION</span><h2 id="admin-categories-heading">Categories</h2></div>
                                <span className="admin-count">{categories.length} categories</span>
                            </div>
                            {errors.categories && <p className="admin-error" role="alert">{errors.categories}</p>}
                            <form className="admin-category-add" onSubmit={addCategory}>
                                <label className="admin-field"><span>Add category</span><input maxLength={100} onChange={(event) => setCategoryName(event.target.value)} placeholder="For example, Home & Living" required value={categoryName} /></label>
                                <button className="admin-button" disabled={busyCategory} type="submit">{busyCategory ? "Adding…" : "Add category"}</button>
                            </form>
                            {loading.categories ? <SkeletonList className="skeleton-admin-categories" count={4} label="Loading categories" /> : categories.length === 0 ? (
                                <p className="admin-empty">No categories yet. Add one above.</p>
                            ) : (
                                <ul className="admin-category-list">
                                    {categories.map((category) => (
                                        <li key={category._id}>
                                            {editingCategoryId === category._id ? (
                                                <form className="admin-category-edit" onSubmit={(event) => { event.preventDefault(); saveCategoryName(category); }}>
                                                    <label className="admin-visually-hidden" htmlFor={`category-${category._id}`}>Rename category</label>
                                                    <input id={`category-${category._id}`} maxLength={100} onChange={(event) => setEditingCategoryName(event.target.value)} required value={editingCategoryName} />
                                                    <button className="admin-text-button" disabled={busyCategoryId === category._id} type="submit">Save</button>
                                                    <button className="admin-text-button is-muted" onClick={() => setEditingCategoryId("")} type="button">Cancel</button>
                                                </form>
                                            ) : (
                                                <>
                                                    <strong>{category.name}</strong>
                                                    <div><button className="admin-text-button" onClick={() => { setEditingCategoryId(category._id); setEditingCategoryName(category.name); }} type="button">Rename</button>
                                                        <button className="admin-text-button is-danger" disabled={busyCategoryId === category._id} onClick={() => deleteCategory(category)} type="button">Delete</button></div>
                                                </>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}

                    {activeSection === "reports" && (
                        <section aria-label="Store reports">
                            {errors.stats && <p className="admin-error" role="alert">{errors.stats}</p>}
                            {loading.stats ? <AdminOverviewSkeleton reports /> : (
                                <div className="admin-report-grid">
                                    <section className="admin-card">
                                        <div className="admin-card-heading"><div><span className="admin-card-kicker">LEADERS</span><h2>Top sellers</h2></div></div>
                                        {salesBySeller.length ? <ol className="admin-ranked-list">{salesBySeller.map((seller, index) => <li key={`${seller.name}-${index}`}><span className="admin-rank">{String(index + 1).padStart(2, "0")}</span><strong>{seller.name}</strong><b>{money(seller.revenue)}</b></li>)}</ol> : <p className="admin-empty">No seller sales to report.</p>}
                                    </section>
                                    <section className="admin-card">
                                        <div className="admin-card-heading"><div><span className="admin-card-kicker">LEADERS</span><h2>Top products</h2></div><button className="admin-button is-secondary is-small" disabled={!topProducts.length} onClick={exportCsv} type="button">Export CSV</button></div>
                                        {topProducts.length ? <ol className="admin-ranked-list">{topProducts.map((product, index) => <li key={`${product.name}-${index}`}><span className="admin-rank">{String(index + 1).padStart(2, "0")}</span><strong>{product.name}<small>{product.quantitySold} sold</small></strong><b>{money(product.revenue)}</b></li>)}</ol> : <p className="admin-empty">No product sales to report.</p>}
                                    </section>
                                    <section className="admin-card">
                                        <div className="admin-card-heading"><div><span className="admin-card-kicker">INVENTORY</span><h2>Low-stock alerts</h2></div><span className="admin-count">{lowStockProducts.length} items</span></div>
                                        {lowStockProducts.length ? <ul className="admin-low-stock">{lowStockProducts.map((product) => <li key={product._id}><strong>{product.name}</strong><span>{product.stock} remaining</span></li>)}</ul> : <p className="admin-empty">No low-stock products.</p>}
                                    </section>
                                    <section className="admin-card">
                                        <div className="admin-card-heading"><div><span className="admin-card-kicker">ADMINISTRATION</span><h2>Role activity</h2></div></div>
                                        {activityLog.length ? <ol className="admin-activity-list">{activityLog.map((entry, index) => <li key={`${entry.createdAt}-${index}`}><span aria-hidden="true" className="admin-activity-dot" /><div><p><strong>{entry.actorName || "Admin"}</strong> changed <strong>{entry.targetName || "a user"}</strong> from {entry.fromRole} to {entry.toRole}</p><time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time></div></li>)}</ol> : <p className="admin-empty">No role changes recorded.</p>}
                                    </section>
                                </div>
                            )}
                        </section>
                    )}
                </div>

                <footer className="admin-dashboard-footer">
                    <span>YOURMART ADMIN</span>
                    {createElement(Link, { to: "/admin/sales-role-requests" }, "Review seller access requests ", createElement("span", { "aria-hidden": "true" }, "→"))}
                </footer>
            </div>

            {selectedOrder && (
                <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrder(null); }}>
                    <section aria-labelledby="admin-order-modal-title" aria-modal="true" className="admin-order-modal" role="dialog">
                        <div className="admin-modal-heading">
                            <div><span className="admin-card-kicker">ORDER DETAILS</span><h2 id="admin-order-modal-title">Order #{String(selectedOrder._id).slice(-8).toUpperCase()}</h2></div>
                            <button aria-label="Close order details" className="admin-modal-close" onClick={() => setSelectedOrder(null)} type="button">×</button>
                        </div>
                        <dl className="admin-order-summary">
                            <div><dt>Customer</dt><dd>{selectedOrder.user?.username || "—"}</dd></div>
                            <div><dt>Email</dt><dd>{selectedOrder.user?.email || "—"}</dd></div>
                            <div><dt>Placed</dt><dd>{selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString() : "—"}</dd></div>
                            <div><dt>Status</dt><dd><span className={`admin-status-pill is-${selectedOrder.status}`}>{selectedOrder.status}</span></dd></div>
                            <div><dt>Payment method</dt><dd>{selectedOrder.paymentProvider === "test" ? "Demo simulator (no charge)" : selectedOrder.paymentProvider || "—"}</dd></div>
                            <div><dt>Payment status</dt><dd>{selectedOrder.paymentStatus === "simulated" ? "Simulated — no payment processed" : selectedOrder.paymentStatus || "—"}</dd></div>
                            <div><dt>Payment reference</dt><dd>{selectedOrder.paymentReference || selectedOrder.razorpayPaymentId || "—"}</dd></div>
                            {selectedOrder.shippingAddress && (
                                <div>
                                    <dt>Deliver to</dt>
                                    <dd>
                                        {selectedOrder.shippingAddress.recipientName}<br />
                                        {selectedOrder.shippingAddress.street}, {selectedOrder.shippingAddress.city}<br />
                                        {selectedOrder.shippingAddress.state} {selectedOrder.shippingAddress.postalCode}<br />
                                        {selectedOrder.shippingAddress.country} · {selectedOrder.shippingAddress.phone}
                                    </dd>
                                </div>
                            )}
                        </dl>
                        <h3>Items</h3>
                        <ul className="admin-order-items">
                            {(selectedOrder.items || []).map((item, index) => (
                                <li key={`${item.name}-${index}`}><span><strong>{item.name}</strong><small>Seller: {item.seller?.username || "—"} · Qty {item.quantity}</small></span><b>{money(Number(item.price) * Number(item.quantity))}</b></li>
                            ))}
                        </ul>
                        <div className="admin-order-total"><span>Total</span><strong>{money(selectedOrder.totalAmount)}</strong></div>
                        {selectedOrder.status === "placed" && (
                            <div className="admin-modal-actions">
                                <button className="admin-button" disabled={busyOrderId === selectedOrder._id} onClick={() => changeOrderStatus(selectedOrder, "shipped")} type="button">Mark shipped</button>
                                <button className="admin-button is-danger-button" disabled={busyOrderId === selectedOrder._id} onClick={() => changeOrderStatus(selectedOrder, "cancelled")} type="button">Cancel order</button>
                            </div>
                        )}
                        {selectedOrder.status === "shipped" && (
                            <div className="admin-modal-actions">
                                <button className="admin-button" disabled={busyOrderId === selectedOrder._id} onClick={() => changeOrderStatus(selectedOrder, "delivered")} type="button">Mark delivered</button>
                                <button className="admin-button is-danger-button" disabled={busyOrderId === selectedOrder._id} onClick={() => changeOrderStatus(selectedOrder, "cancelled")} type="button">Cancel order</button>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </main>
    );
}

export default AdminDashboard;
