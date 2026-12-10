import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const CATEGORIES = ['app', 'business', 'social', 'education', 'health', 'other'];
const EMOJI = { app: '📱', business: '💼', social: '🤝', education: '🎓', health: '🩺', other: '✨' };

// ---------------------------------------------------------------- auth page
function AuthPage({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', age: '', location: '', gender: 'prefer not to say' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = mode === 'login'
        ? await api.login({ email: form.email, password: form.password })
        : await api.signup({ ...form, age: Number(form.age) });
      setToken(data.token);
      onAuthed(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="hero">
        <h1>💡 ValIdea</h1>
        <p>Post your idea. Let real people vote. Find out if it's worth building — before you build it.</p>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="switch">
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Log in</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Sign up</button>
        </div>
        {mode === 'signup' && <input placeholder="Name" value={form.name} onChange={set('name')} required />}
        <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required autoComplete="email" />
        <input type="password" placeholder="Password (6+ characters)" value={form.password} onChange={set('password')} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {mode === 'signup' && (
          <>
            <div className="two">
              <input type="number" placeholder="Age" min="10" max="120" value={form.age} onChange={set('age')} required />
              <select value={form.gender} onChange={set('gender')}>
                {['female', 'male', 'non-binary', 'prefer not to say'].map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <input placeholder="City" value={form.location} onChange={set('location')} required />
            <p className="hint">Age, city and gender are only shown to idea authors as group totals (once 3+ people vote), never individually.</p>
          </>
        )}
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------- shared bits
function VoteButtons({ idea, onChange }) {
  const cast = async (v) => {
    try { onChange(await api.vote(idea._id, v)); } catch (err) { alert(err.message); }
  };
  if (idea.isMine) return <div className="votes mine"><b>{idea.score}</b><small>your idea</small></div>;
  return (
    <div className="votes">
      <button className={idea.myVote === 1 ? 'up on' : 'up'} onClick={() => cast(1)} title="Good idea">👍</button>
      <b>{idea.score}</b>
      <button className={idea.myVote === -1 ? 'down on' : 'down'} onClick={() => cast(-1)} title="Not convinced">👎</button>
    </div>
  );
}

function Meter({ value }) {
  if (value === null) return <span className="meter empty">no votes yet</span>;
  const color = value >= 70 ? 'var(--good)' : value >= 40 ? 'var(--mid)' : 'var(--bad)';
  return (
    <span className="meter" title={`${value}% of voters liked it`}>
      <span className="bar"><span style={{ width: `${value}%`, background: color }} /></span>
      <b style={{ color }}>{value}% validated</b>
    </span>
  );
}

function IdeaForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || { title: '', description: '', category: 'app' });
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try { await onSave(f); } catch (err) { setError(err.message); }
  };
  return (
    <form className="card ideaform" onSubmit={submit}>
      <input placeholder="Your idea in one line" value={f.title} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} required />
      <textarea placeholder="What problem does it solve? Who is it for?" value={f.description} maxLength={2000} onChange={(e) => setF({ ...f, description: e.target.value })} required />
      <div className="row">
        <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{EMOJI[c]} {c}</option>)}
        </select>
        <span className="grow" />
        {onCancel && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
        <button className="primary">{initial ? 'Save changes' : 'Post idea'}</button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

// ---------------------------------------------------------------- board
function Board({ onOpen }) {
  const [ideas, setIdeas] = useState([]);
  const [filters, setFilters] = useState({ q: '', category: 'all', sort: 'new', mine: 'false' });
  const [composing, setComposing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.ideas(filters).then((list) => { setIdeas(list); setError(''); }).catch((e) => setError(e.message));
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.q]);

  const replace = (idea) => setIdeas((list) => list.map((i) => (i._id === idea._id ? idea : i)));
  const set = (k, v) => setFilters({ ...filters, [k]: v });

  return (
    <>
      <div className="toolbar">
        <input className="search" placeholder="🔍 Search ideas…" value={filters.q} onChange={(e) => set('q', e.target.value)} />
        <select value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
          <option value="new">Newest</option><option value="top">Top rated</option><option value="controversial">Most debated</option>
        </select>
        <label className="check"><input type="checkbox" checked={filters.mine === 'true'} onChange={(e) => set('mine', String(e.target.checked))} /> Only mine</label>
        <button className="primary" onClick={() => setComposing(!composing)}>{composing ? 'Close' : '+ New idea'}</button>
      </div>
      <div className="chips">
        {['all', ...CATEGORIES].map((c) => (
          <button key={c} className={filters.category === c ? 'chip on' : 'chip'} onClick={() => set('category', c)}>{c === 'all' ? '🌐 all' : `${EMOJI[c]} ${c}`}</button>
        ))}
      </div>

      {composing && <IdeaForm onSave={async (f) => { const idea = await api.create(f); setIdeas([idea, ...ideas]); setComposing(false); }} />}
      {error && <p className="error">{error}</p>}
      {!error && ideas.length === 0 && <p className="muted center">No ideas here yet. Post the first one!</p>}

      <div className="grid">
        {ideas.map((idea) => (
          <article key={idea._id} className="card idea">
            <div className="top">
              <span className="cat">{EMOJI[idea.category]} {idea.category}</span>
              <Meter value={idea.validation} />
            </div>
            <h3 onClick={() => onOpen(idea._id)}>{idea.title}</h3>
            <p className="desc">{idea.description}</p>
            <div className="bottom">
              <span className="muted">by {idea.user?.name || 'deleted user'} · {new Date(idea.createdAt).toLocaleDateString()}</span>
              <VoteButtons idea={idea} onChange={replace} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- idea page
function Breakdown({ title, rows }) {
  const max = Math.max(...rows.map((r) => r.up + r.down), 1);
  return (
    <div>
      <h4>{title}</h4>
      {rows.map((r) => (
        <div className="brow" key={r.label}>
          <span className="blabel">{r.label}</span>
          <span className="bbar">
            <span className="bup" style={{ width: `${(r.up / max) * 100}%` }} />
            <span className="bdown" style={{ width: `${(r.down / max) * 100}%` }} />
          </span>
          <span className="muted">👍{r.up} 👎{r.down}</span>
        </div>
      ))}
    </div>
  );
}

function IdeaPage({ id, onBack }) {
  const [idea, setIdea] = useState(null);
  const [insights, setInsights] = useState(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.idea(id).then((i) => {
      setIdea(i);
      if (i.isMine) api.insights(id).then(setInsights).catch(() => {});
    }).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!idea) return <p className="muted">Loading…</p>;

  const remove = async () => {
    if (!confirm('Delete this idea for good?')) return;
    await api.remove(id);
    onBack();
  };

  return (
    <div className="detail">
      <button className="ghost" onClick={onBack}>← All ideas</button>
      {editing ? (
        <IdeaForm initial={{ title: idea.title, description: idea.description, category: idea.category }} onCancel={() => setEditing(false)}
          onSave={async (f) => { setIdea(await api.update(id, f)); setEditing(false); }} />
      ) : (
        <article className="card idea big">
          <div className="top"><span className="cat">{EMOJI[idea.category]} {idea.category}</span><Meter value={idea.validation} /></div>
          <h2>{idea.title}</h2>
          <p className="desc full">{idea.description}</p>
          <div className="bottom">
            <span className="muted">by {idea.user?.name} from {idea.user?.location} · 👍 {idea.upvotes} · 👎 {idea.downvotes}</span>
            <VoteButtons idea={idea} onChange={setIdea} />
          </div>
          {idea.isMine && (
            <div className="row owner">
              <button className="ghost" onClick={() => setEditing(true)}>✏️ Edit</button>
              <button className="ghost danger" onClick={remove}>🗑️ Delete</button>
            </div>
          )}
        </article>
      )}

      {idea.isMine && insights && (
        <section className="card insights">
          <h3>📊 Who is validating your idea?</h3>
          {insights.available ? (
            <div className="breakdowns">
              <Breakdown title="By age" rows={insights.byAge} />
              <Breakdown title="By city" rows={insights.byLocation} />
              <Breakdown title="By gender" rows={insights.byGender} />
            </div>
          ) : (
            <p className="muted">Insights unlock once {insights.needed} people have voted (so no single voter can be identified). Votes so far: {insights.voters}.</p>
          )}
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- profile
function Profile({ user, onOpen }) {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.dashboard().then(setStats); }, []);
  return (
    <div className="profile">
      <div className="card">
        <h2>👤 {user.name}</h2>
        <p className="muted">{user.email} · {user.age} · {user.location} · joined {new Date(user.createdAt).toLocaleDateString()}</p>
      </div>
      {stats && (
        <div className="stats">
          <div className="card stat"><b>{stats.ideas}</b><span>ideas posted</span></div>
          <div className="card stat"><b>{stats.upvotes}</b><span>👍 received</span></div>
          <div className="card stat"><b>{stats.downvotes}</b><span>👎 received</span></div>
          <div className="card stat"><b>{stats.validation ?? '—'}{stats.validation !== null && '%'}</b><span>overall validation</span></div>
        </div>
      )}
      {stats?.bestIdea && <p>🏆 Your best idea: <button className="linkbtn" onClick={() => onOpen(stats.bestIdea._id)}>{stats.bestIdea.title}</button></p>}
    </div>
  );
}

// ---------------------------------------------------------------- app shell
export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken());
  const [page, setPage] = useState({ name: 'board' });

  useEffect(() => {
    if (getToken()) api.me().then((d) => setUser(d.user)).catch(() => {}).finally(() => setChecking(false));
    const onLogout = () => setUser(null);
    window.addEventListener('validea-logout', onLogout);
    return () => window.removeEventListener('validea-logout', onLogout);
  }, []);

  const logout = () => { setToken(null); setUser(null); setPage({ name: 'board' }); };

  if (checking) return <p className="muted center">Loading…</p>;
  if (!user) return <AuthPage onAuthed={setUser} />;

  const open = (id) => setPage({ name: 'idea', id });

  return (
    <div className="shell">
      <nav>
        <b className="logo" onClick={() => setPage({ name: 'board' })}>💡 ValIdea</b>
        <span className="grow" />
        <button className={page.name === 'board' ? 'tab on' : 'tab'} onClick={() => setPage({ name: 'board' })}>Board</button>
        <button className={page.name === 'profile' ? 'tab on' : 'tab'} onClick={() => setPage({ name: 'profile' })}>Profile</button>
        <button className="ghost" onClick={logout}>Log out</button>
      </nav>
      <main>
        {page.name === 'board' && <Board onOpen={open} />}
        {page.name === 'idea' && <IdeaPage id={page.id} onBack={() => setPage({ name: 'board' })} />}
        {page.name === 'profile' && <Profile user={user} onOpen={open} />}
      </main>
    </div>
  );
}
