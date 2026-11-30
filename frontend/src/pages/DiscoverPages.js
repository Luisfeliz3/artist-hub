import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Dialog, DialogContent, Drawer, IconButton } from '@mui/material';
import { ArrowForward, ArrowOutward, Check, Close, Favorite, FavoriteBorder,
  Headphones, MusicNote, Pause, PlayArrow, Search, ShoppingBag, ChatBubbleOutline,
  Send, Share, GraphicEq, Add, Remove, CheckCircle } from '@mui/icons-material';
import { toast } from 'react-hot-toast';
import { artists, releases, merchandise } from '../data/discover';
import { useDiscover } from '../components/discover/DiscoverProvider';
import { useArtist } from '../components/discover/ArtistProvider';
import api from '../services/api';
import './discover.css';

const artistFor = id => artists.find(artist => artist.id === id) || artists[0];
const selectedArtist = params => {
  const id = params.get('artist');
  return id === 'all' || artists.some(artist => artist.id === id) ? id : 'nova_rhythm';
};
const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
const time = value => Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');

export function Artwork({ release, small = false }) {
  return <div className={'release-art ' + release.palette + (small ? ' small' : '')}>
    <div className="art-orbit" />
    {!small && <><span className="art-artist">{artistFor(release.artist).name}</span>
      <strong>{release.title}</strong><span className="art-edition">{release.kind} / {release.year}</span></>}
  </div>;
}

function PageShell({ section, title, description, children, tools }) {
  const [params, setParams] = useSearchParams();
  const { artist: realArtist, published } = useArtist();
  const selected = selectedArtist(params);
  const artist = artistFor(selected);
  return <div className="discover" style={{ '--studio-image': 'url("/artist-hub-studio.jpg")' }}>
    <div className="discover-heading">
      <div><div className="discover-breadcrumb"><Link to="/">Artist Hub</Link><span>/</span>{section}</div>
        <h1>{title}</h1><p>{description}</p></div>
      {tools}
    </div>
    <div className="artist-context">
      <div className="artist-avatar" style={{ '--artist-color': artist.color }}>{selected === 'all' ? 'AH' : artist.initials}</div>
      <div className="artist-context-name"><strong>{selected === 'all' ? 'All artists' : artist.name}</strong>
        <span>{selected === 'all' ? 'Discover the whole community' : artist.genre}</span></div>
      <label className="artist-picker"><span className="sr-only">Choose an artist</span>
        <select value={selected} onChange={event => {
          const next = new URLSearchParams(params); next.set('artist', event.target.value); setParams(next);
        }}>
          {published && <option value="mellavoss">{realArtist.name}</option>}
          {artists.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          <option value="all">All artists</option>
        </select>
      </label>
      <span className="preview-label">Layout preview · sample content</span>
    </div>
    {children}
  </div>;
}

function FilterChips({ options, value, onChange, label }) {
  return <div className="filter-chips" role="group" aria-label={label}>
    {options.map(option => <button key={option} type="button" aria-pressed={value === option}
      className={value === option ? 'selected' : ''} onClick={() => onChange(option)}>{option}</button>)}
  </div>;
}

function CatalogSearch({ value, onChange, placeholder }) {
  return <label className="catalog-search"><Search fontSize="small" /><span className="sr-only">{placeholder}</span>
    <input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} type="search" /></label>;
}

function PlatformLinks({ release }) {
  const term = encodeURIComponent(artistFor(release.artist).name + ' ' + release.title);
  return <div className="platform-links" aria-label={'Find ' + release.title + ' on streaming platforms'}>
    <a href={'https://www.youtube.com/results?search_query=' + term} target="_blank" rel="noreferrer" title="Find on YouTube"><span className="platform-dot youtube">▶</span>YouTube<ArrowOutward /></a>
    <a href={'https://open.spotify.com/search/' + term} target="_blank" rel="noreferrer" title="Find on Spotify"><span className="platform-dot spotify">≋</span>Spotify<ArrowOutward /></a>
    <a href={'https://music.apple.com/us/search?term=' + term} target="_blank" rel="noreferrer" title="Find on Apple Music / iTunes"><span className="platform-dot apple">♫</span>Apple / iTunes<ArrowOutward /></a>
  </div>;
}

