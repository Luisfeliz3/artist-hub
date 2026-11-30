import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowForward, ArrowOutward, Check, Headphones, MusicNote, ShoppingBag, YouTube } from '@mui/icons-material';
import { useArtist } from '../components/discover/ArtistProvider';
import api from '../services/api';
import './discover.css';
import './artist.css';

export function ArtistAvatar({ large = false }) {
  const { artist } = useArtist();
  return <div className={'mella-avatar' + (large ? ' large' : '')}>{artist.profileImage ? <img src={artist.profileImage} alt={artist.name} referrerPolicy="no-referrer" /> : <span>MV</span>}</div>;
}
export function ArtistStatus() {
  const { loading, error, reload } = useArtist();
  if (loading) return <p className="mella-status" role="status">Loading MellaVoss’s profile…</p>;
  if (error) return <div className="mella-status" role="alert">{error}<button className="text-action" onClick={reload}>Retry</button></div>;
  return null;
}
export function ArtistContext() {
  const { artist } = useArtist();
  const { pathname } = useLocation();
  const hubPath = pathname.includes('shop') ? '/shop?artist=all' : pathname.includes('community') || pathname.includes('feed') ? '/feed?artist=all' : '/music?artist=all';
  return <div className="artist-context"><ArtistAvatar /><div className="artist-context-name"><Link to="/artist/mellavoss"><strong>{artist.name}</strong></Link><span>{artist.genre || 'Artist on Artist Hub'}</span></div><Link className="text-action mella-profile-link" to={hubPath}>Explore all artists <ArrowOutward /></Link></div>;
}
export function ArtistEmpty({ icon = <MusicNote />, title, text }) {
  return <div className="mella-empty">{icon}<h3>{title}</h3><p>{text}</p></div>;
}
export function PublicVideos() {
  const { youtube } = useArtist();
  if (!youtube?.videos?.length) return <ArtistEmpty icon={<YouTube />} title="The next upload starts here." text="MellaVoss’s public YouTube videos will appear here when they’re available." />;
  return <div className="mella-video-grid">{youtube.videos.map(video => <article key={video.id}><a href={video.url} target="_blank" rel="noreferrer"><img src={video.image} alt="" loading="lazy" referrerPolicy="no-referrer" /><h3>{video.title}</h3></a><p>{Number(video.views || 0).toLocaleString()} views · {new Date(video.publishedAt).toLocaleDateString()}</p></article>)}</div>;
}
export function ArtistCrossLinks() {
  return <nav className="cross-links mella-cross-links" aria-label="Explore MellaVoss"><Link to="/artist/mellavoss/music"><Headphones /><span>Music<strong>Releases & videos</strong></span><ArrowForward /></Link><Link to="/artist/mellavoss/shop"><ShoppingBag /><span>Shop<strong>The artist’s collection</strong></span><ArrowForward /></Link><Link to="/artist/mellavoss/community"><YouTube /><span>Community<strong>Updates from MellaVoss</strong></span><ArrowForward /></Link></nav>;
}
function Shell({ section, title, description, children }) {
  return <main className="discover mella-page"><div className="discover-breadcrumb"><Link to="/">Artist Hub</Link><span>/</span>{section}</div><div className="discover-heading"><div><h1>{title}</h1><p>{description}</p></div></div><ArtistContext /><ArtistStatus />{children}<ArtistCrossLinks /></main>;
}
export function ArtistProfilePage() {
  const { artist, youtube, isOwner, reload } = useArtist();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  async function save(event) {
    event.preventDefault(); setSaving(true); setMessage('');
    try { await api.put('/artist-pages/mellavoss', draft); await reload(); setEditing(false); setMessage('Artist profile saved.'); }
    catch (err) { setMessage(err.response?.data?.message || 'Could not save. Please retry.'); }
    finally { setSaving(false); }
  }
  return <main className="discover mella-page"><div className="discover-breadcrumb"><Link to="/">Artist Hub</Link><span>/</span>{artist.name}</div><ArtistStatus />
    <section className="mella-profile-hero"><span className="eyebrow">THE ARTIST. THE MUSIC. THE COMMUNITY.</span><div className="mella-profile-identity"><ArtistAvatar large /><div><h1>{artist.name}</h1><p>{artist.genre || 'Artist on Artist Hub'}</p></div></div>
      <p className="mella-bio">{artist.bio || 'Music, videos, and updates from ' + artist.name + '.'}</p>
      <div className="hero-actions"><a className="primary-action" href={artist.youtubeUrl} target="_blank" rel="noreferrer"><YouTube />Visit YouTube channel <ArrowOutward /></a>{artist.website && <a className="text-action" href={artist.website} target="_blank" rel="noreferrer">Official website <ArrowOutward /></a>}
        {isOwner && <button className="secondary-action" onClick={() => { setDraft({ bio: artist.bio, genre: artist.genre, website: artist.website }); setEditing(true); setMessage(''); }}>Edit artist profile</button>}</div>
    </section>
    {message && <p className="mella-status" role="status">{message}</p>}
    {editing && <form className="mella-edit-form" onSubmit={save}><h2>Make it yours</h2><p>This information appears on MellaVoss’s public artist page.</p><label>Artist name<input value={artist.name} disabled /></label><label>Bio<textarea value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} maxLength={1000} rows={4} /></label><label>Genre<input value={draft.genre} onChange={event => setDraft({ ...draft, genre: event.target.value })} maxLength={80} placeholder="Add your genre" /></label><label>Official website<input value={draft.website} onChange={event => setDraft({ ...draft, website: event.target.value })} maxLength={300} placeholder="https://…" type="url" /></label><div className="hero-actions"><button className="primary-action" disabled={saving}>{saving ? 'Saving…' : 'Save artist profile'}</button><button type="button" className="text-action" onClick={() => setEditing(false)} disabled={saving}>Cancel</button></div></form>}
    {youtube && <section className="mella-channel-stats" aria-label="Public YouTube channel totals">{[['Views', youtube.channel.views], ['Subscribers', youtube.channel.subscribers], ['Public videos', youtube.channel.videos]].map(([label, value]) => <div key={label}><strong>{value == null ? 'Unavailable' : Number(value).toLocaleString()}</strong><span>{label}</span></div>)}<p>Public YouTube channel totals. Subscriber counts may be rounded or hidden.</p></section>}
    <ArtistCrossLinks /><section className="mella-section"><div className="section-title"><h2>From the channel</h2><a className="text-action" href={artist.youtubeUrl} target="_blank" rel="noreferrer">YouTube <ArrowOutward /></a></div><PublicVideos /></section>
    {isOwner && <p className="mella-owner-note"><Check />You manage this artist page.<Link to="/connections">Manage connected accounts <ArrowForward /></Link></p>}
  </main>;
}
export function ArtistMusicPage() {
  const { artist } = useArtist();
  return <Shell section="Music" title={artist.name + ' · Music'} description="The albums, singles, and videos in one place."><section className="mella-section"><div className="section-title"><h2>Albums & singles</h2><span>0 releases</span></div><ArtistEmpty icon={<Headphones />} title="A catalog ready for your sound." text="No albums or singles have been published on Artist Hub yet. Verified release links and artwork will appear here when added." /></section><section className="mella-section"><h2>From YouTube</h2><PublicVideos /></section></Shell>;
}
export function ArtistShopPage() {
  const { artist } = useArtist();
  return <Shell section="Shop" title={artist.name + ' · Shop'} description="Artist merchandise, collected in one place."><section className="mella-shop-banner"><ShoppingBag /><span className="eyebrow">THE NEXT DROP</span><h2>A collection worth waiting for.</h2><p>Official {artist.name} merchandise will appear here when products are added.</p></section><ArtistEmpty icon={<ShoppingBag />} title="No merchandise available yet." text="There are no products for sale or orders to place right now." /></Shell>;
}
export function ArtistCommunityPage() {
  const { artist } = useArtist();
  return <Shell section="Social Feed" title={artist.name + ' · Community'} description="A space for the artist and the people who listen."><div className="community-layout"><section className="community-main"><div className="community-welcome"><span className="eyebrow">THE INNER CIRCLE</span><h2>Stay close to what’s next.</h2><p>Studio updates, release stories, and conversations around {artist.name}.</p></div><ArtistEmpty title="The conversation is just getting started." text="No community posts have been published yet. Posting, comments, and likes will be connected next." /></section><aside className="community-sidebar"><section className="sidebar-panel"><ArtistAvatar /><h3>{artist.name}</h3><p>{artist.bio || 'Follow the music and the next chapter.'}</p><Link to="/artist/mellavoss">Meet the artist <ArrowForward /></Link></section><section className="sidebar-panel community-values"><h3>A good place to be.</h3><p><Check />Respect the people behind the music.</p><p><Check />Share something worth discovering.</p></section></aside></div></Shell>;
}
export function FeaturedArtistCard() {
  const { artist, published } = useArtist();
  if (!published) return null;
  return <Link to="/artist/mellavoss" className="mella-featured-card"><ArtistAvatar large /><div><span className="eyebrow">FEATURED ARTIST</span><h2>{artist.name}</h2><p>{artist.bio || 'Meet the artist, explore the channel, and follow the next chapter.'}</p><span className="text-action">Explore artist profile <ArrowForward /></span></div><ArrowOutward className="featured-card-arrow" /></Link>;
}

export function ArtistDirectoryPage() {
  const { artist } = useArtist();
  return <main className="discover mella-page"><div className="discover-heading"><div><h1>Meet the artist.</h1><p>The people behind the music on Artist Hub.</p></div></div><ArtistStatus /><Link to="/artist/mellavoss" className="mella-directory-card"><ArtistAvatar large /><div><h2>{artist.name}</h2><p>{artist.genre || 'Artist on Artist Hub'}</p><span className="text-action">View artist profile <ArrowForward /></span></div></Link></main>;
}
