import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthFrame } from "./LoginPage";

function AuthLandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (isAuthenticated) return <Link className="auth-existing-session" to={isAdmin ? "/admin/home" : "/dashboard"}>Continue to your {isAdmin ? "admin" : "user"} home →</Link>;
  return <AuthFrame mode="landing">
    <div className="auth-welcome"><span className="auth-form-kicker">YOUR WORLD, A LITTLE MORE VIVID</span><h2>Discover events.<br /><em>Create memories.</em></h2><p>From the first note to the final encore, find the experiences that make life feel bigger.</p></div>
    <div className="auth-account-card user-account"><div className="auth-account-icon">✦</div><div className="auth-account-copy"><span>FOR ATTENDEES</span><h3>Find your people</h3><p>Explore events, book tickets and keep your favorite moments close.</p></div><div className="auth-account-actions"><Link className="auth-submit" to="/user/login">User Login <span>→</span></Link><Link className="auth-secondary" to="/user/register">Create a free account</Link></div></div>
    <div className="auth-admin-card"><div><span className="auth-admin-mark">◈</span><p><strong>Event conductor?</strong><small>Bring your next event to life.</small></p></div><div className="auth-admin-actions"><Link to="/admin/login">Admin Login <span>↗</span></Link><Link to="/admin/register">Create account <span>→</span></Link></div></div>
    <div className="auth-secure"><span>✓</span> Secure sign in · Your account, your events</div>
  </AuthFrame>;
}
export default AuthLandingPage;
