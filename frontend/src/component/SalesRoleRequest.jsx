import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/useAuth";
import { SkeletonBlock } from "./Skeletons";
import { useToast } from "../context/ToastContext";
import "./SellerRoleRequests.css";

function SalesRoleRequest() {
    const [request, setRequest] = useState(null);
    const [application, setApplication] = useState({
        businessName: "",
        productCategory: "",
        message: "",
        contactPhone: "",
        agreedToSellerGuidelines: false,
    });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const { refreshSession } = useAuth();
    const navigate = useNavigate();
    const showToast = useToast();

    useEffect(() => {
        let isActive = true;

        apiRequest("/api/v1/user/sales-role-request")
            .then((result) => {
                if (!isActive) return;
                const currentRequest = result.request || null;
                setRequest(currentRequest);
                if (currentRequest?.status === "rejected") {
                    setApplication({
                        businessName: currentRequest.businessName || "",
                        productCategory: currentRequest.productCategory || "",
                        message: currentRequest.message || "",
                        contactPhone: currentRequest.contactPhone || "",
                        agreedToSellerGuidelines: false,
                    });
                }
            })
            .catch((requestError) => {
                if (isActive) {
                    setError(requestError instanceof Error
                        ? requestError.message
                        : "Unable to load your seller access request.");
                }
            })
            .finally(() => {
                if (isActive) setLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, []);

    const submitRequest = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError("");
        setNotice("");

        try {
            const result = await apiRequest("/api/v1/user/sales-role-request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(application),
            });
            setRequest(result.request);
            setApplication({
                businessName: "",
                productCategory: "",
                message: "",
                contactPhone: "",
                agreedToSellerGuidelines: false,
            });
            setNotice(result.message || "Your request has been sent to the admin.");
            showToast(result.message || "Your seller access request has been sent.");
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to send your seller access request.");
        } finally {
            setSubmitting(false);
        }
    };

    const refreshSellerAccess = async () => {
        await refreshSession();
        navigate("/dashboard");
    };

    const canSubmit = !request || request.status === "rejected";
    const updateApplication = (event) => {
        const { name, value, checked, type } = event.target;
        setApplication((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    return (
        <main className="seller-request-page">
            <section className="seller-request-shell">
                <button
                    className="seller-request-back"
                    onClick={() => navigate("/dashboard")}
                    type="button"
                >
                    ← Back to dashboard
                </button>
                <header className="seller-request-heading">
                    <span className="seller-request-eyebrow">YOURMART / SELLER ACCESS</span>
                    <h1>Start selling on YourMart</h1>
                    <p>Send a request to an administrator. Selling tools become available after approval.</p>
                </header>

                <section className="seller-request-card" aria-labelledby="seller-request-title">
                    <h2 id="seller-request-title">Seller access request</h2>
                    {loading ? (
                        <div className="seller-request-skeleton" role="status" aria-label="Loading seller access request">
                            <SkeletonBlock />
                            <SkeletonBlock />
                        </div>
                    ) : (
                        <>
                            {request && (
                                <div className={`seller-request-status is-${request.status}`}>
                                    <strong>Status: {request.status}</strong>
                                    {request.status === "pending" && (
                                        <p>Your request is waiting for an administrator to review it.</p>
                                    )}
                                    {request.status === "approved" && (
                                        <>
                                            <p>Your seller access has been approved.</p>
                                            <button
                                                className="seller-request-button"
                                                onClick={refreshSellerAccess}
                                                type="button"
                                            >
                                                Continue to dashboard
                                            </button>
                                        </>
                                    )}
                                    {request.status === "rejected" && (
                                        <p>
                                            Your last request was not approved.
                                            {request.reviewNote ? ` Admin note: ${request.reviewNote}` : ""}
                                        </p>
                                    )}
                                </div>
                            )}

                            {canSubmit && (
                                <form className="seller-request-form" onSubmit={submitRequest}>
                                    <label htmlFor="seller-business-name">
                                        Shop / business name <span>Required</span>
                                    </label>
                                    <input
                                        autoComplete="organization"
                                        id="seller-business-name"
                                        maxLength={60}
                                        minLength={3}
                                        name="businessName"
                                        onChange={updateApplication}
                                        required
                                        type="text"
                                        value={application.businessName}
                                    />

                                    <label htmlFor="seller-product-category">
                                        Product category you'll sell <span>Optional</span>
                                    </label>
                                    <select
                                        id="seller-product-category"
                                        name="productCategory"
                                        onChange={updateApplication}
                                        value={application.productCategory}
                                    >
                                        <option value="">Choose a category</option>
                                        <option value="Electronics">Electronics</option>
                                        <option value="Fashion">Fashion</option>
                                        <option value="Home">Home</option>
                                        <option value="Beauty">Beauty</option>
                                        <option value="Sports">Sports</option>
                                        <option value="Books">Books</option>
                                        <option value="Toys">Toys</option>
                                        <option value="Food & Grocery">Food &amp; Grocery</option>
                                        <option value="Other">Other</option>
                                    </select>

                                    <label htmlFor="seller-request-message">
                                        Why do you want to sell? <span>Optional</span>
                                    </label>
                                    <textarea
                                        aria-describedby="seller-reason-counter"
                                        id="seller-request-message"
                                        maxLength={300}
                                        name="message"
                                        onChange={updateApplication}
                                        placeholder="Tell the admin what you plan to sell."
                                        rows={4}
                                        value={application.message}
                                    />
                                    <span
                                        className="seller-request-character-count"
                                        id="seller-reason-counter"
                                        aria-live="polite"
                                    >
                                        {application.message.length}/300 characters
                                    </span>

                                    <label htmlFor="seller-contact-phone">
                                        Contact phone <span>Optional</span>
                                    </label>
                                    <input
                                        autoComplete="tel"
                                        id="seller-contact-phone"
                                        maxLength={32}
                                        name="contactPhone"
                                        onChange={updateApplication}
                                        type="tel"
                                        value={application.contactPhone}
                                    />

                                    <label className="seller-request-guidelines" htmlFor="seller-guidelines">
                                        <input
                                            checked={application.agreedToSellerGuidelines}
                                            id="seller-guidelines"
                                            name="agreedToSellerGuidelines"
                                            onChange={updateApplication}
                                            required
                                            type="checkbox"
                                        />
                                        <span>I agree to the seller guidelines</span>
                                    </label>

                                    <button
                                        className="seller-request-button"
                                        disabled={submitting}
                                        type="submit"
                                    >
                                        {submitting ? "Sending request…" : request ? "Send another request" : "Send request"}
                                    </button>
                                </form>
                            )}
                        </>
                    )}

                    {error && <p className="seller-request-error" role="alert">{error}</p>}
                    {notice && <p className="seller-request-notice" role="status">{notice}</p>}
                </section>
            </section>
        </main>
    );
}

export default SalesRoleRequest;
