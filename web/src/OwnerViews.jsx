import { useState } from 'react';
import './owner.css';

const dubaiDay = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dubai',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function StaffLogin({ onSubmit, error }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onSubmit(event);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="desk-login">
      <aside className="desk-room" aria-label="Dunehaven Family Clinic, Dubai">
        <div className="desk-arch" aria-hidden="true" />
        <div className="desk-plaque">
          <span className="desk-kicker">Private reception</span>
          <h2>Dunehaven<br /><em>Family Clinic</em></h2>
          <p>Dubai, United Arab Emirates</p>
        </div>
      </aside>

      <form className="desk-form" onSubmit={submit}>
        <p className="desk-kicker">Staff access</p>
        <h1>Owner sign-in</h1>
        <p className="desk-muted">
          Open the appointment book to see the visits Sara has booked.
        </p>

        <label htmlFor="desk-email">Email address</label>
        <input
          id="desk-email" name="email" type="email"
          autoComplete="username" placeholder="you@example.com" required
        />

        <label htmlFor="desk-password">Password</label>
        <div className="desk-password">
          <input
            id="desk-password" name="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password" required
          />
          <button
            type="button" aria-pressed={show}
            onClick={() => setShow(!show)}
          >
            {show ? 'Hide' : 'Show'}
          </button>
        </div>

        {error && <p className="desk-error" role="alert">{error}</p>}

        <button className="desk-primary" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Open reception desk →'}
        </button>
      </form>
    </section>
  );
}

export function StaffDashboard({ rows, error, dateTime, onRefresh, onSignOut }) {
  const [search, setSearch] = useState('');
  const bookings = rows ?? [];
  const today = dubaiDay.format(new Date());
  const query = search.trim().toLowerCase();

  const visible = bookings.filter(row =>
    `${row.id} ${row.appointment_title ?? ''} ${row.status ?? ''}`
      .toLowerCase().includes(query)
  );

  const figures = [
    ['Bookings in view', bookings.length],
    ['Today in Dubai', bookings.filter(row =>
      row.start_time && dubaiDay.format(new Date(row.start_time)) === today
    ).length],
    ['Confirmed', bookings.filter(row => row.status === 'confirmed').length],
  ];

  return (
    <section className="desk-board">
      <div className="desk-mast">
        <div>
          <p className="desk-kicker">Dunehaven · Owner workspace</p>
          <h1>Appointment book</h1>
          <p className="desk-muted">Showing up to 50 bookings, in Dubai local time.</p>
        </div>
        <div className="desk-date">
          <span>Dubai, UAE</span>
          <strong>{today}</strong>
        </div>
      </div>

      <div className="desk-figures">
        {figures.map(([name, value]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{rows == null || error ? '—' : value}</strong>
          </div>
        ))}
      </div>

      <div className="desk-ledger">
        <div className="desk-tools">
          <input
            type="search" aria-label="Search bookings"
            placeholder="Search title, status or ID…"
            value={search} onChange={e => setSearch(e.target.value)}
          />
          <button type="button" onClick={onRefresh} disabled={rows == null}>
            Refresh
          </button>
          <button type="button" onClick={onSignOut}>Sign out</button>
        </div>

        {error ? <p className="desk-error" role="alert">{error}</p>
          : rows == null ? <p role="status">Loading appointments…</p>
          : visible.length === 0 ? (
            <p className="desk-muted">
              {query ? 'No bookings match your search.' : 'No appointments have been recorded yet.'}
            </p>
          ) : (
            <div className="desk-table-wrap">
              <table className="desk-table" aria-label="Clinic appointments">
                <thead>
                  <tr><th>Appointment</th><th>Date & time · Dubai</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {visible.map(row => (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.appointment_title || 'Clinic appointment'}</strong>
                        <small>Booking #{row.id}</small>
                      </td>
                      <td>{row.start_time ? dateTime.format(new Date(row.start_time)) : '—'}</td>
                      <td><span className="desk-badge">{row.status || 'Not set'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </section>
  );
}