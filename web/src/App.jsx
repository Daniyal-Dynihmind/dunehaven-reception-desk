import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { StaffLogin, StaffDashboard } from './OwnerViews.jsx';
import SaraReception from './SaraReception.jsx';

const db = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

const dubaiTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Dubai',
});

function Bookings() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    db.from('bookings')
      .select('id, appointment_title, start_time, status')
      .order('start_time', { ascending: false })
      .limit(50)
      .then(({ data, error }) => {
        if (!active) return;
        setError(error?.message || '');
        setRows(data || []);
      });

    return () => { active = false; };
  }, [refresh]);

  return (
  <StaffDashboard
    rows={rows}
    error={error}
    dateTime={dubaiTime}
    onRefresh={() => {
      setRows(null);
      setError('');
      setRefresh(n => n + 1);
    }}
    onSignOut={() => db.auth.signOut()}
  />
);
}

function Owner() {
  const [session, setSession] = useState(undefined);
  const [error, setError] = useState('');

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, nextSession) => {
      setSession(nextSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    const { error } = await db.auth.signInWithPassword({
      email: form.get('email'),
      password: form.get('password'),
    });
    if (error) setError(error.message);
  }

  if (session === undefined) return <p>Opening reception desk…</p>;
  if (session) return <Bookings key={session.user.id} />;

  return <StaffLogin onSubmit={login} error={error} />;
}

function SaraVoice() {
  const [open, setOpen] = useState(false);
  const demoUrl = import.meta.env.VITE_SARA_DEMO_URL?.trim();
  const embedUrl = import.meta.env.VITE_SARA_EMBED_URL?.trim() || demoUrl;

  if (!demoUrl) return <p>Voice reception is temporarily unavailable.</p>;

  return (
    <div className="sara-voice" id="voice-demo">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close voice panel' : 'Talk to Sara'}
      </button>

      {!open && <small>English · Microphone required · Demo calls only</small>}

      {open && (
        <div className="sara-voice-panel">
          <p>Start your call below. Please use sample details only.</p>
          <iframe
            src={embedUrl}
            title="Talk to Sara, the Dunehaven AI receptionist"
            allow="microphone; autoplay"
          />
          <p>
            Microphone not working here?{' '}
            <a href={demoUrl} target="_blank" rel="noopener noreferrer">
              Open the voice demo in a new tab ↗
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const ownerPage = new URLSearchParams(window.location.search).has('owner');

  return (
    <main>
      <header>
        <a href="./">Dunehaven Reception Desk</a>
        <a href={ownerPage ? './' : '?owner'}>
          {ownerPage ? '← Back to reception' : 'Owner sign-in'}
        </a>
      </header>

      {ownerPage ? <Owner /> : (
        <section className="reception" aria-labelledby="clinic-title">
  <div className="welcome">
    <p className="eyebrow">Dubai · Family medicine</p>

    <h1 id="clinic-title">
      Dunehaven<br />
      <em>Family Clinic</em>
    </h1>

    <p className="intro">
      Welcome to reception. Sara can answer your questions,
      find an available appointment, or help you book a visit.
    </p>
        <SaraReception />
    <p className="demo-note">
      A portfolio demonstration. No real patient appointments are offered.
    </p>
  </div>

  <aside className="reception-window" aria-labelledby="guide-title">
    <div className="glass-sign">
      <h2 id="guide-title">Before your visit</h2>

      <dl className="clinic-guide">
        <div>
          <dt>Monday – Saturday</dt>
          <dd>10 AM – 6 PM</dd>
        </div>
        <div>
          <dt>Sunday</dt>
          <dd>Closed</dd>
        </div>
        <div>
          <dt>General consultation</dt>
          <dd>AED 150</dd>
        </div>
      </dl>

      <p className="local-time">All times are local to Dubai.</p>
    </div>
  </aside>
</section>
      )}
    </main>
  );
}