export function ReleaseCard({ release }) {
  const { play, track, playing } = useDiscover();
  const active = track?.id === release.id && playing;
  return <article className="release-card" id={"release-" + release.id}>
    <div className="release-cover"><Artwork release={release} />
      <button className="cover-play" aria-label={(active ? 'Pause ' : 'Play demo preview for ') + release.title} onClick={() => play(release)}>
        {active ? <Pause /> : <PlayArrow />}</button></div>
    <div className="card-meta"><span>{release.kind} · {release.year}</span><span>{release.tracks} {release.tracks === 1 ? 'track' : 'tracks'}</span></div>
    <h3>{release.title}</h3><p className="muted">{artistFor(release.artist).name}</p>
    <PlatformLinks release={release} />
    <div className="stream-status"><GraphicEq fontSize="small" /><span>Stream totals awaiting connection</span></div>
  </article>;
}

export function MusicPage() {
  const [params] = useSearchParams();
  const selected = selectedArtist(params);
  const [kind, setKind] = useState('All releases');
  const [query, setQuery] = useState('');
  const { play, playing, track } = useDiscover();
  const catalog = releases.filter(release => selected === 'all' || release.artist === selected);
  const hero = catalog[0] || releases[0];
  const visible = catalog.filter(release => (kind === 'All releases' || release.kind === kind) &&
    (release.title + ' ' + artistFor(release.artist).name).toLowerCase().includes(query.toLowerCase().trim()));
  return <PageShell section="Music" title="Stay close to the sound." description="The albums, the singles, and everything in between.">
    <section className="music-hero">
      <div className="hero-copy"><span className="eyebrow"><span className="live-dot" /> IN THE ROTATION</span>
        <h2>{hero.title}</h2><p>{artistFor(hero.artist).bio}</p>
        <span className="hero-release-meta">{hero.kind} · {hero.year} · {hero.tracks} tracks</span>
        <div className="hero-actions"><button className="primary-action" onClick={() => play(hero)}>
          {playing && track?.id === hero.id ? <Pause /> : <PlayArrow />}Play demo preview</button>
          <Link className="text-action" to={'/feed?artist=' + hero.artist}>Inside the studio <ArrowUpRight /></Link></div>
      </div><div className="hero-record"><Artwork release={hero} /><div className="vinyl-disc" /></div>
    </section>
    <div className="section-toolbar"><FilterChips label="Release format" options={['All releases', 'Album', 'Single', 'EP']} value={kind} onChange={setKind} />
      <CatalogSearch value={query} onChange={setQuery} placeholder="Find a release" /></div>
    <div className="section-title"><h2>Discography</h2><span>{visible.length} {visible.length === 1 ? 'release' : 'releases'}</span></div>
    {visible.length ? <div className="release-grid">{visible.map(release => <ReleaseCard key={release.id} release={release} />)}</div> :
      <EmptyState title="Nothing in this rotation yet." text="Try another format, artist, or release name." />}
    <div className="discovery-note"><Headphones /><p>Sample audio is “SoundHelix Song 1” by T. Schürger, via <a href="https://www.soundhelix.com/audio-examples" target="_blank" rel="noreferrer">SoundHelix</a>. Platform buttons search for the release; verified links and stream totals will come from connected artist accounts.</p></div>
    <CrossLinks current="music" artist={selected} />
  </PageShell>;
}

function ArrowUpRight() { return <ArrowOutward fontSize="small" />; }

function CrossLinks({ current, artist }) {
  const links = [
    { key: 'music', title: 'Keep listening', subtitle: 'Explore the discography', path: '/music', icon: <MusicNote /> },
    { key: 'shop', title: 'Wear the connection', subtitle: 'Explore artist merchandise', path: '/shop', icon: <ShoppingBag /> },
    { key: 'feed', title: 'Come hang with us', subtitle: 'Join the community conversation', path: '/feed', icon: <ChatBubbleOutline /> },
  ];
  return <div className="cross-links">{links.filter(item => item.key !== current).map(item =>
    <Link key={item.key} to={item.path + '?artist=' + artist}><span className="cross-icon">{item.icon}</span>
      <div><strong>{item.title}</strong><span>{item.subtitle}</span></div><ArrowForward /></Link>)}</div>;
}

