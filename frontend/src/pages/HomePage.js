import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tab, Tabs } from '@mui/material';
import { ArrowForward, ArrowOutward, ChatBubbleOutline, Headphones, MusicNote,
  PlayArrow, Search, ShoppingBag } from '@mui/icons-material';
import api from '../services/api';
import { artists as previewArtists, merchandise, releases } from '../data/discover';
import { Artwork, CommunityPost } from './DiscoverPages';
import { useDiscover } from '../components/discover/DiscoverProvider';
import MusicIntegrations from '../components/discover/MusicIntegrations';
import { useArtist } from '../components/discover/ArtistProvider';
import { FeaturedArtistCard } from './ArtistPages';
import './home.css';

const artistName = artist => artist?.artistProfile?.stageName || artist?.username || artist?.name || 'Artist';
const isRelease = product => ['album', 'single', 'ep'].includes(product.type) ||
  (product.category === 'digital' && /\b(album|single|ep)\b/i.test(product.name));
const formatPrice = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value || 0);

function SectionHeading({ title, description, to, action }) {
  return <div className="home-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    {to && <Link className="text-action" to={to}>{action || 'Explore'}<ArrowForward /></Link>}</div>;
}

function FeaturedContent() {
  const { play } = useDiscover();
  return <div className="home-featured-grid">
    <Link className="featured-story" to="/feed?artist=nova_rhythm#studio-note">
      <img src="/artist-hub-studio.jpg" alt="A late-night studio session with a beat sampler and vinyl" />
      <div><span className="eyebrow">BEHIND THE RECORD · SAMPLE STORY</span><h3>Where the late nights<br />become the music.</h3>
        <p>Step inside the studio, hear the story, and join the conversation.</p><span className="text-action">Inside the studio <ArrowOutward /></span></div>
    </Link>
    <div className="featured-side">
      <article className="featured-release"><Artwork release={releases[0]} /><div><span className="eyebrow">RELEASE SPOTLIGHT · PREVIEW</span>
        <h3>Neon Dreams</h3><p>Nova Rhythm · Album · 12 tracks</p><button className="text-action" onClick={() => play(releases[0])}><PlayArrow />Play sample audio</button>
        <Link to="/music?artist=nova_rhythm#release-neon-dreams">Explore the release <ArrowForward /></Link></div></article>
      <Link className="featured-drop" to="/shop?artist=nova_rhythm"><img src={merchandise[1].image} alt="Heather gray hoodie from the preview collection" loading="lazy" />
        <div><span className="eyebrow">THE STUDIO COLLECTION · PREVIEW</span><h3>Keep the connection<br />in your rotation.</h3><p>Hoodies, tees, hats, and vinyl.</p><span className="text-action">Shop the collection <ArrowOutward /></span></div></Link>
    </div>
  </div>;
}

function TrendingCard({ product }) {
  return <Link className="home-trending-card" to={'/search?q=' + encodeURIComponent(product.name)}>
    <div className="home-trending-image">
      {product.images?.[0]?.url ? <img src={product.images[0].url} alt={product.name} loading="lazy" /> :
        <div className="trending-placeholder">{isRelease(product) ? <MusicNote /> : <ShoppingBag />}</div>}
      <span>{isRelease(product) ? 'Music' : product.category === 'ticket' ? 'Live shows' : 'Shop'}</span>
      <div className="trending-arrow"><ArrowOutward /></div>
    </div>
    <span className="trending-artist">{artistName(product.artist)}</span><h3>{product.name}</h3>
    <div className="trending-card-bottom"><strong>{formatPrice(product.price)}</strong><span>View details <ArrowForward /></span></div>
  </Link>;
}

function PreviewTrending() {
  return <div className="home-trending-grid">
    {releases.slice(0, 2).map(release => <Link key={release.id} className="home-trending-card" to={'/music?artist=' + release.artist + '#release-' + release.id}>
      <Artwork release={release} /><span className="trending-artist">Nova Rhythm · Sample release</span><h3>{release.title}</h3>
      <div className="trending-card-bottom"><span>{release.kind} · {release.year}</span><span>Listen <ArrowForward /></span></div>
    </Link>)}
    {merchandise.slice(0, 2).map(item => <Link key={item.id} className="home-trending-card" to={'/shop?artist=' + item.artist}>
      <div className="home-trending-image"><img src={item.image} alt={item.name + ' from the sample collection'} loading="lazy" /><span>Sample merch</span></div>
      <span className="trending-artist">Nova Rhythm · Sample collection</span><h3>{item.name}</h3>
      <div className="trending-card-bottom"><strong>{formatPrice(item.price)}</strong><span>Explore <ArrowForward /></span></div>
    </Link>)}
  </div>;
}

