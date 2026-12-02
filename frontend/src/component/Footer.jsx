import { Link } from "react-router-dom";
import "./Footer.css";

const footerGroups = [
    {
        title: "Explore",
        links: [
            { label: "Shop", to: "/" },
            { label: "Cart", to: "/addcart" },
        ],
    },
    {
        title: "Your account",
        links: [
            { label: "Dashboard", to: "/dashboard" },
            { label: "Seller access", to: "/sales-role-request" },
        ],
    },
];

function Footer() {
    const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

    return (
        <footer className="site-footer">
            <button className="site-footer-top" onClick={scrollToTop} type="button">
                Back to top <span aria-hidden="true">↑</span>
            </button>
            <div className="site-footer-main">
                <div className="site-footer-brand">
                    <Link aria-label="YourMart home" className="site-footer-logo" to="/">
                        <span aria-hidden="true">Y</span>
                        <strong>YourMart</strong>
                    </Link>
                    <p>Everyday essentials and thoughtful finds, all in one place.</p>
                </div>
                <div className="site-footer-groups">
                    {footerGroups.map((group) => (
                        <section aria-label={group.title} className="site-footer-group" key={group.title}>
                            <h2>{group.title}</h2>
                            {group.links.map((link) => (
                                <Link key={link.to} to={link.to}>{link.label}</Link>
                            ))}
                        </section>
                    ))}
                </div>
            </div>
            <div className="site-footer-bottom">
                <span>© {new Date().getFullYear()} YourMart. All rights reserved.</span>
                <span>Thoughtful finds for everyday living.</span>
            </div>
        </footer>
    );
}

export default Footer;
