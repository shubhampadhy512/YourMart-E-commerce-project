import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./RoleWorkspace.css";

const roleNames = {
    admin: "Admin",
    sales_person: "Sales Person",
    user: "User",
};

function WorkspaceCard({ title, description, to, unavailable = false }) {
    const content = (
        <>
            <span className="workspace-card-status">
                {unavailable ? "Not connected" : "Open"}
            </span>
            <h2>{title}</h2>
            <p>{description}</p>
        </>
    );

    return unavailable ? (
        <article className="workspace-card workspace-card-disabled" aria-disabled="true">
            {content}
        </article>
    ) : (
        <Link className="workspace-card" to={to}>
            {content}
        </Link>
    );
}

function RoleWorkspace() {
    const { user } = useAuth();
    const role = user?.role;

    return (
        <main className="role-workspace">
            <header className="workspace-heading">
                <span className="workspace-eyebrow">{roleNames[role] || "YourMart"} workspace</span>
                <h1>Welcome{user?.username ? `, ${user.username}` : ""}</h1>
                <p>Your available tools are based on your account role.</p>
            </header>

            {role === "sales_person" && (
                <section className="workspace-grid" aria-label="Sales Person tools">
                    <WorkspaceCard
                        title="My products"
                        description="Create, update, and remove products in your own inventory."
                        to="/sales/products"
                    />
                    <WorkspaceCard
                        title="Sales and orders"
                        description="Sales-person order and sales reporting is not available from the current backend."
                        unavailable
                    />
                </section>
            )}

            {role === "admin" && (
                <section className="workspace-grid" aria-label="Admin tools">
                    <WorkspaceCard
                        title="Product administration"
                        description="The current product API only exposes an account's own inventory, not the full catalog."
                        unavailable
                    />
                    <WorkspaceCard
                        title="User management"
                        description="No admin user-management API is connected yet."
                        unavailable
                    />
                    <WorkspaceCard
                        title="Orders"
                        description="Order data and order-management APIs are not available yet."
                        unavailable
                    />
                </section>
            )}

            {role === "user" && (
                <section className="workspace-grid" aria-label="Customer tools">
                    <WorkspaceCard
                        title="Continue shopping"
                        description="Browse the current storefront and explore the product catalog."
                        to="/"
                    />
                    <WorkspaceCard
                        title="Shopping cart"
                        description="Review products currently in your cart."
                        to="/addcart"
                    />
                    <WorkspaceCard
                        title="Order history"
                        description="Order history is not connected to a backend API yet."
                        unavailable
                    />
                </section>
            )}
        </main>
    );
}

export default RoleWorkspace;
