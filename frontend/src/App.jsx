import { lazy, Suspense } from "react";
import AiHelpdeskChat from "./components/AiHelpdeskChat";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import Footer from "./components/Footer";
import Loader from "./components/Loader";
import Navbar from "./components/Navbar";
import { useAuth } from "./context/AuthContext";
import LandingPage from "./pages/LandingPage";
import AuthLandingPage from "./pages/AuthLandingPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import RegisterPage from "./pages/RegisterPage";
import AdminRoute from "./routes/AdminRoute";
import ProtectedRoute from "./routes/ProtectedRoute";

const AddEventPage = lazy(() => import("./pages/AddEventPage"));
const AdminBookingsPage = lazy(() => import("./pages/AdminBookingsPage"));
const AdminPaymentVerificationPage = lazy(() => import("./pages/AdminPaymentVerificationPage"));
const AdminCustomersPage = lazy(() => import("./pages/AdminCustomersPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const CompanyPage = lazy(() => import("./pages/CompanyPage"));
const EventDetailsPage = lazy(() => import("./pages/EventDetailsPage"));
const EventsPage = lazy(() => import("./pages/EventsPage"));
const ManageEventsPage = lazy(() => import("./pages/ManageEventsPage"));
const PaymentPage = lazy(() => import("./pages/PaymentPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const UpdateEventPage = lazy(() => import("./pages/UpdateEventPage"));
const UserDashboardPage = lazy(() => import("./pages/UserDashboardPage"));

function HomeRoute() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (isAuthenticated) return <Navigate to={isAdmin ? "/admin/home" : "/dashboard"} replace />;
  return <AuthLandingPage />;
}

function App() {
  const location = useLocation();
  const authScreen = ["/", "/user/login", "/user/register", "/admin/login", "/admin/register", "/login", "/register"].includes(location.pathname);

  return (
    <div className="app-shell">
      {!authScreen && <Navbar />}
      <main className={authScreen ? "auth-main-content" : "main-content"}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/login" element={<Navigate to="/user/login" replace />} />
              <Route path="/user/login" element={<LoginPage />} />
              <Route path="/admin/login" element={<LoginPage admin />} />
              <Route path="/admin/register" element={<RegisterPage admin />} />
              <Route path="/register" element={<Navigate to="/user/register" replace />} />
              <Route path="/user/register" element={<RegisterPage />} />
              <Route path="/discover" element={<LandingPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:id" element={<EventDetailsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/company" element={<CompanyPage />} />
              <Route
                path="/cart"
                element={
                  <ProtectedRoute role="USER">
                    <CartPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment/:bookingId"
                element={<ProtectedRoute role="USER"><PaymentPage /></ProtectedRoute>}
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute role="USER">
                    <UserDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/home"
                element={<AdminRoute><AdminDashboardPage /></AdminRoute>}
              />
              <Route
                path="/admin"
                element={<Navigate to="/admin/home" replace />}
              />
              <Route
                path="/admin/events/add"
                element={
                  <AdminRoute>
                    <AddEventPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/events/manage"
                element={
                  <AdminRoute>
                    <ManageEventsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/events/:id/edit"
                element={
                  <AdminRoute>
                    <UpdateEventPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <AdminRoute>
                    <AdminBookingsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/payments"
                element={<AdminRoute><AdminPaymentVerificationPage /></AdminRoute>}
              />
              <Route
                path="/admin/customers"
                element={
                  <AdminRoute>
                    <AdminCustomersPage />
                  </AdminRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      {!authScreen && <Footer />}
      <AiHelpdeskChat />
    </div>
  );
}

export default App;
