import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import "./Login.css";

const roles = [
    { value: "user", label: "User", detail: "Shop and manage your orders" },
    { value: "sales_person", label: "Sales Person", detail: "Manage your products and sales" },
    { value: "admin", label: "Admin", detail: "Manage the YourMart store" },
];

function Login() {
    const navigate = useNavigate();
    const { signIn } = useAuth();
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("user");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setIsSubmitting(true);

        const loginId = identifier.trim();
        const isEmail = loginId.includes("@");

        try {
            const result = await apiRequest("/api/v1/user/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...(isEmail ? { email: loginId } : { username: loginId }),
                    password,
                    role,
                }),
            });
            if (!result.user?.role) {
                throw new Error("The server did not return an account role.");
            }

            signIn(result.user);
            navigate("/dashboard", { replace: true });
        } catch (requestError) {
            setError(requestError instanceof TypeError
                ? "Unable to reach the server. Check your connection and try again."
                : requestError instanceof Error
                    ? requestError.message
                    : "We couldn't sign you in. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="login-page">
            <section className="login-intro" aria-labelledby="login-intro-title">
                <div className="login-intro-top">
                    <span className="login-kicker">YOURMART • YOUR EVERYDAY, MADE BETTER</span>
                    <h1 id="login-intro-title">
                        Good finds.
                        <br />
                        <span>Good to have you back.</span>
                    </h1>
                    <p>
                        Sign in to pick up where you left off, keep your orders close, and
                        make more room for the things you love.
                    </p>
                </div>

                <div className="login-showcase" aria-hidden="true">
                    <div className="showcase-orbit showcase-orbit-one" />
                    <div className="showcase-orbit showcase-orbit-two" />
                    <div className="showcase-bag">Y</div>
                    <div className="showcase-note">
                        <span className="showcase-note-icon">✦</span>
                        <span>
                            <strong>A little something</strong>
                            <small>for your everyday</small>
                        </span>
                    </div>
                    <div className="showcase-tag">MADE FOR YOU</div>
                </div>

                <div className="login-trust-row">
                    <span><i /> Thoughtful picks</span>
                    <span><i /> Easy order tracking</span>
                    <span><i /> One account, all yours</span>
                </div>
            </section>

            <section className="login-panel" aria-labelledby="login-title">
                <div className="login-form-wrap">
                    <div className="login-form-heading">
                        <span className="login-form-eyebrow">WELCOME BACK</span>
                        <h2 id="login-title">Sign in to YourMart</h2>
                        <p>Use your account details to continue.</p>
                    </div>

                    <form className="login-form" onSubmit={handleSubmit}>
                        <fieldset className="role-fieldset">
                            <legend>I'm signing in as</legend>
                            <div className="role-options">
                                {roles.map((item) => (
                                    <button
                                        aria-pressed={role === item.value}
                                        className={`role-option${role === item.value ? " is-selected" : ""}`}
                                        key={item.value}
                                        onClick={() => setRole(item.value)}
                                        type="button"
                                    >
                                        <span className="role-option-label">{item.label}</span>
                                        <span className="role-option-detail">{item.detail}</span>
                                    </button>
                                ))}
                            </div>
                        </fieldset>

                        <label className="login-field">
                            <span>Email or username</span>
                            <input
                                autoComplete="username"
                                onChange={(event) => setIdentifier(event.target.value)}
                                placeholder="you@example.com"
                                required
                                value={identifier}
                            />
                        </label>

                        <label className="login-field">
                            <span>Password</span>
                            <span className="password-input-wrap">
                                <input
                                    autoComplete="current-password"
                                    onChange={(event) => setPassword(event.target.value)}
                                    placeholder="Enter your password"
                                    required
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                />
                                <button
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="password-toggle"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    type="button"
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </span>
                        </label>

                        {error && (
                            <p className="login-feedback login-feedback-error" role="alert">
                                {error}
                            </p>
                        )}
                        <button className="login-submit" disabled={isSubmitting} type="submit">
                            {isSubmitting ? "Signing you in…" : "Sign in"}
                            {!isSubmitting && <span aria-hidden="true">→</span>}
                        </button>
                    </form>

                    <p className="login-security-note">
                        Your session uses a server-issued cookie. Your password isn't saved to
                        local storage.
                    </p>
                </div>
                <div className="login-panel-footer">
                    <span>New to YourMart?</span>
                    <Link to="/register">Create a User account</Link>
                </div>
            </section>
        </main>
    );
}

export default Login;
