import { useEffect, useRef, useState } from 'react';
import { RetellWebClient } from 'retell-client-js-sdk';
import './sara-reception.css';

const dubaiDate = (days = 0) =>
  new Date(Date.now() + (4 + days * 24) * 3600000).toISOString().slice(0, 10);

async function requestDesk(body, signal) {
  const base = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw new Error('Website configuration is missing.');

  const res = await fetch(`${base}/functions/v1/dunehaven-reception`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Reception could not connect.');
  return data;
}

export default function SaraReception() {
  const dialog = useRef(null);
  const client = useRef(null);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(() => dubaiDate());
  const [day, setDay] = useState(null);
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState('idle');
  const [speaking, setSpeaking] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!open) return;
    const abort = new AbortController();
    setDay(null);
    setCalendarError('');

    requestDesk({ action: 'slots', date }, abort.signal)
      .then(data => {
        if (!Array.isArray(data.slots)) throw new Error('Unexpected calendar response.');
        if (!abort.signal.aborted) setDay(data);
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setCalendarError('Live availability could not be checked.');
      });

    return () => abort.abort();
  }, [open, date, revision]);

  useEffect(() => () => {
    const c = client.current;
    client.current = null;
    c?.stopCall();
  }, []);

  function endCall(refresh = true) {
    const c = client.current;
    client.current = null;
    c?.stopCall();
    setPhase('idle');
    setSpeaking(false);
    if (refresh) {
      setSelected('');
      setRevision(n => n + 1);
    }
  }

  async function startCall() {
    if (client.current || !code.trim()) return;
    const c = new RetellWebClient();
    client.current = c;
    setPhase('connecting');
    setVoiceError('');

    try {
      const result = await requestDesk({
        action: 'call', date, time: selected, code: code.trim(),
      });
      if (client.current !== c || !dialog.current?.open) return;

      c.on('call_started', () => {
        if (client.current === c) setPhase('live');
      });
      c.on('agent_start_talking', () => {
        if (client.current === c) setSpeaking(true);
      });
      c.on('agent_stop_talking', () => {
        if (client.current === c) setSpeaking(false);
      });
      c.on('call_ended', () => {
        if (client.current !== c) return;
        client.current = null;
        setPhase('idle');
        setSpeaking(false);
        setSelected('');
        setRevision(n => n + 1);
      });
      c.on('error', () => {
        if (client.current !== c) return;
        endCall();
        setVoiceError('Call interrupted. Check microphone permission and try again.');
      });

      await c.startCall({
  callId: result.call_id,
  accessToken: result.access_token,
  transport: result.transport,
  iceServers: result.ice_servers,
});
    } catch (e) {
      if (client.current !== c) return;
      endCall(false);
      setVoiceError(e.message || 'The voice call could not start.');
    }
  }

  function closePanel() {
    endCall(false);
    setOpen(false);
    setCode('');
    setSelected('');
    setVoiceError('');
  }

  const slots = day?.slots || [];
  const shown = slots.filter(s => filter === 'All' || s.status === filter);
  const voiceLabel = phase === 'connecting' ? 'Connecting…'
    : phase === 'live' ? (speaking ? 'Sara is speaking' : 'Listening to you')
    : 'Ready for your call';

  return (
    <>
      <button className="dh-launch" onClick={() => {
        dialog.current.showModal();
        setOpen(true);
      }}>
        Talk to Sara <span aria-hidden="true">↗</span>
      </button>

      <dialog ref={dialog} className="dh-dialog" aria-labelledby="dh-title"
        onClose={closePanel}
        onClick={e => { if (e.target === e.currentTarget) dialog.current.close(); }}>
        <div className="dh-card">
          <button className="dh-close" aria-label="Close reception"
            onClick={() => dialog.current.close()}>×</button>

          <div className="dh-heading">
            <span className="dh-kicker">Dunehaven Family Clinic · Dubai</span>
            <h2 id="dh-title">Reception desk</h2>
            <p>Find a time for your visit, or speak with Sara.</p>
          </div>

          <div className="dh-columns">
            <section className="dh-schedule" aria-label="Appointment times">
              <div className="dh-section-title">
                <h3>Appointment times</h3>
                <span>30 min · AED 150</span>
              </div>

              <label htmlFor="dh-date">Date · Dubai local time</label>
              <input id="dh-date" type="date" value={date}
                min={dubaiDate()} max={dubaiDate(14)} disabled={phase !== 'idle'}
                onChange={e => {
                  if (e.target.value) {
                    setSelected('');
                    setDate(e.target.value);
                  }
                }} />

              <div className="dh-filters" aria-label="Filter slots">
                {['All', 'Available', 'Busy'].map(f =>
                  <button key={f} aria-pressed={filter === f}
                    onClick={() => setFilter(f)}>{f}</button>
                )}
              </div>

              {calendarError ? (
                <div className="dh-notice" role="status">
                  {calendarError}{' '}
                  <button onClick={() => setRevision(n => n + 1)}>Retry</button>
                </div>
              ) : !day ? <p role="status">Checking the clinic calendar…</p>
                : day.closed ? <p>The clinic is closed on Sundays.</p>
                : <>
                    {['Morning', 'Afternoon', 'Evening'].map(group => {
                      const items = shown.filter(s => s.group === group);
                      if (!items.length) return null;
                      return <div className="dh-period" key={group}>
                        <h4>{group}</h4>
                        <div className="dh-slots">{items.map(s =>
                          <button key={s.time}
                            className={`dh-slot ${s.status.toLowerCase()}`}
                            aria-pressed={selected === s.time}
                            disabled={s.status !== 'Available' || phase !== 'idle'}
                            onClick={() => setSelected(s.time)}>
                            <strong>{s.label}</strong><small>{s.status}</small>
                          </button>
                        )}</div>
                      </div>;
                    })}
                    {!shown.length && <p>No {filter.toLowerCase()} slots on this date.</p>}
                  </>}
            </section>

            <aside className="dh-concierge">
              <div className={`dh-orb ${phase === 'live' ? 'live' : ''}`}
                aria-hidden="true" />
              <span className="dh-kicker">Voice concierge</span>
              <h3>Meet Sara</h3>
              <p className="dh-state" role="status">{voiceLabel}</p>

              <p>{selected
                ? `Preferred visit: ${date} at ${selected}, Dubai time.`
                : 'Ask about clinic hours, consultation fees, or an appointment.'}</p>

              {phase === 'idle' ? <>
                <label htmlFor="dh-code">Guest voice code</label>
                <input id="dh-code" type="password" value={code}
                  onChange={e => setCode(e.target.value)} />
                <button className="dh-call" disabled={!code.trim()}
                  onClick={startCall}>Start voice call</button>
              </> : <button className="dh-call" onClick={() => endCall()}>
                End call
              </button>}

              {voiceError && <p role="alert">{voiceError}</p>}
              <small>Choosing a time does not book it. Sara will ask for your confirmation.</small>
            </aside>
          </div>

          <p className="dh-foot">Fictional clinic · Please use demo details only.</p>
        </div>
      </dialog>
    </>
  );
}