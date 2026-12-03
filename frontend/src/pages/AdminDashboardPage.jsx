import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api/axiosClient";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import Modal from "../components/Modal";
import SmartImage from "../components/SmartImage";
import { useAuth } from "../context/AuthContext";
import { asArray } from "../utils/apiData";
import { formatCurrency, formatDate } from "../utils/format";

const PAYMENT_STATUS_CLASS = {
  VERIFIED: "ok",
  NOT_REQUIRED: "ok",
  UNDER_REVIEW: "pending",
  NOT_SUBMITTED: "pending",
  REJECTED: "cancel",
};

function AdminDashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHome = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [analyticsRes, eventsRes, bookingsRes, pendingRes] = await Promise.all([
        api.get("/admin/analytics"),
        api.get("/events"),
        api.get("/admin/bookings"),
        api.get("/admin/payments/pending"),
      ]);
      setAnalytics(analyticsRes.data || null);
      setEvents(asArray(eventsRes.data));
      setBookings(asArray(bookingsRes.data));
      setPendingPayments(asArray(pendingRes.data));
      setError("");
    } catch (err) {
      if (!silent) setError(err?.response?.data?.message || "Unable to load your dashboard");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { loadHome(); }, [loadHome]);

  useEffect(() => {
    const timer = window.setInterval(() => loadHome({ silent: true }), 15000);
    return () => window.clearInterval(timer);
  }, [loadHome]);

  const upcomingEvents = useMemo(() => events
    .filter((event) => event.date && new Date(event.date).getTime() >= Date.now())
    .sort((left, right) => new Date(left.date) - new Date(right.date)), [events]);

  const stats = useMemo(() => ({
    totalEvents: analytics?.totalEvents ?? events.length,
    activeEvents: upcomingEvents.length,
    totalBookings: analytics?.totalBookings ?? bookings.length,
    pendingPayments: pendingPayments.length,
    availableSeats: upcomingEvents.reduce((sum, event) => sum + Number(event.availableSeats ?? 0), 0),
    ticketsSold: bookings.reduce((sum, booking) => sum + (Number(booking.quantity) || 0), 0),
    verifiedRevenue: bookings
      .filter((booking) => booking.paymentStatus === "VERIFIED")
      .reduce((sum, booking) => sum + Number(booking.finalPrice ?? booking.eventPrice ?? 0), 0),
  }), [analytics, bookings, events.length, pendingPayments.length, upcomingEvents]);

  const recentBookings = useMemo(() => bookings.slice(0, 6), [bookings]);
  const pendingBookings = useMemo(() => bookings.filter((booking) => booking.status === "PENDING"), [bookings]);
  const popularCategories = useMemo(() => Object.entries(analytics?.popularCategories || {})
    .map(([name, count]) => ({ name, count: Number(count) || 0 }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 4), [analytics]);
  const maxCategoryCount = Math.max(1, ...popularCategories.map((category) => category.count));

  const handleDelete = async () => {
    if (!selectedEvent) return;
    setDeleting(true);
    try {
      await api.delete(`/events/${selectedEvent.id}`);
      toast.success(`${selectedEvent.name} deleted`);
      setSelectedEvent(null);
      loadHome({ silent: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loader />;
  if (error) {
    return <EmptyState title="Couldn't load your dashboard" message={error} action={
      <button className="btn primary" type="button" onClick={() => loadHome()}>Retry</button>
    } />;
  }

  const displayName = user?.name || "Admin";
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <section className="admin-home-page">
      <header className="admin-home-header">
        <div>
          <span className="admin-eyebrow">EVENTORA ADMIN</span>
          <h1>Welcome back, {displayName}!</h1>
          <p>Here&apos;s what&apos;s happening with your events today.</p>
        </div>
        <div className="admin-header-actions">
          <span className="admin-date-chip"><span aria-hidden="true">◷</span>{todayLabel}</span>
          <Link className="btn primary" to="/admin/events/add"><span aria-hidden="true">＋</span> Create new event</Link>
        </div>
      </header>

      <section className="admin-stats-grid" aria-label="Dashboard statistics">
        <StatCard icon="E" label="Total events" value={stats.totalEvents} detail="Across your event space" />
        <StatCard icon="↗" label="Active events" value={stats.activeEvents} detail="Upcoming and open" />
        <StatCard icon="▤" label="Total bookings" value={stats.totalBookings} detail="All booking statuses" />
        <StatCard icon="✓" label="Payment reviews" value={stats.pendingPayments} detail="Awaiting verification" accent="coral" />
        <StatCard icon="◷" label="Available seats" value={stats.availableSeats.toLocaleString("en-IN")} detail="Across upcoming events" />
        <StatCard icon="▣" label="Tickets reserved" value={stats.ticketsSold.toLocaleString("en-IN")} detail="Across all bookings" />
        <StatCard icon="₹" label="Verified revenue" value={formatCurrency(stats.verifiedRevenue)} detail="From verified payments" />
      </section>

      <section className="admin-quick-section" aria-labelledby="admin-quick-title">
        <div className="admin-section-heading"><div><span className="admin-section-kicker">GET THINGS DONE</span><h2 id="admin-quick-title">Quick actions</h2></div></div>
        <div className="admin-quick-grid">
          <QuickAction icon="＋" title="Create new event" detail="Add an event for attendees" to="/admin/events/add" />
          <QuickAction icon="✎" title="Manage events" detail="Edit details and availability" to="/admin/events/manage" />
          <QuickAction icon="▤" title="View all bookings" detail="Review attendee reservations" to="/admin/bookings" />
          <QuickAction icon="₹" title="Verify payments" detail={`${stats.pendingPayments} awaiting review`} to="/admin/payments" />
          <QuickAction icon="⌖" title="Open check-in" detail="Find and check in attendees" to="/admin/bookings#booked-details" />
        </div>
      </section>

      <div className="admin-home-columns">
        <section className="admin-surface admin-events-surface" aria-labelledby="upcoming-title">
          <div className="admin-surface-heading">
            <div><span className="admin-section-kicker">WHAT&apos;S NEXT</span><h2 id="upcoming-title">Upcoming events</h2><p>{upcomingEvents.length} scheduled event{upcomingEvents.length === 1 ? "" : "s"}</p></div>
            <Link className="admin-view-link" to="/admin/events/manage">Manage events <span aria-hidden="true">→</span></Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <EmptyState title="No upcoming events" message="Create an event to start welcoming attendees." action={<Link className="btn primary" to="/admin/events/add">Create an event</Link>} />
          ) : (
            <div className="admin-event-grid">
              {upcomingEvents.slice(0, 4).map((event) => {
                const capacity = Number(event.capacity) || 0;
                const booked = Number(event.bookedSeats) || 0;
                const available = Number(event.availableSeats) || 0;
                const fill = capacity > 0 ? Math.min(100, Math.round((booked / capacity) * 100)) : 0;
                return <article className="admin-event-card" key={event.id}>
                  <div className="admin-event-image-wrap">
                    <SmartImage className="admin-event-image" src={event.imageUrl} alt={event.name} width={640} height={360} loading="lazy" />
                    <span className="admin-event-status">Upcoming</span>
                  </div>
                  <div className="admin-event-body">
                    <div className="admin-event-meta"><span>{event.category || "Event"}</span><span>{formatDate(event.date)}</span></div>
                    <h3>{event.name}</h3>
                    <p className="admin-event-venue">{event.venue || "Venue to be announced"}{event.city ? ` · ${event.city}` : ""}</p>
                    <div className="admin-event-capacity"><span>{booked} booked</span><span>{capacity} seats</span></div>
                    <div className="admin-event-progress" role="img" aria-label={`${fill}% of seats booked`}><span style={{ width: `${fill}%` }} /></div>
                    <div className="admin-event-availability"><span>{available.toLocaleString("en-IN")} seats available</span><span>{fill}% full</span></div>
                    <div className="admin-event-actions">
                      <Link to={`/admin/events/${event.id}/edit`}>Edit event <span aria-hidden="true">↗</span></Link>
                      <button type="button" onClick={() => setSelectedEvent(event)} aria-label={`Delete ${event.name}`}>Delete</button>
                    </div>
                  </div>
                </article>;
              })}
            </div>
          )}
        </section>

        <aside className="admin-side-stack">
          <section className="admin-surface admin-payment-surface" aria-labelledby="pending-payments-title">
            <div className="admin-surface-heading compact">
              <div><span className="admin-section-kicker">NEEDS YOUR ATTENTION</span><h2 id="pending-payments-title">Payment verification</h2></div>
              <span className="admin-count-badge">{pendingPayments.length}</span>
            </div>
            {pendingPayments.length === 0 ? <p className="admin-empty-note">All submitted UPI payments are reviewed.</p> : <>
              <p className="admin-side-copy">UPI payment{pendingPayments.length === 1 ? " is" : "s are"} waiting for review.</p>
              <ul className="admin-payment-list">
                {pendingPayments.slice(0, 3).map((payment) => <li key={payment.bookingId}>
                  <div><strong>{payment.customerName}</strong><span>{payment.eventName} · {formatCurrency(payment.amount)}</span></div>
                  <span className="admin-payment-dot" aria-hidden="true" />
                </li>)}
              </ul>
            </>}
            <Link className="admin-panel-button" to="/admin/payments">Open payment reviews <span aria-hidden="true">→</span></Link>
          </section>

          <section className="admin-surface admin-booking-attention" aria-labelledby="pending-bookings-title">
            <div className="admin-surface-heading compact">
              <div><span className="admin-section-kicker">BOOKING QUEUE</span><h2 id="pending-bookings-title">Pending bookings</h2></div>
              <span className="admin-count-badge booking-count">{pendingBookings.length}</span>
            </div>
            {pendingBookings.length === 0 ? <p className="admin-empty-note">No bookings are awaiting confirmation.</p> : <>
              <p className="admin-side-copy">Attendee reservations waiting for a decision.</p>
              <ul className="admin-payment-list">
                {pendingBookings.slice(0, 3).map((booking) => <li key={booking.id}>
                  <div><strong>{booking.userName}</strong><span>{booking.eventName} · {Number(booking.quantity) || 1} ticket(s)</span></div>
                  <span className="admin-payment-dot booking-dot" aria-hidden="true" />
                </li>)}
              </ul>
            </>}
            <Link className="admin-panel-button" to="/admin/bookings">Open booking queue <span aria-hidden="true">→</span></Link>
          </section>

          <section className="admin-surface admin-insights-surface" aria-labelledby="event-insights-title">
            <div className="admin-surface-heading compact"><div><span className="admin-section-kicker">BOOKING TRENDS</span><h2 id="event-insights-title">Popular categories</h2></div></div>
            {popularCategories.length === 0 ? <p className="admin-empty-note">Category insights will appear as bookings come in.</p> : <div className="admin-category-bars">
              {popularCategories.map((category) => <div className="admin-category-row" key={category.name}>
                <div><span>{category.name}</span><strong>{category.count}</strong></div>
                <div className="admin-category-track"><span style={{ width: `${Math.max(6, Math.round(category.count / maxCategoryCount * 100))}%` }} /></div>
              </div>)}
            </div>}
          </section>
        </aside>
      </div>

      <section className="admin-surface admin-recent-surface" aria-labelledby="recent-bookings-title">
        <div className="admin-surface-heading">
          <div><span className="admin-section-kicker">LATEST ACTIVITY</span><h2 id="recent-bookings-title">Recent bookings</h2><p>Most recent attendee reservations</p></div>
          <Link className="admin-view-link" to="/admin/bookings">View all bookings <span aria-hidden="true">→</span></Link>
        </div>
        {recentBookings.length === 0 ? <EmptyState title="No bookings yet" message="New attendee reservations will appear here." /> : <div className="admin-recent-table-wrap">
          <table className="admin-recent-table">
            <thead><tr><th>Booking</th><th>Customer</th><th>Event</th><th>Tickets</th><th>Booked on</th><th>Payment</th></tr></thead>
            <tbody>{recentBookings.map((booking) => <tr key={booking.id}>
              <td><span className="admin-booking-id">#{booking.id}</span></td>
              <td><strong>{booking.userName || "Attendee"}</strong></td>
              <td>{booking.eventName}</td>
              <td>{Number(booking.quantity) || 1}</td>
              <td>{formatDate(booking.bookingDate)}</td>
              <td><span className={`status ${PAYMENT_STATUS_CLASS[booking.paymentStatus] || "pending"}`}>{booking.paymentStatus || "NOT_REQUIRED"}</span></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>

      <Modal open={Boolean(selectedEvent)} title="Delete Event" onClose={() => setSelectedEvent(null)} onConfirm={handleDelete} confirmText={deleting ? "Deleting..." : "Delete Event"} confirmDisabled={deleting} confirmVariant="danger">
        <p>Delete {selectedEvent?.name}? This removes the event and related bookings, favorites, and reviews from the platform.</p>
      </Modal>
    </section>
  );
}

function StatCard({ icon, label, value, detail, accent }) {
  return <article className={`admin-stat-card ${accent ? `is-${accent}` : ""}`}>
    <div className="admin-stat-top"><span>{label}</span><span className="admin-stat-icon" aria-hidden="true">{icon}</span></div>
    <strong>{value}</strong><small>{detail}</small>
  </article>;
}

function QuickAction({ icon, title, detail, to }) {
  return <Link className="admin-quick-action" to={to}>
    <span className="admin-quick-icon" aria-hidden="true">{icon}</span>
    <span className="admin-quick-copy"><strong>{title}</strong><small>{detail}</small></span>
    <span className="admin-quick-arrow" aria-hidden="true">↗</span>
  </Link>;
}

export default AdminDashboardPage;
