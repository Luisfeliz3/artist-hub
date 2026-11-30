import { useEffect, useRef, useState } from 'react';
import { ArrowOutward, CheckCircle, Headphones, PlayArrow, Search } from '@mui/icons-material';
import api from '../../services/api';
import { useDiscover } from './DiscoverProvider';

export function parseSpotifyLink(input) {
  const uri = input.trim().match(/^spotify:(track|album|artist|playlist):([A-Za-z0-9]{22})$/);
  if (uri) return { type: uri[1], id: uri[2] };
  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'https:' || url.hostname !== 'open.spotify.com') return null;
    const match = url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?(track|album|artist|playlist)\/([A-Za-z0-9]{22})\/?$/);
    return match ? { type: match[1], id: match[2] } : null;
  } catch {
    return null;
  }
}

function SpotifyIntegration() {
  const { pause } = useDiscover();
  const [input, setInput] = useState('');
  const [embed, setEmbed] = useState(null);
  const [linkError, setLinkError] = useState('');
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [configured, setConfigured] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/music/status', { signal: controller.signal })
      .then(response => setConfigured(response.data.spotify.catalogSearch))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (!submitted) return () => controller.abort();
    setLoading(true);
    setError('');
    setResults([]);
    api.get('/music/search', { params: { query: submitted.query, type: 'track' }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setResults(response.data.tracks?.items || []); })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Spotify search is unavailable. Paste a Spotify link above to load its player.');
          if (err.response?.data?.code === 'SPOTIFY_NOT_CONFIGURED') setConfigured(false);
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [submitted]);

  function openEmbed(value) {
    const parsed = parseSpotifyLink(value);
    if (!parsed) {
      setLinkError('Use an open.spotify.com album, track, artist, or playlist link.');
      return;
    }
    pause();
    setLinkError('');
    setEmbed(parsed);
  }

  return <div className="integration-panel">
    <div className="integration-intro"><div className="service-logo spotify-logo">≋</div><div>
      <h3>Spotify, right here.</h3><p>Bring a favorite album, track, playlist, or artist into the listening room.</p>
    </div><span className="integration-status"><CheckCircle />Link player ready</span></div>
    <form className="integration-form" onSubmit={event => { event.preventDefault(); openEmbed(input); }}>
      <label htmlFor="spotify-link">Spotify link</label><div className="integration-input-row">
        <input id="spotify-link" value={input} onChange={event => setInput(event.target.value)} placeholder="https://open.spotify.com/album/…" maxLength={300} />
        <button className="primary-action" disabled={!input.trim()}><PlayArrow />Load player</button></div>
      {linkError && <p role="alert" className="integration-error">{linkError}</p>}
    </form>
    {embed ? <div className="spotify-embed">
      <iframe title="Spotify music player" src={'https://open.spotify.com/embed/' + embed.type + '/' + embed.id + '?utm_source=generator'}
        width="100%" height={embed.type === 'track' ? 152 : 352} loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
      <a href={'https://open.spotify.com/' + embed.type + '/' + embed.id} target="_blank" rel="noreferrer">Open on Spotify <ArrowOutward /></a>
    </div> : <div className="integration-empty"><Headphones /><h4>Your listening room is ready.</h4>
      <p>Paste a Spotify link, or try a real album player.</p><button className="text-action" onClick={() => {
        const example = 'https://open.spotify.com/album/4m2880jivSbbyEGAKfITCa';
        setInput(example); openEmbed(example);
      }}>Try Daft Punk — Random Access Memories <ArrowOutward /></button></div>}
    <div className="integration-catalog-header"><h4>Search the Spotify catalog</h4>
      {configured === false && <p>Catalog search needs SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET on the backend. The link player above works now.</p>}</div>
    <form className="integration-search" onSubmit={event => { event.preventDefault(); setSubmitted({ query: query.trim() }); }}>
      <Search /><label className="sr-only" htmlFor="spotify-query">Search Spotify songs or artists</label>
      <input id="spotify-query" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search a song or artist" maxLength={100} />
      <button className="secondary-action" disabled={!query.trim() || loading || configured === false}>{loading ? 'Searching…' : 'Search'}</button>
    </form>
    {configured === false && query.trim() && <a className="provider-external-link" href={'https://open.spotify.com/search/' + encodeURIComponent(query.trim())} target="_blank" rel="noreferrer">Search on Spotify <ArrowOutward /></a>}
    {error && <p role="alert" className="integration-error">{error}</p>}
    <div className="platform-track-list">{results.filter(Boolean).map(item =>
      <div className="platform-track" key={item.id}><img src={item.album?.images?.[0]?.url} alt="" loading="lazy" />
        <div><strong>{item.name}</strong><span>{item.artists?.map(artist => artist.name).join(', ')}</span></div>
        <button className="secondary-action" aria-label={'Load Spotify player for ' + item.name} onClick={() => openEmbed('spotify:track:' + item.id)}><PlayArrow />Listen</button>
      </div>)}</div>
    {!loading && !error && submitted && !results.length && <p className="small-note" role="status">No Spotify tracks found for “{submitted.query}”.</p>}
  </div>;
}