export function ShopPage() {
  const [params] = useSearchParams();
  const selected = selectedArtist(params);
  const [category, setCategory] = useState('All merch');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('Featured');
  const [detail, setDetail] = useState(null);
  const [size, setSize] = useState('');
  const [bagOpen, setBagOpen] = useState(false);
  const { bag, setBag, addToBag } = useDiscover();
  let visible = merchandise.filter(item => (selected === 'all' || item.artist === selected) &&
    (category === 'All merch' || item.category === category) &&
    (item.name + ' ' + item.category + ' ' + artistFor(item.artist).name).toLowerCase().includes(query.toLowerCase().trim()));
  if (sort === 'Price low to high') visible = [...visible].sort((a, b) => a.price - b.price);
  if (sort === 'Price high to low') visible = [...visible].sort((a, b) => b.price - a.price);
  const heroProduct = selected === 'nova_rhythm' || selected === 'all'
    ? merchandise[1] : merchandise.find(item => item.artist === selected) || merchandise[1];
  const heroArtist = artistFor(selected === 'all' ? heroProduct.artist : selected);
  const total = bag.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = bag.reduce((sum, item) => sum + item.quantity, 0);
  return <PageShell section="Shop" title="More than a listener." description="A piece of the artist. Something you can make your own."
    tools={<button className="secondary-action" onClick={() => setBagOpen(true)}><ShoppingBag />Preview bag <span className="bag-count">{count}</span></button>}>
    <section className="shop-banner"><div><span className="eyebrow">THE STUDIO COLLECTION</span><h2>Made for your<br />everyday rotation.</h2>
      <p>Off-duty essentials. Independent spirit.</p><button className="text-action" onClick={() => document.getElementById('merch-catalog').scrollIntoView({ behavior: 'smooth' })}>Explore the collection <ArrowForward /></button></div>
      <div className="shop-banner-photo"><img src={heroProduct.image} alt={heroProduct.name + " from the sample merchandise collection"} /><span>{heroArtist.name.split(" ")[0]}<br />{heroArtist.name.split(" ").slice(1).join(" ")}</span></div></section>
    <div id="merch-catalog" className="section-toolbar"><FilterChips label="Merchandise category" options={['All merch', 'T-shirts', 'Hoodies', 'Hats', 'Vinyl', 'Accessories']} value={category} onChange={setCategory} />
      <label className="sort-select"><span className="sr-only">Sort merchandise</span><select value={sort} onChange={e => setSort(e.target.value)}>
        <option>Featured</option><option>Price low to high</option><option>Price high to low</option></select></label></div>
    <div className="section-toolbar"><div className="section-title"><h2>The collection</h2><span>{visible.length} {visible.length === 1 ? 'piece' : 'pieces'}</span></div>
      <CatalogSearch value={query} onChange={setQuery} placeholder="Find your next favorite" /></div>
    {visible.length ? <div className="merch-grid">{visible.map(product => <article className="merch-card" key={product.id}>
      <button className="merch-image" onClick={() => { setDetail(product); setSize(product.sizes[0]); }} aria-label={'View ' + product.name}>
        <img loading="lazy" src={product.image} alt={product.name + ' — sample product photography'} /><span className="quick-add"><Add />Choose options</span></button>
      <div className="card-meta"><span>{artistFor(product.artist).name}</span><span>{product.category}</span></div>
      <div className="merch-title"><h3>{product.name}</h3><strong>{money(product.price)}</strong></div><p className="muted">{product.color}</p>
    </article>)}</div> : <EmptyState title="No pieces found." text="Try another category or artist." />}
    <div className="discovery-note"><ShoppingBag /><p>This is a sample collection and preview bag. Product options and totals are interactive; live inventory, payments, and checkout will be connected separately.</p></div>
    <CrossLinks current="shop" artist={selected} />
    <Dialog open={!!detail} onClose={() => setDetail(null)} maxWidth="md" fullWidth PaperProps={{ className: 'discover-dialog' }}>
      {detail && <DialogContent><IconButton className="dialog-close" aria-label="Close product" onClick={() => setDetail(null)}><Close /></IconButton>
        <div className="product-detail"><img src={detail.image} alt={detail.name} /><div><span className="eyebrow">{artistFor(detail.artist).name}</span>
          <h2>{detail.name}</h2><p className="detail-price">{money(detail.price)}</p><p className="muted">{detail.color} · Sample collection</p>
          <label className="size-label" htmlFor="merch-size">Select size or edition</label><select id="merch-size" className="detail-size" value={size} onChange={e => setSize(e.target.value)}>{detail.sizes.map(option => <option key={option}>{option}</option>)}</select>
          <button className="primary-action full" onClick={() => { addToBag(detail, size); setDetail(null); setBagOpen(true); }}><Add />Add to preview bag</button>
          <p className="small-note">Sample product. Adding it to the bag places no order.</p></div></div>
      </DialogContent>}
    </Dialog>
    <Drawer anchor="right" open={bagOpen} onClose={() => setBagOpen(false)} PaperProps={{ className: 'preview-bag discover' }}>
      <div className="bag-heading"><h2>Your preview bag <span>({count})</span></h2><IconButton aria-label="Close bag" onClick={() => setBagOpen(false)}><Close /></IconButton></div>
      {bag.length ? <>{bag.map(item => <div className="bag-line" key={item.key}><img src={item.image} alt="" />
        <div><strong>{item.name}</strong><p>{item.size} · {money(item.price)}</p><div className="quantity-controls">
          <button aria-label={'Remove one ' + item.name} onClick={() => setBag(current => current.map(line => line.key === item.key ? { ...line, quantity: line.quantity - 1 } : line).filter(line => line.quantity > 0))}><Remove fontSize="small" /></button>
          <span>{item.quantity}</span><button aria-label={'Add one ' + item.name} onClick={() => addToBag(item, item.size)}><Add fontSize="small" /></button></div></div>
        <button className="icon-action" aria-label={'Remove ' + item.name + ' from bag'} onClick={() => setBag(current => current.filter(line => line.key !== item.key))}><Close fontSize="small" /></button>
      </div>)}<div className="bag-total"><span>Subtotal</span><strong>{money(total)}</strong></div><p className="small-note">Preview only. Payments, shipping, and checkout are not connected.</p></> :
        <EmptyState title="Room for something good." text="Explore the collection and choose a piece." />}
      <button className="secondary-action full" onClick={() => setBagOpen(false)}>Keep exploring <ArrowForward /></button>
    </Drawer>
  </PageShell>;
}