export default function HomePage() {
  const navigate = useNavigate();
  const { play, posts } = useDiscover();
  const { artist: featuredArtist, published } = useArtist();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('featured');
  const [catalogArtists, setCatalogArtists] = useState([]);
  const [trending, setTrending] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [retry, setRetry] = useState(0);
  const hero = releases[0];

  useEffect(() => {
    const controller = new AbortController();
    setCatalogLoading(true);
    setCatalogError(false);
    Promise.allSettled([
      api.get('/artists', { params: { limit: 4 }, signal: controller.signal }),
      api.get('/products', { params: { sort: 'popular' }, signal: controller.signal }),
    ]).then(([artistResult, productResult]) => {
      if (controller.signal.aborted) return;
      if (artistResult.status === 'fulfilled') {
        const data = artistResult.value.data;
        setCatalogArtists(Array.isArray(data) ? data.slice(0, 4) : (data.artists || []).slice(0, 4));
      }
      if (productResult.status === 'fulfilled') {
        setTrending(productResult.value.data.filter(product => product.isActive !== false).slice(0, 4));
      }
      setCatalogError(artistResult.status === 'rejected' || productResult.status === 'rejected');
      setCatalogLoading(false);
    });
    return () => controller.abort();
  }, [retry]);

  const communityArtists = catalogArtists.length ? catalogArtists : previewArtists;
  const artists = published ? [{ ...featuredArtist, _id: featuredArtist.id, publicPath: '/artist/mellavoss' },
    ...communityArtists.filter(artist => artist.id !== featuredArtist.id && artist._id !== featuredArtist.id)] : communityArtists;
  const tabs = [
    { value: 'featured', label: 'Featured Content' },
    { value: 'latest', label: 'Latest Posts' },
    { value: 'platforms', label: 'Spotify & iTunes' },
  ];

  function handleSearch(event) {
    event.preventDefault();
    if (query.trim()) navigate('/search?q=' + encodeURIComponent(query.trim()));
  }

  return <div className="discover home-page" style={{ '--home-studio-image': 'url("/artist-hub-studio.jpg")' }}>
    <section className="home-hero">
      <div className="home-hero-copy"><span className="eyebrow"><span className="live-dot" /> THE SOUND. THE CULTURE. THE COMMUNITY.</span>
        <h1>Your next favorite<br />starts <em>here.</em></h1>
        <p>Find the music. Rep the artist.<br />Be part of the conversation.</p>
        <form className="home-search" onSubmit={handleSearch}><Search />
          <label className="sr-only" htmlFor="home-query">Search artists, music, or products</label>
          <input id="home-query" value={query} onChange={event => setQuery(event.target.value)} maxLength={100} placeholder="Search artists, music, or merch…" type="search" />
          <button aria-label="Search Artist Hub" disabled={!query.trim()}><ArrowForward /></button>
        </form>
        <div className="home-hero-actions"><Link className="primary-action" to="/music"><Headphones />Explore the music</Link><Link className="text-action" to="/feed">Find your people <ArrowOutward /></Link></div>
      </div>
      <div className="home-hero-release"><div className="home-release-float"><Artwork release={hero} />
        <button aria-label="Play Neon Dreams sample audio" onClick={() => play(hero)}><PlayArrow /></button></div>
        <div className="home-release-caption"><span>IN THE SPOTLIGHT · SAMPLE RELEASE</span><strong>Neon Dreams <span>by Nova Rhythm</span></strong></div>
      </div>
    </section>

    <nav className="home-paths" aria-label="Explore Artist Hub">
      <Link to="/music"><span className="home-path-icon"><MusicNote /></span><div><strong>Find your sound</strong><span>Albums, singles & new discoveries</span></div><ArrowOutward /></Link>
      <Link to="/shop"><span className="home-path-icon"><ShoppingBag /></span><div><strong>Wear your support</strong><span>Artist merch, made for your rotation</span></div><ArrowOutward /></Link>
      <Link to="/feed"><span className="home-path-icon"><ChatBubbleOutline /></span><div><strong>Get a little closer</strong><span>Studio stories & real conversations</span></div><ArrowOutward /></Link>
    </nav>

    <section className="home-artists-section">
      <SectionHeading title="Meet the artists" description={catalogArtists.length ? 'From the Artist Hub community.' : 'Get to know the artists in this layout preview.'} to="/artists" action="All artists" />
      <div className="home-artist-grid">{artists.map((artist, index) => {
        const name = artistName(artist);
        const preview = previewArtists.find(item => item.id === artist.username || item.id === artist.id);
        const target = artist.publicPath || (preview ? '/music?artist=' + preview.id : '/artists?search=' + encodeURIComponent(artist.username || name));
        return <Link to={target} className="home-artist-tile" key={artist._id || artist.id}>
          <div className="home-artist-avatar" style={{ '--tile-color': preview?.color || previewArtists[index]?.color || '#b59aff' }}>
            {artist.profileImage ? <img src={artist.profileImage} alt="" loading="lazy" /> : <span>{name.split(/[ _]/).map(part => part[0]).slice(0, 2).join('').toUpperCase()}</span>}
          </div><div><strong>{name}</strong><span>{artist.artistProfile?.genre?.slice(0, 2).join(' · ') || artist.genre || 'Independent artist'}</span></div><ArrowOutward />
        </Link>;
      })}</div>
    </section>

    <FeaturedArtistCard />

    <section className="home-editorial-section">
      <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Homepage content" className="home-content-tabs">
        {tabs.map(tab => <Tab key={tab.value} value={tab.value} label={tab.label} id={'home-tab-' + tab.value} aria-controls={'home-panel-' + tab.value} />)}
      </Tabs>
      <div role="tabpanel" id={'home-panel-' + activeTab} aria-labelledby={'home-tab-' + activeTab} className="home-content-panel">
        {activeTab === 'featured' && <FeaturedContent />}
        {activeTab === 'latest' && <><div className="home-panel-heading"><div><h3>From the inner circle.</h3><p>Sample community posts, including anything you shared in this preview.</p></div><Link className="text-action" to="/feed">Join the conversation <ArrowForward /></Link></div>
          <div className="home-posts-grid">{posts.slice(0, 3).map(post => <CommunityPost post={post} key={post.id} />)}</div></>}
        {activeTab === 'platforms' && <MusicIntegrations />}
      </div>
    </section>

    <section className="home-trending-section">
      <SectionHeading title="Trending Now" description={trending.length ? 'Popular in the saved catalog, ordered by recorded sales.' : 'A few preview picks from the music and merch collections.'} to="/shop?artist=all" action="Explore the shop" />
      {catalogLoading ? <div className="home-trending-grid" aria-label="Loading catalog" role="status">{[0, 1, 2, 3].map(item => <div key={item} className="home-card-skeleton" />)}</div> :
        trending.length ? <div className="home-trending-grid">{trending.map(product => <TrendingCard product={product} key={product._id} />)}</div> : <PreviewTrending />}
      {catalogError && <div className="home-catalog-notice" role="status"><span>Some live catalog data couldn’t load. Preview content is available.</span><button onClick={() => setRetry(retry + 1)}>Retry catalog</button></div>}
    </section>

    <section className="home-community-callout"><div><span className="eyebrow">MAKE YOURSELF AT HOME</span><h2>Good music travels.<br />Great communities stay.</h2><p>Share what’s on repeat, hear how it was made, and connect with the people behind it.</p>
      <Link className="primary-action" to="/feed">Step into the community <ArrowForward /></Link></div>
      <div className="home-community-note"><span>STUDIO NOTES</span><blockquote>“Dusty samples or clean synths? Tell me what you want to hear next.”</blockquote><div className="home-note-author"><span className="artist-avatar">NR</span><div><strong>Nova Rhythm</strong><span>Sample community conversation</span></div></div></div>
    </section>
  </div>;
}