function AppleIntegration() {
  const { pause } = useDiscover();
  const [input, setInput] = useState('');
  const [kind, setKind] = useState('song');
  const [request, setRequest] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const players = useRef(new Map());

  useEffect(() => {
    const controller = new AbortController();
    if (!request) return () => controller.abort();
    setLoading(true);
    setError('');
    setResults([]);
    api.get('/music/itunes/search', { params: { query: request.query, kind: request.kind }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setResults(response.data.results || []); })
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'Apple Music / iTunes search is temporarily unavailable.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [request]);

  function previewStarted(event) {
    pause();
    players.current.forEach(player => {
      if (player && player !== event.currentTarget) player.pause();
    });
  }

  return <div className="integration-panel">
    <div className="integration-intro"><div className="service-logo apple-logo">♫</div><div>
      <h3>Find it on Apple Music & iTunes.</h3><p>Search the real catalog, hear available song previews, and open the official release.</p>
    </div><span className="integration-status"><CheckCircle />Catalog available</span></div>
    <form className="integration-form" onSubmit={event => {
      event.preventDefault(); if (input.trim()) setRequest({ query: input.trim(), kind });
    }}>
      <label htmlFor="itunes-query">Artist, album, or song</label>
      <div className="integration-input-row"><input id="itunes-query" value={input} onChange={event => setInput(event.target.value)} maxLength={100} placeholder="Try J Dilla, Sade, or a favorite release" />
        <label className="sr-only" htmlFor="itunes-kind">Apple catalog result type</label>
        <select id="itunes-kind" value={kind} onChange={event => setKind(event.target.value)}><option value="song">Songs</option><option value="album">Albums</option></select>
        <button className="primary-action" disabled={!input.trim() || loading}><Search />{loading ? 'Searching…' : 'Search'}</button></div>
    </form>
    {!request && <div className="integration-empty"><MusicLibraryIcon /><h4>A deeper dig starts with a name.</h4>
      <p>Search a real artist to explore songs and albums from Apple’s catalog.</p><button className="text-action" onClick={() => { setInput('J Dilla'); setKind('song'); setRequest({ query: 'J Dilla', kind: 'song' }); }}>Explore J Dilla <ArrowOutward /></button></div>}
    {loading && <p className="catalog-loading" role="status">Searching Apple’s catalog…</p>}
    {error && <div className="integration-error" role="alert"><p>{error}</p><button className="secondary-action" onClick={() => setRequest({ ...request })}>Try again</button></div>}
    {!loading && !error && request && <p className="small-note" role="status">{results.length} {request.kind === 'album' ? 'albums' : 'songs'} from Apple Music / iTunes for “{request.query}”</p>}
    <div className="apple-results">{results.map(item => <article className="apple-result" key={item.id}>
      <img className="apple-artwork" src={item.image} alt={item.album + ' cover'} loading="lazy" />
      <div className="apple-result-copy"><span>{request.kind === 'album' ? 'Album' : 'Song'}{item.releaseDate ? ' · ' + item.releaseDate.slice(0, 4) : ''}</span>
        <h4>{item.title}{item.explicit && <span className="explicit-label" aria-label="Explicit content">E</span>}</h4>
        <p>{item.artist}</p><p className="apple-album">{item.album}</p>
        {item.previewUrl ? <audio ref={element => {
          if (element) players.current.set(item.id, element); else players.current.delete(item.id);
        }} controls preload="none" src={item.previewUrl} aria-label={'Apple preview of ' + item.title} onPlay={previewStarted} /> : <span className="small-note">Open the release to listen.</span>}
        <div className="apple-store-links"><a href={item.url} target="_blank" rel="noreferrer">
          <img src="https://tools.applemediaservices.com/api/badges/listen-on-apple-music/badge/en-us?size=250x83" alt="Listen on Apple Music" width="125" height="42" /></a>
          <a href={item.url + (item.url.includes('?') ? '&' : '?') + 'app=itunes'} target="_blank" rel="noreferrer">View in iTunes <ArrowOutward /></a></div>
      </div>
    </article>)}</div>
    {!loading && !error && request && !results.length && <div className="integration-empty"><h4>No catalog matches yet.</h4><p>Try another spelling or search for the artist’s name.</p></div>}
    <p className="small-note">Song previews and artwork are supplied by Apple to help discover releases. Availability varies by release and storefront.</p>
  </div>;
}

function MusicLibraryIcon() { return <Headphones />; }

export default function MusicIntegrations() {
  const [provider, setProvider] = useState('spotify');
  return <section className="music-integrations" aria-label="Streaming platform integrations">
    <div className="provider-tabs" role="group" aria-label="Music service">
      <button type="button" aria-pressed={provider === 'spotify'} className={provider === 'spotify' ? 'selected' : ''} onClick={() => setProvider('spotify')}><span className="spotify">≋</span>Spotify</button>
      <button type="button" aria-pressed={provider === 'itunes'} className={provider === 'itunes' ? 'selected' : ''} onClick={() => setProvider('itunes')}><span>♫</span>Apple Music / iTunes</button>
    </div>
    {provider === 'spotify' ? <SpotifyIntegration /> : <AppleIntegration />}
  </section>;
}
