import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, BriefcaseBusiness, Inbox, UserRound } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import { SkeletonList } from "./Skeletons";
import "./SellerRoleRequests.css";

function AdminSalesRoleRequests() {
    const [requests, setRequests] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(true);
    const [status, setStatus] = useState("pending");
    const [reviewNotes, setReviewNotes] = useState({});
    const [loading, setLoading] = useState(true);
    const [busyUserId, setBusyUserId] = useState("");
    const [markingAlerts, setMarkingAlerts] = useState(false);
    const [error, setError] = useState("");
    const [notificationError, setNotificationError] = useState("");
    const [notice, setNotice] = useState("");
    const navigate = useNavigate();
    const showToast = useToast();

    useEffect(() => {
        let isActive = true;
        apiRequest(`/api/v1/user/admin/sales-role-requests?status=${status}`)
            .then((result) => {
                if (isActive) setRequests(result.requests || []);
            })
            .catch((requestError) => {
                if (isActive) {
                    setError(requestError instanceof Error
                        ? requestError.message
                        : "Unable to load seller access requests.");
                }
            })
            .finally(() => {
                if (isActive) setLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [status]);

    useEffect(() => {
        let isActive = true;
        apiRequest("/api/v1/user/notification")
            .then((result) => {
                if (isActive) {
                    setNotifications((result.info || []).filter(
                        (notification) => notification.type === "SalesRoleRequest"
                    ));
                }
            })
            .catch((requestError) => {
                if (isActive) {
                    setNotificationError(requestError instanceof Error
                        ? requestError.message
                        : "Unable to load seller access notifications.");
                }
            })
            .finally(() => {
                if (isActive) setNotificationsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, []);

    const markNotificationsRead = async () => {
        setMarkingAlerts(true);
        setNotificationError("");
        try {
            const result = await apiRequest(
                "/api/v1/user/admin/sales-role-requests/notifications/read",
                { method: "PATCH" }
            );
            setNotifications((current) => current.map((notification) => ({
                ...notification,
                isRead: true,
            })));
            setNotice(result.message);
            showToast(result.message || "Notifications marked as read.");
        } catch (requestError) {
            setNotificationError(requestError instanceof Error
                ? requestError.message
                : "Unable to mark seller access notifications as read.");
        } finally {
            setMarkingAlerts(false);
        }
    };

    const reviewRequest = async (userId, decision) => {
        setBusyUserId(userId);
        setError("");
        setNotice("");

        try {
            const result = await apiRequest(
                `/api/v1/user/admin/sales-role-requests/${userId}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        decision,
                        reviewNote: reviewNotes[userId] || "",
                    }),
                }
            );
            setNotice(result.message);
            showToast(result.message || `Seller request ${decision}.`);
            if (status === "pending") {
                setRequests((current) => current.filter((request) => request.userId !== userId));
            } else {
                setRequests((current) => current.map((request) => (
                    request.userId === userId
                        ? { ...request, ...result.request, role: result.user.role }
                        : request
                )));
            }
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to review this request.");
        } finally {
            setBusyUserId("");
        }
    };

    return (
        <main className="seller-request-page is-admin-request-page">
            <section className="seller-request-shell">
                <header className="seller-request-heading admin-requests-hero">
                    <div className="admin-requests-hero-copy">
                        <span className="seller-request-eyebrow">YOURMART / ADMIN WORKSPACE</span>
                        <h1>Seller access requests</h1>
                        <p>Review applications, learn about each business, and decide who can sell on YourMart.</p>
                    </div>
                    <button
                        className="admin-requests-back"
                        onClick={() => navigate("/admin?tab=overview")}
                        type="button"
                    >
                        <ArrowLeft aria-hidden="true" size={17} />
                        Admin dashboard
                    </button>
                </header>

                <div className="admin-requests-columns">
                    <aside className="seller-request-alerts" aria-labelledby="seller-request-alert-title">
                        <div className="seller-request-list-heading admin-notification-heading">
                            <div className="admin-section-title">
                                <span className="admin-section-icon"><Bell aria-hidden="true" size={18} /></span>
                                <div>
                                    <span className="admin-section-eyebrow">INBOX</span>
                                    <h2 id="seller-request-alert-title">Seller requests</h2>
                                </div>
                            </div>
                            {notifications.some((notification) => !notification.isRead) && (
                                <button
                                    className="admin-notification-action"
                                    disabled={markingAlerts}
                                    onClick={markNotificationsRead}
                                    type="button"
                                >
                                    {markingAlerts ? "Marking…" : "Mark all read"}
                                </button>
                            )}
                        </div>
                        {notifications.some((notification) => !notification.isRead) && (
                            <p className="admin-inbox-unread-count">
                                {notifications.filter((notification) => !notification.isRead).length} unread notifications
                            </p>
                        )}
                        {notificationError && (
                            <p className="seller-request-error" role="alert">{notificationError}</p>
                        )}
                        {notificationsLoading ? (
                            <SkeletonList className="skeleton-inbox-list" count={3} label="Loading your inbox" />
                        ) : notifications.length ? (
                            <div className="admin-inbox-list">
                                {notifications.slice(0, 8).map((notification) => (
                                    <article className={`admin-inbox-item${notification.isRead ? "" : " is-unread"}`} key={notification._id}>
                                        <span className="admin-inbox-item-icon"><Bell aria-hidden="true" size={15} /></span>
                                        <div>
                                            <p>{notification.message}</p>
                                            <time dateTime={notification.createdAt}>
                                                {new Date(notification.createdAt).toLocaleString()}
                                            </time>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="admin-inbox-empty" role="status">
                                <span><Inbox aria-hidden="true" size={22} /></span>
                                <strong>Inbox is clear</strong>
                                <p>Seller request notifications will show up here.</p>
                            </div>
                        )}
                    </aside>

                    <section className="seller-request-card" aria-labelledby="admin-request-title">
                    <div className="seller-request-list-heading admin-applications-heading">
                        <div>
                            <span className="admin-section-eyebrow">SELLER ONBOARDING</span>
                            <h2 id="admin-request-title">Applications</h2>
                            <p>Review submitted business details and manage seller access.</p>
                        </div>
                        <div className="admin-applications-controls">
                            <span className="admin-applications-count">{requests.length} shown</span>
                        <label>
                            <span className="seller-request-visually-hidden">Filter requests by status</span>
                            <select
                                onChange={(event) => {
                                    setLoading(true);
                                    setError("");
                                    setStatus(event.target.value);
                                }}
                                value={status}
                            >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                                <option value="all">All requests</option>
                            </select>
                        </label>
                        </div>
                    </div>

                    {error && <p className="seller-request-error" role="alert">{error}</p>}
                    {notice && <p className="seller-request-notice" role="status">{notice}</p>}
                    {loading ? (
                        <SkeletonList className="skeleton-requests" count={4} label="Loading seller requests" />
                    ) : requests.length === 0 ? (
                        <div className="admin-request-empty" role="status">
                            <span><Inbox aria-hidden="true" size={25} /></span>
                            <h3>No {status === "all" ? "" : `${status} `}applications</h3>
                            <p>
                                {status === "pending"
                                    ? "New seller applications will appear here when customers request access."
                                    : "Try another status filter to view seller applications."}
                            </p>
                        </div>
                    ) : (
                        <div className="seller-request-list">
                            {requests.map((request) => (
                                <article className="seller-request-item admin-application-card" key={request.userId}>
                                    <div className="seller-request-item-heading">
                                        <div className="admin-applicant">
                                            <span className="admin-applicant-avatar"><UserRound aria-hidden="true" size={19} /></span>
                                            <div>
                                            <h3>{request.username}</h3>
                                            <p>{request.email}</p>
                                            </div>
                                        </div>
                                        <span className={`seller-request-pill is-${request.status}`}>
                                            {request.status}
                                        </span>
                                    </div>
                                    <div className="seller-request-details">
                                        <div><span>Business name</span><p><BriefcaseBusiness aria-hidden="true" size={15} />{request.businessName || "Not provided"}</p></div>
                                        <div><span>Product category</span><p>{request.productCategory || "Not specified"}</p></div>
                                        <div><span>Contact phone</span><p>{request.contactPhone || "Not provided"}</p></div>
                                        <div><span>Seller guidelines</span><p>{request.agreedToSellerGuidelines ? "Accepted" : "Not accepted"}</p></div>
                                    </div>
                                    <div className="admin-application-reason">
                                        <span>Why they want to sell</span>
                                        <p>{request.message || "No reason provided."}</p>
                                    </div>
                                    <p className="seller-request-date">
                                        Requested {new Date(request.requestedAt).toLocaleString()}
                                    </p>
                                    {request.status === "pending" && (
                                        <>
                                            <label className="seller-request-review-label" htmlFor={`review-${request.userId}`}>
                                                Admin note <span>Optional</span>
                                            </label>
                                            <textarea
                                                id={`review-${request.userId}`}
                                                maxLength={500}
                                                onChange={(event) => setReviewNotes((current) => ({
                                                    ...current,
                                                    [request.userId]: event.target.value,
                                                }))}
                                                rows={2}
                                                value={reviewNotes[request.userId] || ""}
                                            />
                                            <div className="seller-request-actions">
                                                <button
                                                    className="seller-request-button"
                                                    disabled={busyUserId === request.userId}
                                                    onClick={() => reviewRequest(request.userId, "approve")}
                                                    type="button"
                                                >
                                                    Approve seller access
                                                </button>
                                                <button
                                                    className="seller-request-button is-secondary"
                                                    disabled={busyUserId === request.userId}
                                                    onClick={() => reviewRequest(request.userId, "reject")}
                                                    type="button"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </>
                                    )}
                                    {request.reviewNote && (
                                        <p className="seller-request-review-note">
                                            Admin note: {request.reviewNote}
                                        </p>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                    </section>
                </div>
            </section>
        </main>
    );
}

export default AdminSalesRoleRequests;