export function CommunityPost({ post }) {
  const { setPosts } = useDiscover();
  const [liked, setLiked] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [comment, setComment] = useState('');
  const artist = artistFor(post.artist);
  function addComment(event) {
    event.preventDefault();
    if (!comment.trim()) return;
    setPosts(current => current.map(item => item.id === post.id ? { ...item, comments: [...item.comments, { author: 'You', text: comment.trim() }] } : item));
    setComment('');
  }
  return <article className="community-post" id={post.id}><header><div className="artist-avatar" style={{ '--artist-color': post.role === 'Artist' ? artist.color : '#b3b4c7' }}>{post.author.split(' ').map(part => part[0]).slice(0, 2).join('')}</div>
    <div><strong>{post.author} {post.role === 'Artist' && <CheckCircle className="verified-icon" />}</strong><span>{post.role} · {post.time}</span></div><span className="post-topic">{post.topic}</span></header>
    <p className="post-copy">{post.content}</p>{post.image && <img className="post-photo" src={post.image} alt="Behind the scenes in a recording studio" loading="lazy" />}
    <footer><button className={liked ? 'liked' : ''} aria-pressed={liked} onClick={() => setLiked(!liked)}>{liked ? <Favorite /> : <FavoriteBorder />}{post.likes + (liked ? 1 : 0)}</button>
      <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><ChatBubbleOutline />{post.comments.length} comments</button>
      <button className="share-post" onClick={async () => {
        try { await navigator.clipboard.writeText(window.location.origin + '/feed?artist=' + post.artist); toast.success('Community link copied'); }
        catch { toast.error('Copy the page address to share this community.'); }
      }}><Share />Share</button></footer>
    {expanded && <div className="post-comments">{post.comments.map((item, index) => <div className="comment" key={index}><strong>{item.author}</strong><p>{item.text}</p></div>)}
      <form onSubmit={addComment} className="comment-form"><label className="sr-only" htmlFor={'comment-' + post.id}>Join the conversation</label>
        <input id={'comment-' + post.id} value={comment} onChange={e => setComment(e.target.value)} placeholder="Add to the conversation…" maxLength={1000} />
        <button aria-label="Post comment" disabled={!comment.trim()}><Send fontSize="small" /></button></form></div>}
  </article>;
}

