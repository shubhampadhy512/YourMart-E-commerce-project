import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { clearCart } from "../features/yourCart";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import "./Checkout.css";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
});

function Checkout() {
    const cartItems = useSelector((state) => state.cart.cartitem);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { user } = useAuth();
    const showToast = useToast();
    const formRef = useRef(null);
    const [address, setAddress] = useState({
        recipientName: user?.username || "",
        phone: user?.phonenumber || "",
        street: user?.addresses || "",
        city: "",
        state: "",
        postalCode: "",
        country: "India",
    });
    const [submittingOutcome, setSubmittingOutcome] = useState("");
    const [feedback, setFeedback] = useState("");
    const [completedOrder, setCompletedOrder] = useState(null);
    const subtotal = cartItems.reduce((sum, item) => sum + Number(item.itemPrice), 0);

    const updateAddress = (event) => {
        setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const submitPayment = async (paymentOutcome) => {
        if (!formRef.current?.reportValidity()) return;

        setFeedback("");
        setSubmittingOutcome(paymentOutcome);
        try {
            const result = await apiRequest("/api/orders/test-checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    paymentOutcome,
                    expectedTotalCents: Math.round(subtotal * 100),
                    shippingAddress: address,
                    items: cartItems.map((item) => ({
                        productId: item._id || item.id,
                        quantity: item.quantity,
                    })),
                }),
            });

            if (paymentOutcome === "success") {
                setCompletedOrder(result.order);
                dispatch(clearCart());
                showToast("Demo order created successfully.");
            } else {
                showToast(result.message || "Demo checkout declined. No order was placed.", "info");
            }
        } catch (error) {
            setFeedback(error instanceof Error
                ? error.message
                : "We couldn't complete the demo checkout. Please try again.");
        } finally {
            setSubmittingOutcome("");
        }
    };

    if (completedOrder) {
        return (
            <main className="checkout-page">
                <section className="checkout-complete" aria-labelledby="checkout-complete-title">
                    <span className="checkout-complete-mark" aria-hidden="true">✓</span>
                    <p className="checkout-eyebrow">DEMO CHECKOUT COMPLETE</p>
                    <h1 id="checkout-complete-title">Your demo order is confirmed</h1>
                    <p className="checkout-complete-copy">
                        This portfolio demo did not process a payment. No money was charged and no card details were collected.
                    </p>
                    <dl className="checkout-confirmation-details">
                        <div>
                            <dt>Order</dt>
                            <dd>#{String(completedOrder._id).slice(-8).toUpperCase()}</dd>
                        </div>
                        <div>
                            <dt>Demo transaction reference</dt>
                            <dd>{completedOrder.paymentReference}</dd>
                        </div>
                        <div>
                            <dt>Total</dt>
                            <dd>{currency.format(completedOrder.totalAmount)}</dd>
                        </div>
                    </dl>
                    <button className="checkout-primary-link" onClick={() => navigate("/")} type="button">
                        Continue shopping
                    </button>
                </section>
            </main>
        );
    }

    if (cartItems.length === 0) {
        return (
            <main className="checkout-page">
                <section className="checkout-empty">
                    <p className="checkout-eyebrow">CHECKOUT</p>
                    <h1>Your cart is empty</h1>
                    <p>Add something you love before checking out.</p>
                    <button className="checkout-primary-link" onClick={() => navigate("/")} type="button">
                        Browse products
                    </button>
                </section>
            </main>
        );
    }

    return (
        <main className="checkout-page">
            <div className="checkout-header">
                <p className="checkout-eyebrow">PORTFOLIO DEMO CHECKOUT</p>
                <h1>Place a demo order</h1>
                <p>Try the checkout flow. This simulator does not process real payments.</p>
            </div>

            <div className="checkout-layout">
                <form
                    className="checkout-form"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submitPayment("success");
                    }}
                    ref={formRef}
                >
                    <section className="checkout-panel" aria-labelledby="delivery-title">
                        <div className="checkout-panel-heading">
                            <span className="checkout-step">01</span>
                            <div>
                                <h2 id="delivery-title">Delivery address</h2>
                                <p>Where should we send your order?</p>
                            </div>
                        </div>
                        <div className="checkout-fields">
                            <label>
                                <span>Full name</span>
                                <input autoComplete="name" maxLength="120" name="recipientName" onChange={updateAddress} required value={address.recipientName} />
                            </label>
                            <label>
                                <span>Phone number</span>
                                <input autoComplete="tel" maxLength="32" name="phone" onChange={updateAddress} required type="tel" value={address.phone} />
                            </label>
                            <label className="checkout-field-wide">
                                <span>Street address</span>
                                <input autoComplete="street-address" maxLength="200" name="street" onChange={updateAddress} required value={address.street} />
                            </label>
                            <label>
                                <span>City</span>
                                <input autoComplete="address-level2" maxLength="100" name="city" onChange={updateAddress} required value={address.city} />
                            </label>
                            <label>
                                <span>State</span>
                                <input autoComplete="address-level1" maxLength="100" name="state" onChange={updateAddress} required value={address.state} />
                            </label>
                            <label>
                                <span>Postal code</span>
                                <input autoComplete="postal-code" maxLength="20" name="postalCode" onChange={updateAddress} required value={address.postalCode} />
                            </label>
                            <label>
                                <span>Country</span>
                                <input autoComplete="country-name" maxLength="80" name="country" onChange={updateAddress} required value={address.country} />
                            </label>
                        </div>
                    </section>

                    <section className="checkout-panel checkout-test-payment" aria-labelledby="payment-title">
                        <div className="checkout-panel-heading">
                            <span className="checkout-step">02</span>
                            <div>
                                <h2 id="payment-title">Simulated payment</h2>
                                <p>Portfolio demo only — no real payment is made.</p>
                            </div>
                        </div>
                        <div className="checkout-test-notice">
                            <strong>No card or PAN details are collected</strong>
                            <span>This simulator does not connect to a payment provider or charge money.</span>
                        </div>
                        {feedback && <p className="checkout-feedback" role="alert">{feedback}</p>}
                        <button
                            className="checkout-pay-button"
                            disabled={Boolean(submittingOutcome)}
                            type="submit"
                        >
                            {submittingOutcome === "success"
                                ? "Creating demo order…"
                                : `Complete demo order (${currency.format(subtotal)})`}
                        </button>
                        <button
                            className="checkout-decline-button"
                            disabled={Boolean(submittingOutcome)}
                            onClick={() => submitPayment("declined")}
                            type="button"
                        >
                            {submittingOutcome === "declined"
                                ? "Simulating decline…"
                                : "Simulate a declined demo checkout"}
                        </button>
                        <p className="checkout-fine-print">
                            Demo mode only. Completing this flow creates a clearly marked simulated order and reserves demo stock; it does not represent a real purchase.
                        </p>
                    </section>
                </form>

                <aside className="checkout-summary" aria-labelledby="checkout-summary-title">
                    <h2 id="checkout-summary-title">Order summary</h2>
                    <ul className="checkout-items">
                        {cartItems.map((item) => (
                            <li key={item.newid}>
                                <span>
                                    <strong>{item.title}</strong>
                                    <small>Qty {item.quantity}</small>
                                </span>
                                <b>{currency.format(Number(item.itemPrice))}</b>
                            </li>
                        ))}
                    </ul>
                    <div className="checkout-summary-row">
                        <span>Subtotal</span>
                        <span>{currency.format(subtotal)}</span>
                    </div>
                    <div className="checkout-summary-row">
                        <span>Standard delivery</span>
                        <span className="checkout-free">Free</span>
                    </div>
                    <div className="checkout-summary-total">
                        <span>Total</span>
                        <strong>{currency.format(subtotal)}</strong>
                    </div>
                    <button className="checkout-back-link" onClick={() => navigate("/addcart")} type="button">
                        ← Back to cart
                    </button>
                </aside>
            </div>
        </main>
    );
}

export default Checkout;
