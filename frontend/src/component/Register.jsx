import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import "./Login.css";
import "./Register.css";

const initialDetails = {
    username: "",
    email: "",
    phonenumber: "",
    addresses: "",
    password: "",
};

function Register() {
    const navigate = useNavigate();
    const showToast = useToast();
    const [details, setDetails] = useState(initialDetails);
    const [otp, setOtp] = useState("");
    const [step, setStep] = useState("details");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [registered, setRegistered] = useState(false);

    const updateDetails = (event) => {
        setDetails((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const requestOtp = async (event) => {
        event.preventDefault();
        setError("");
        setNotice("");
        setIsSubmitting(true);

        try {
            const result = await apiRequest("/api/v1/user/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: details.username.trim(),
                    email: details.email.trim().toLowerCase(),
                }),
            });
            setStep("verify");
            setNotice(result.message || "A verification code has been sent to your email.");
            showToast("Verification code sent.");
        } catch (requestError) {
            setError(
                requestError instanceof TypeError
                    ? "Unable to reach the server. Check your connection and try again."
                    : requestError instanceof Error
                        ? requestError.message
                        : "Unable to start registration."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const verifyOtp = async (event) => {
        event.preventDefault();
        setError("");
        setNotice("");
        setIsSubmitting(true);

        try {
            const result = await apiRequest("/api/v1/user/registerverification", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...details,
                    username: details.username.trim(),
                    email: details.email.trim().toLowerCase(),
                    phonenumber: details.phonenumber.trim(),
                    addresses: details.addresses.trim(),
                    role: "user",
                    otp: otp.trim(),
                }),
            });
            setRegistered(true);
            setNotice(result.message || "Your account has been created.");
            showToast("Your account has been created.");
        } catch (requestError) {
            setError(
                requestError instanceof TypeError
                    ? "Unable to reach the server. Check your connection and try again."
                    : requestError instanceof Error
                        ? requestError.message
                        : "Unable to verify your account."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const resendOtp = async () => {
        setError("");
        setNotice("");
        setIsResending(true);

        try {
            const result = await apiRequest("/api/v1/user/resendOtp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: details.email.trim().toLowerCase(),
                    username: details.username.trim(),
                }),
            });
            setNotice(result.message || "A new verification code has been sent.");
            showToast("A new verification code has been sent.");
        } catch (requestError) {
            setError(
                requestError instanceof TypeError
                    ? "Unable to reach the server. Check your connection and try again."
                    : requestError instanceof Error
                        ? requestError.message
                        : "Unable to resend the verification code."
            );
        } finally {
            setIsResending(false);
        }
    };

    return (
        <main className="login-page register-page">
            <section className="login-intro" aria-labelledby="register-intro-title">
                <div className="login-intro-top">
                    <span className="login-kicker">YOURMART • A BETTER WAY TO SHOP</span>
                    <h1 id="register-intro-title">
                        Your next
                        <br />
                        <span>good find starts here.</span>
                    </h1>
                    <p>
                        Create your account to discover everyday essentials, keep your cart
                        close, and enjoy a more personal shopping experience.
                    </p>
                </div>

                <div className="login-showcase" aria-hidden="true">
                    <div className="showcase-orbit showcase-orbit-one" />
                    <div className="showcase-orbit showcase-orbit-two" />
                    <div className="showcase-bag">Y</div>
                    <div className="showcase-note">
                        <span className="showcase-note-icon">✦</span>
                        <span>
                            <strong>Your account</strong>
                            <small>your everyday, made better</small>
                        </span>
                    </div>
                    <div className="showcase-tag">WELCOME TO YOURMART</div>
                </div>

                <div className="login-trust-row">
                    <span><i /> Secure email verification</span>
                    <span><i /> Your details stay yours</span>
                </div>
            </section>

            <section className="login-panel register-panel" aria-labelledby="register-title">
                <div className="login-form-wrap">
                    {registered ? (
                        <div className="register-complete" role="status">
                            <span className="login-form-eyebrow">YOU’RE ALL SET</span>
                            <h2 id="register-title">Welcome to YourMart</h2>
                            <p>{notice}</p>
                            <button
                                className="login-submit"
                                onClick={() => navigate("/login")}
                                type="button"
                            >
                                Go to sign in <span aria-hidden="true">→</span>
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="login-form-heading">
                                <span className="login-form-eyebrow">
                                    {step === "details" ? "CREATE YOUR ACCOUNT" : "VERIFY YOUR EMAIL"}
                                </span>
                                <h2 id="register-title">
                                    {step === "details" ? "Join YourMart" : "Enter your code"}
                                </h2>
                                <p>
                                    {step === "details"
                                        ? "Create a User account to start shopping."
                                        : `We sent a 6-digit code to ${details.email}. It expires in 5 minutes.`}
                                </p>
                            </div>

                            {step === "details" ? (
                                <form className="login-form register-form" onSubmit={requestOtp}>
                                    <label className="login-field">
                                        <span>Full name</span>
                                        <input
                                            autoComplete="name"
                                            name="username"
                                            onChange={updateDetails}
                                            required
                                            value={details.username}
                                        />
                                    </label>

                                    <label className="login-field">
                                        <span>Email address</span>
                                        <input
                                            autoComplete="email"
                                            name="email"
                                            onChange={updateDetails}
                                            required
                                            type="email"
                                            value={details.email}
                                        />
                                    </label>

                                    <div className="register-fields-row">
                                        <label className="login-field">
                                            <span>Phone number</span>
                                            <input
                                                autoComplete="tel"
                                                name="phonenumber"
                                                onChange={updateDetails}
                                                required
                                                type="tel"
                                                value={details.phonenumber}
                                            />
                                        </label>

                                        <label className="login-field">
                                            <span>Password</span>
                                            <input
                                                autoComplete="new-password"
                                                name="password"
                                                onChange={updateDetails}
                                                required
                                                type="password"
                                                value={details.password}
                                            />
                                        </label>
                                    </div>

                                    <label className="login-field">
                                        <span>Address</span>
                                        <textarea
                                            autoComplete="street-address"
                                            className="register-address"
                                            name="addresses"
                                            onChange={updateDetails}
                                            required
                                            rows="2"
                                            value={details.addresses}
                                        />
                                    </label>

                                    <p className="register-role-note">
                                        Public registration creates User accounts only.
                                        Admin and Sales Person accounts are assigned by an administrator.
                                    </p>

                                    {error && (
                                        <p className="login-feedback login-feedback-error" role="alert">
                                            {error}
                                        </p>
                                    )}

                                    <button className="login-submit" disabled={isSubmitting} type="submit">
                                        {isSubmitting ? "Sending code…" : "Send verification code"}
                                        {!isSubmitting && <span aria-hidden="true">→</span>}
                                    </button>
                                </form>
                            ) : (
                                <form className="login-form register-form" onSubmit={verifyOtp}>
                                    <label className="login-field">
                                        <span>6-digit verification code</span>
                                        <input
                                            autoComplete="one-time-code"
                                            inputMode="numeric"
                                            maxLength="6"
                                            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
                                            pattern="[0-9]{6}"
                                            required
                                            value={otp}
                                        />
                                    </label>

                                    {error && (
                                        <p className="login-feedback login-feedback-error" role="alert">
                                            {error}
                                        </p>
                                    )}
                                    {notice && (
                                        <p className="register-notice" role="status">{notice}</p>
                                    )}

                                    <button className="login-submit" disabled={isSubmitting} type="submit">
                                        {isSubmitting ? "Verifying…" : "Verify and create account"}
                                        {!isSubmitting && <span aria-hidden="true">→</span>}
                                    </button>

                                    <div className="register-secondary-actions">
                                        <button
                                            className="register-text-button"
                                            disabled={isResending}
                                            onClick={resendOtp}
                                            type="button"
                                        >
                                            {isResending ? "Resending…" : "Resend code"}
                                        </button>
                                        <button
                                            className="register-text-button"
                                            onClick={() => {
                                                setError("");
                                                setNotice("");
                                                setStep("details");
                                            }}
                                            type="button"
                                        >
                                            Edit details
                                        </button>
                                    </div>
                                </form>
                            )}
                        </>
                    )}
                </div>

                <div className="login-panel-footer">
                    <span>Already have an account?</span>
                    <Link to="/login">Sign in</Link>
                </div>
            </section>
        </main>
    );
}

export default Register;
