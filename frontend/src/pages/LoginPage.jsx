import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

function LoginPage({ admin = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { data } = await api.post(admin ? "/auth/admin/login" : "/auth/login", form);
      if (admin && data.role !== "ADMIN") {
        toast.error("You do not have administrator access.");
        return;
      }
      if (!admin && data.role !== "USER") {
        toast.error("This is an administrator account. Please use Admin Login.");
        return;
      }
      login(data);
      toast.success("Login successful");
      navigate(admin ? "/admin/home" : "/dashboard", { replace: true });
    } catch (error) {
      toast.error(error?.response?.data?.message || "Login failed. Check your email and password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame mode={admin ? "admin" : "login"}>
      <div className="auth-form-head">
        <span className="auth-form-kicker">{admin ? "EVENT CONDUCTOR" : "WELCOME BACK"}</span>
        <h2>{admin ? "Admin sign in" : "Sign in to Eventora"}</h2>
        <p>{admin ? "Manage events and keep every detail in motion." : "Your next great experience is just a sign in away."}</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required /></label>
        <label>Password
          <span className="auth-password-wrap"><input type={showPassword ? "text" : "password"} autoComplete={admin ? "current-password" : "current-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></span>
        </label>
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Signing you in…" : admin ? "Sign in as admin" : "Sign in"}<span aria-hidden="true">→</span></button>
      </form>
      {!admin && <p className="auth-switch">New to Eventora? <Link to="/user/register">Create an account</Link></p>}
      {admin && <>
        <p className="auth-switch">First admin account? <Link to="/admin/register">Create account</Link></p>
        <p className="auth-switch"><Link to="/">← Back to account options</Link></p>
      </>}
    </AuthFrame>
  );
}

export function AuthFrame({ mode, children }) {
  return (
    <div className="auth-page">
      <section className="auth-visual">
        <Link className="auth-brand" to="/"><span className="auth-brand-icon">e</span> EVENTORA</Link>
        <div className="auth-visual-copy"><span className="auth-overline">DISCOVER · GATHER · REMEMBER</span><h1>Every great experience starts here.</h1><p>Find the moments that bring people together. Discover, book and create memories worth keeping.</p></div>
        <div className="auth-highlights"><div><span>✦</span><p><strong>Discover amazing events</strong><small>Find your next favorite experience.</small></p></div><div><span>↗</span><p><strong>Book tickets easily</strong><small>Simple, secure booking in moments.</small></p></div><div><span>◷</span><p><strong>Manage it all seamlessly</strong><small>Your plans and tickets, in one place.</small></p></div></div>
        <div className="auth-visual-note"><span className="auth-note-stars">★★★★★</span><span>Make room for a little wonder.</span></div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel-top"><span>DISCOVER EVENTS. CREATE MEMORIES.</span><Link to="/discover">Explore events <span>↗</span></Link></div>
        <div className="auth-panel-content">{children}</div>
        <div className="auth-panel-bottom"><span>© 2026 Eventora</span><span>Made for moments that matter</span></div>
      </section>
    </div>
  );
}

export default LoginPage;
