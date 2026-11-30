import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useArtist } from '../components/discover/ArtistProvider';
import { ArrowOutward, CheckCircle, LinkOff, Refresh, YouTube } from '@mui/icons-material';
import api from '../services/api';
import './discover.css';
import './connections.css';

const errors = {
  cancelled: 'YouTube connection was cancelled. Your current connection has not changed.',
  invalid_state: 'This connection expired. Start again from this page.',
  permission_required: 'Allow read-only YouTube access to connect your channel. Please try again.',
  no_channel: 'That Google account has no YouTube channel. Try the account that manages your channel.',
  api_disabled: 'YouTube Data API v3 must be enabled in the Artist Hub Google Cloud project.',
  quota_exceeded: 'YouTube’s request limit has been reached. Please try again later.',
  reconnect_required: 'Google access has expired. Connect YouTube again.',
};
const count = value => value == null ? 'Unavailable' : new Intl.NumberFormat('en-US').format(Number(value));

export default function ConnectionsPage() {
  const { reload: reloadArtist, published } = useArtist();
  const navigate = useNavigate();
  async function publishArtist() {
    setBusy(true); setError('');
    try {
      await api.post('/artist-pages/mellavoss', {}, { timeout: 65000 });
      await reloadArtist(); navigate('/artist/mellavoss');
    } catch (err) { setError(err.response?.data?.message || 'Could not create the artist page. Please retry.'); }
    finally { setBusy(false); }
  }
  const [connection, setConnection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const started = useRef(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/youtube/connection', { timeout: 65000 });
      setConnection(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Your channel could not be loaded. Give the server a moment to wake up, then retry.');
      if (err.response?.data?.connected) setConnection(previous => previous || { connected: true });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const code = new URLSearchParams(window.location.hash.slice(1)).get('youtube_code');
    const result = params.get('youtube');
    if (code || result) window.history.replaceState(null, '', '/connections');
    (async () => {
      if (result) setError(errors[result] || 'YouTube could not be connected. Please try again.');
      if (code) {
        const verifier = sessionStorage.getItem('youtube_verifier');
        try {
          if (!verifier) throw new Error('This connection belongs to another browser session. Connect again here.');
          await api.post('/youtube/complete', { code, verifier }, { timeout: 65000 });
          setNotice('Your YouTube channel is connected. Only you can see this dashboard.');
        } catch (err) {
          setError(err.response?.data?.message || err.message || 'Could not finish connecting. Please try again.');
        } finally { sessionStorage.removeItem('youtube_verifier'); }
      }
      await load();
    })();
  }, [load]);

  async function connect() {
    setBusy(true); setError(''); setNotice('');
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const verifier = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      sessionStorage.setItem('youtube_verifier', verifier);
      const response = await api.post('/youtube/connect', { challenge }, { timeout: 65000 });
      const destination = new URL(response.data.url);
      if (destination.origin !== 'https://accounts.google.com') throw new Error('Unexpected connection address. Please retry.');
      window.location.assign(destination.href);
    } catch (err) {
      sessionStorage.removeItem('youtube_verifier');
      setError(err.response?.data?.message || 'Could not start the connection. Please retry.');
      setBusy(false);
    }
  }
  async function disconnect() {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await api.delete('/youtube/connection', { timeout: 65000 });
      setConnection(response.data);
      setNotice('YouTube is disconnected from Artist Hub. You can also remove its permission in your Google account.');
    } catch (err) { setError(err.response?.data?.message || 'Could not disconnect. Please retry.'); }
    finally { setBusy(false); }
  }
  const channel = connection?.channel;
  return <main className="discover connections-page">
    <div className="discover-breadcrumb"><Link to="/profile">Your profile</Link><span>/</span>Connected accounts</div>
    <header className="connections-heading"><span className="eyebrow">YOUR ARTIST WORKSPACE</span><h1>Bring your channel home.</h1>
      <p>Connect YouTube to see your channel and recent uploads together in Artist Hub.</p></header>
    {error && <div role="alert" className="connection-message connection-error">{error}<button onClick={() => { setError(''); load(); }} disabled={loading || busy}>Retry</button></div>}
    {notice && <div role="status" className="connection-message">{notice}</div>}
    <section className="youtube-connection">
      <div className="connection-heading"><div className="youtube-badge"><YouTube /></div><div><h2>YouTube</h2><p>Channel overview & recent videos</p></div>
        {connection?.connected && <span className="connection-status"><CheckCircle />Connected</span>}</div>
      {loading ? <p role="status" className="connection-loading">Loading your connection… Free hosting can take a moment to wake up.</p> : <>
        {channel ? <><div className="connected-channel">{channel.image && <img src={channel.image} alt="" referrerPolicy="no-referrer" />}<div><h3>{channel.title}</h3><a href={channel.url} target="_blank" rel="noreferrer">View channel on YouTube <ArrowOutward /></a></div></div>
          <div className="youtube-metrics"><div><span>Channel views</span><strong>{count(channel.views)}</strong></div><div><span>Subscribers</span><strong>{count(channel.subscribers)}</strong></div><div><span>Public videos</span><strong>{count(channel.videos)}</strong></div></div>
          <p className="connection-footnote">Subscribers may be rounded or hidden by YouTube. Updated {new Date(connection.updatedAt).toLocaleString()}.</p></> : <div className="youtube-connect-intro"><h3>{connection?.connected ? 'Reconnect your channel' : 'Your music. Your videos. Your numbers.'}</h3><p>Choose the Google account or Brand Account that manages your YouTube channel. Your connection and this dashboard stay private.</p></div>}
        <div className="connection-actions"><button className="primary-action" onClick={connect} disabled={busy || connection?.configured === false}><YouTube />{busy ? 'Please wait…' : connection?.connected ? 'Reconnect / change channel' : 'Connect YouTube channel'}</button>
          {connection?.connected && <><button className="secondary-action" disabled={busy} onClick={() => { setError(''); load(); }}><Refresh />Refresh</button><button className="text-action" onClick={disconnect} disabled={busy}><LinkOff />Disconnect</button></>}</div>
        {connection?.configured === false && <p role="status">Google OAuth must be configured on the server before connecting YouTube.</p>}
      </>}
      <div className="connection-permission"><CheckCircle /><p>Read-only access. Artist Hub can view your YouTube account information, including private video metadata. This page shows channel totals and recent videos only to you. It cannot upload, edit, or delete videos. Disconnect here to remove stored access, or <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">manage Google permissions</a>.</p></div>
    </section>
    {channel?.id === 'UCWLSsMmy8cgs_7aId-tm4Kw' && <section className="youtube-connection" style={{ marginTop: 24 }}><h2>MellaVoss on Artist Hub</h2><p>Create the public artist identity from this verified channel. Only public channel information will appear on the artist page. Private videos stay in this connection dashboard.</p>{published ? <Link className="primary-action" to="/artist/mellavoss">View artist profile</Link> : <button className="primary-action" disabled={busy} onClick={publishArtist}>Create MellaVoss artist profile</button>}</section>}
    {channel && <section className="connected-videos"><div className="connection-video-heading"><h2>Recent uploads</h2><span>From your connected channel</span></div>
      {connection.videosUnavailable ? <p role="status">Your channel totals loaded, but recent uploads are temporarily unavailable. Try Refresh.</p> : connection.videos.length ? <div className="youtube-video-grid">{connection.videos.map(video => <article key={video.id}>
        <a className="youtube-video-art" href={video.url} target="_blank" rel="noreferrer">{video.image && <img src={video.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}<span><YouTube />Watch on YouTube</span></a>
        <p className="youtube-video-date">{video.visibility && video.visibility !== 'public' ? video.visibility + ' · ' : ''}{video.publishedAt && new Date(video.publishedAt).toLocaleDateString()}</p><h3><a href={video.url} target="_blank" rel="noreferrer">{video.title}</a></h3>
        <div className="youtube-video-stats"><span>{count(video.views)} views</span><span>{count(video.likes)} likes</span><span>{count(video.comments)} comments</span></div>
      </article>)}</div> : <p>No uploads yet. Your videos will appear here once this channel has uploads available.</p>}
    </section>}
    <p className="connection-footnote">This overview uses the YouTube Data API. Watch time, revenue, and audience breakdowns are not connected yet.</p>
  </main>;
}
