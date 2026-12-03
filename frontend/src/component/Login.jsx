import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import "./Login.css";

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { signIn } = useAuth();
    const showToast = useToast();
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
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
                }),
            });
            if (!result.user?.role) {
                throw new Error("The server did not return an account role.");
            }

            signIn(result.user);
            showToast("Signed in successfully.");
            const requestedPath = location.state?.from;
            const destination = typeof requestedPath === "string" && requestedPath.startsWith("/")
                && !requestedPath.startsWith("//")
                ? requestedPath
                : "/dashboard";
            navigate(destination, { replace: true });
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
                        Your account role is loaded securely when you sign in. Your password
                        isn't saved to local storage.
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
