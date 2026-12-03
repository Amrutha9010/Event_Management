import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { AuthFrame } from "./LoginPage";

function RegisterPage({ admin = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [setupAvailable, setSetupAvailable] = useState(true);

  useEffect(() => {
    if (!admin) return undefined;
    let active = true;
    api.get("/auth/admin/setup-status")
      .then(({ data }) => { if (active) setSetupAvailable(Boolean(data.available)); })
      .catch(() => {
        // Keep the form visible; the backend still validates the one-time setup on submit.
      });
    return () => { active = false; };
  }, [admin]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      const { data } = await api.post(admin ? "/auth/admin/register" : "/auth/register", payload);
      if (data.role !== (admin ? "ADMIN" : "USER")) {
        toast.error("The server returned an unexpected account type.");
        return;
      }
      login(data);
      toast.success(admin ? "Admin account created" : "Your Eventora account is ready");
      navigate(admin ? "/admin/home" : "/dashboard", { replace: true });
    } catch (error) {
      toast.error(error?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (admin && !setupAvailable) {
    return <AuthFrame mode="register"><div className="auth-form-head"><span className="auth-form-kicker">EVENT CONDUCTOR</span><h2>Admin setup is complete</h2><p>The first admin account already exists, so new admin registration is closed.</p></div><p className="auth-switch"><Link to="/admin/login">Go to Admin Login</Link></p></AuthFrame>;
  }

  return <AuthFrame mode="register">
    <div className="auth-form-head"><span className="auth-form-kicker">{admin ? "EVENT CONDUCTOR" : "YOUR NEXT CHAPTER"}</span><h2>{admin ? "Create the admin account" : "Create your account"}</h2><p>{admin ? "Set up the first Eventora administrator account." : "Join Eventora and find something wonderful to look forward to."}</p></div>
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>Full name<input type="text" autoComplete="name" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" required /></label>
      <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required /></label>
      <label>Password<span className="auth-password-wrap"><input type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={6} maxLength={100} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></span></label>
      <label>Confirm password<input type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={6} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Enter your password again" required /></label>
      <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Creating your account…" : "Create account"}<span aria-hidden="true">→</span></button>
    </form>
    <p className="auth-switch">{admin ? "Already have an admin account?" : "Already have an account?"} <Link to={admin ? "/admin/login" : "/user/login"}>Sign in</Link></p>
  </AuthFrame>;
}

export default RegisterPage;