export function CommunityPage() {
  const [params] = useSearchParams();
  const selected = selectedArtist(params);
  const { posts, setPosts } = useDiscover();
  const [topic, setTopic] = useState('All conversations');
  const [draft, setDraft] = useState('');
  const visible = posts.filter(post => (selected === 'all' || post.artist === selected) && (topic === 'All conversations' || post.topic === topic));
  function publish(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    setPosts(current => [{ id: 'local-' + Date.now(), artist: selected === 'all' ? 'nova_rhythm' : selected, author: 'You', role: 'Fan', time: 'Just now',
      topic: 'Fan moments', content: draft.trim(), likes: 0, comments: [] }, ...current]);
    setDraft(''); setTopic('All conversations'); toast.success('Added to the preview conversation');
  }
  return <PageShell section="Social Feed" title="The music brings us here." description="The conversations make it feel like home.">
    <div className="community-layout"><div className="community-main">
      <section className="community-welcome"><span className="eyebrow">THE INNER CIRCLE</span><h2>More than a comment section.</h2>
        <p>Studio stories, first listens, and the people who get it.</p></section>
      <form className="community-composer" onSubmit={publish}><div className="composer-top"><div className="artist-avatar fan-avatar">Y</div>
        <label className="sr-only" htmlFor="community-draft">Share with the community</label><textarea id="community-draft" value={draft} onChange={e => setDraft(e.target.value)} maxLength={2000} placeholder="What’s been in your rotation?" rows={2} /></div>
        <div className="composer-bottom"><span>Public community · preview interactions</span><button className="primary-action" disabled={!draft.trim()}><Send fontSize="small" />Post</button></div></form>
      <FilterChips label="Conversation topic" options={['All conversations', 'Studio notes', 'The listening room', 'Fan moments']} value={topic} onChange={setTopic} />
      {visible.length ? visible.map(post => <CommunityPost post={post} key={post.id} />) : <EmptyState title="Start the conversation." text="Share a thought with this artist’s community." />}
      <p className="small-note">Sample community. Posts, likes, and comments in this preview stay in this session.</p>
    </div><aside className="community-sidebar">
      <section className="sidebar-panel"><span className="eyebrow">ON REPEAT</span><Artwork release={releases.find(item => selected === 'all' || item.artist === selected) || releases[0]} />
        <h3>A new world to get lost in.</h3><p>Spend a little time with the latest release.</p><Link to={'/music?artist=' + selected}>Explore the music <ArrowForward /></Link></section>
      <section className="sidebar-panel community-values"><h3>A good place to be.</h3><p><Check />Respect the people behind the music.</p><p><Check />Share something worth discovering.</p><p><Check />Keep the conversation open to everyone.</p></section>
      <Link className="sidebar-shop" to={'/shop?artist=' + selected}><ShoppingBag /><span>Rep your artist<br /><strong>Shop the collection</strong></span><ArrowOutward /></Link>
    </aside></div>
  </PageShell>;
}

export function MiniPlayer() {
  const { track, playing, progress, duration, play, seek } = useDiscover();
  if (!track) return null;
  return <div className="mini-player discover" aria-label="Demo audio player"><div className="mini-track"><Artwork release={track} small /><div><strong>{track.title}</strong><span>Demo audio · T. Schürger / SoundHelix</span></div></div>
    <div className="mini-controls"><button className="player-toggle" aria-label={playing ? 'Pause demo audio' : 'Resume demo audio'} onClick={() => play(track)}>{playing ? <Pause /> : <PlayArrow />}</button>
      <span>{time(progress)}</span><input aria-label="Seek audio preview" type="range" min="0" max={duration || 1} step="1" value={Math.min(progress, duration || 1)} onChange={event => seek(Number(event.target.value))} /><span>{time(duration || 0)}</span></div>
    <span className="mini-caption"><GraphicEq />Demo preview</span></div>;
}

function EmptyState({ title, text }) {
  return <div className="discover-empty"><Search /><h3>{title}</h3><p>{text}</p></div>;
}

