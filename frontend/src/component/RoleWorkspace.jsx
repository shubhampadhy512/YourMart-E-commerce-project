import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { useAuth } from "../context/AuthContext";
import "./RoleWorkspace.css";

const workspaces = {
    admin: {
        label: "Administrator",
        eyebrow: "STORE OPERATIONS",
        heading: "Your store, your overview",
        description: "Manage the YourMart experience from one focused workspace.",
        cards: [
            {
                title: "Dashboard overview",
                description: "Review sales, orders, users, products, and stock alerts.",
                to: "/admin?tab=overview",
            },
            {
                title: "User management",
                description: "Search accounts and safely update their roles.",
                to: "/admin?tab=users",
            },
            {
                title: "Product management",
                description: "Manage products across every seller account.",
                to: "/admin?tab=products",
            },
            {
                title: "Order management",
                description: "Review orders and update their delivery status.",
                to: "/admin?tab=orders",
            },
            {
                title: "Categories and reports",
                description: "Manage categories, reports, and inventory alerts.",
                to: "/admin?tab=categories",
            },
            {
                title: "Seller access requests",
                description: "Review customer requests to start selling on YourMart.",
                to: "/admin/sales-role-requests",
            },
        ],
    },
    sales_person: {
        label: "Sales Person",
        eyebrow: "SALES WORKSPACE",
        heading: "Your selling workspace",
        description: "Keep your products and sales tools close at hand.",
        cards: [
            {
                title: "My products",
                description: "Create, update, and remove products in your inventory.",
                to: "/sales/products",
            },
            {
                title: "Sales and orders",
                description: "Review orders containing products from your inventory.",
                unavailable: true,
            },
        ],
    },
    user: {
        label: "Customer",
        eyebrow: "YOUR ACCOUNT",
        heading: "Everything you need, in one place",
        description: "Pick up where you left off and keep your shopping organized.",
        cards: [
            {
                title: "Continue shopping",
                description: "Browse the storefront and explore available products.",
                to: "/",
            },
            {
                title: "Shopping cart",
                description: "Review the products you have added to your cart.",
                to: "/addcart",
            },
            {
                title: "Order history",
                description: "View your past orders and track their status.",
                unavailable: true,
            },
            {
                title: "Request seller access",
                description: "Ask an administrator to enable product-selling access for your account.",
                to: "/sales-role-request",
            },
        ],
    },
};

function WorkspaceCard({ card, index }) {
    const content = (
        <>
            <div className="workspace-card-topline">
                <span className="workspace-card-index">{index}</span>
                <span className={`workspace-card-status${card.unavailable ? " is-unavailable" : ""}`}>
                    {card.unavailable ? "Not connected" : "Available"}
                </span>
            </div>
            <h3>{card.title}</h3>
            <p>{card.description}</p>
            <span className="workspace-card-action">
                {card.unavailable ? "Coming soon" : "Open workspace"}
                <span aria-hidden="true">{card.unavailable ? "·" : "→"}</span>
            </span>
        </>
    );

    return card.unavailable ? (
        <article className="workspace-card workspace-card-disabled" aria-disabled="true">
            {content}
        </article>
    ) : (
        <Link className="workspace-card" to={card.to}>
            {content}
        </Link>
    );
}

function RoleWorkspace() {
    const { user } = useAuth();
    const workspace = workspaces[user?.role];
    const rootRef = useRef(null);

    useLayoutEffect(() => {
        let isActive = true;
        let media;
        let context;

        import("gsap/ScrollTrigger")
            .then(({ ScrollTrigger }) => {
                if (!isActive) return;

                gsap.registerPlugin(ScrollTrigger);
                context = gsap.context(() => {
                    media = gsap.matchMedia();
                    media.add("(prefers-reduced-motion: no-preference)", () => {
                        gsap.utils.toArray(".workspace-card", rootRef.current).forEach((card, index) => {
                            gsap.from(card, {
                                autoAlpha: 0,
                                y: 24,
                                duration: 0.65,
                                delay: index * 0.06,
                                ease: "power3.out",
                                scrollTrigger: {
                                    trigger: card,
                                    start: "top 88%",
                                    once: true,
                                },
                            });
                        });
                    });
                }, rootRef);
            })
            .catch((error) => {
                if (isActive) {
                    console.error("Unable to load dashboard scroll animations.", error);
                }
            });

        return () => {
            isActive = false;
            media?.revert();
            context?.revert();
        };
    }, []);

    if (!workspace) {
        return (
            <main className="role-workspace">
                <p className="role-route-status" role="alert">
                    This account does not have a configured workspace.
                </p>
            </main>
        );
    }

    const displayName = user?.username || user?.email || "there";

    return (
        <main className="role-workspace" ref={rootRef}>
            <div className="workspace-shell">
                <header className="workspace-hero">
                    <div className="workspace-hero-copy">
                        <span className="workspace-eyebrow">YOURMART / {workspace.eyebrow}</span>
                        <h1>Welcome back, <span>{displayName}</span></h1>
                        <p>{workspace.description}</p>
                    </div>
                    <aside className="workspace-profile" aria-label="Signed-in account">
                        <span className="workspace-avatar" aria-hidden="true">
                            {displayName.charAt(0).toUpperCase()}
                        </span>
                        <span className="workspace-profile-copy">
                            <small>Signed in as</small>
                            <strong>{user?.username || user?.email}</strong>
                            <span className="workspace-role-badge">{workspace.label}</span>
                        </span>
                    </aside>
                    <span className="workspace-hero-decoration" aria-hidden="true">Y</span>
                </header>

                <section className="workspace-content" aria-labelledby="workspace-section-title">
                    <div className="workspace-section-heading">
                        <div>
                            <span className="workspace-section-eyebrow">{workspace.eyebrow}</span>
                            <h2 id="workspace-section-title">{workspace.heading}</h2>
                        </div>
                        <span className="workspace-tool-count">
                            {workspace.cards.length} {workspace.cards.length === 1 ? "tool" : "tools"}
                        </span>
                    </div>

                    <div className="workspace-grid">
                        {workspace.cards.map((card, index) => (
                            <WorkspaceCard
                                card={card}
                                index={String(index + 1).padStart(2, "0")}
                                key={card.title}
                            />
                        ))}
                    </div>

                    <footer className="workspace-footer">
                        <span className="workspace-footer-mark" aria-hidden="true">Y</span>
                        <p>Your permissions are based on the role assigned to your account.</p>
                        {user?.role === "user" ? (
                            <Link to="/">Explore the store <span aria-hidden="true">→</span></Link>
                        ) : (
                            <span className="workspace-footer-role">{workspace.label} workspace</span>
                        )}
                    </footer>
                </section>
            </div>
        </main>
    );
}

export default RoleWorkspace;