const groups = [{ key: 'artists', label: 'Artists' }, { key: 'music', label: 'Music' }, { key: 'products', label: 'Merch & products' }, { key: 'posts', label: 'Community' }];

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [input, setInput] = useState(q);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All results');
  const [retry, setRetry] = useState(0);
  const [detail, setDetail] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { setInput(q); }, [q]);
  useEffect(() => {
    const controller = new AbortController();
    setResults(null); setError('');
    if (!q.trim()) { setLoading(false); return () => controller.abort(); }
    setLoading(true);
    api.get('/search', { params: { q }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setResults(response.data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'We couldn’t reach search. Please try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [q, retry]);
  const count = results ? groups.reduce((sum, group) => sum + (results[group.key]?.length || 0), 0) : 0;
  return <div className="discover search-page"><div className="discover-breadcrumb"><Link to="/">Artist Hub</Link><span>/</span>Search</div>
    <h1>Find your next connection.</h1><p className="search-intro">Artists, releases, merch, and conversations from the Artist Hub catalog.</p>
    <form className="global-search-form" onSubmit={event => { event.preventDefault(); setParams(input.trim() ? { q: input.trim() } : {}); }}>
      <Search /><label className="sr-only" htmlFor="global-query">Search Artist Hub</label><input id="global-query" autoFocus value={input} maxLength={100} onChange={e => setInput(e.target.value)} placeholder="Search artists, music, or merch…" type="search" /><button className="primary-action">Search <ArrowForward /></button></form>
    <FilterChips label="Search result type" options={['All results', ...groups.map(group => group.label)]} value={filter} onChange={setFilter} />
    {loading && <div role="status" className="search-loading">Searching Artist Hub…<div /><div /><div /></div>}
    {error && <div role="alert" className="search-error"><h3>Search couldn’t load.</h3><p>{error}</p><button className="secondary-action" onClick={() => setRetry(retry + 1)}>Try again</button></div>}
    {!loading && !error && !q.trim() && <EmptyState title="Who are you listening to?" text="Search for an artist, release, product, or topic to get started." />}
    {!loading && !error && results && <><p className="search-count" role="status">{count} {count === 1 ? 'result' : 'results'} for “{q}”</p>
      {!count && <EmptyState title="No matches yet." text="Try a shorter name or another spelling. Search checks the saved MongoDB catalog." />}
      {groups.filter(group => filter === 'All results' || filter === group.label).map(group => <section key={group.key} className="search-group">
        {!!results[group.key]?.length && <><div className="section-title"><h2>{group.label}</h2><span>{results[group.key].length}</span></div><div className="search-results-grid">
          {results[group.key].map(item => <button className="search-result" key={item._id} onClick={() => item.publicPath ? navigate(item.publicPath) : setDetail({ ...item, group: group.key })}>
            <div className="result-art">{item.profileImage || item.images?.[0]?.url ? <img alt="" src={item.profileImage || item.images[0].url} /> : group.key === 'artists' ? <Headphones /> : group.key === 'posts' ? <ChatBubbleOutline /> : <MusicNote />}</div>
            <div><strong>{item.artistProfile?.stageName || item.username || item.name || item.title || 'Community post'}</strong><span>{item.artist?.username || item.artistProfile?.genre?.join(' · ') || item.platform || item.category || 'Artist'}</span>
              <p>{(item.description || item.bio || item.content || '').slice(0, 120)}</p></div><ArrowOutward /></button>)}</div></>}
      </section>)}
      {!!count && filter !== 'All results' && !results[groups.find(group => group.label === filter)?.key]?.length && <EmptyState title="No matches in this category." text="Choose another category or change your search." />}
    </>}
    <Dialog open={!!detail} onClose={() => setDetail(null)} maxWidth="sm" fullWidth PaperProps={{ className: 'discover-dialog' }}><DialogContent>
      {detail && <div className="search-detail"><IconButton className="dialog-close" aria-label="Close result" onClick={() => setDetail(null)}><Close /></IconButton>
        <span className="eyebrow">FROM THE ARTIST HUB CATALOG</span><h2>{detail.artistProfile?.stageName || detail.username || detail.name || detail.title || 'Community post'}</h2>
        <p className="muted">{detail.artist?.username || detail.platform || detail.artistProfile?.genre?.join(' · ')}</p>
        {detail.images?.[0]?.url && <img className="result-detail-photo" src={detail.images[0].url} alt={detail.name} />}
        <p>{detail.description || detail.bio || detail.content || 'Discover this artist and their work on Artist Hub.'}</p>
        {detail.price != null && <strong className="detail-price">{money(detail.price)}</strong>}
        {detail.group === 'artists' && <button className="primary-action" onClick={() => { setDetail(null); navigate('/artists?search=' + encodeURIComponent(detail.username)); }}>Explore artists <ArrowForward /></button>}
        {detail.platformUrl && /^https?:\/\//i.test(detail.platformUrl) && <a className="secondary-action" target="_blank" rel="noreferrer" href={detail.platformUrl}>View original post <ArrowOutward /></a>}
        {['music', 'products'].includes(detail.group) && <button className="primary-action" onClick={() => navigate('/login', { state: { from: location } })}>Sign in to shop <ArrowForward /></button>}
      </div>}
    </DialogContent></Dialog>
  </div>;
}
