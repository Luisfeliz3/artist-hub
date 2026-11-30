import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tab, Tabs } from '@mui/material';
import { ArrowForward, ArrowOutward, ChatBubbleOutline, Headphones, MusicNote, Search, ShoppingBag, YouTube } from '@mui/icons-material';
import { useArtist } from '../components/discover/ArtistProvider';
import MusicIntegrations from '../components/discover/MusicIntegrations';
import { ArtistAvatar, ArtistEmpty, ArtistStatus, PublicVideos } from './ArtistPages';
import './home.css';

export default function HomePage() {
  const { artist } = useArtist();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('featured');
  const navigate = useNavigate();
  return <main className="discover home-page mella-home" style={{ '--home-studio-image': 'url("/artist-hub-studio.jpg")' }}>
    <section className="home-hero"><div className="home-hero-copy"><span className="eyebrow"><span className="live-dot" /> THE SOUND. THE CULTURE. THE COMMUNITY.</span><h1>{artist.name}<br /><em>starts here.</em></h1><p>{artist.bio || 'Music, videos, and the next chapter. Welcome to ' + artist.name + ' on Artist Hub.'}</p>
      <form className="home-search" onSubmit={event => { event.preventDefault(); if (query.trim()) navigate('/search?q=' + encodeURIComponent(query.trim())); }}><Search /><label className="sr-only" htmlFor="home-query">Search Artist Hub</label><input id="home-query" value={query} onChange={event => setQuery(event.target.value)} maxLength={100} placeholder="Search artists, music, or merch…" type="search" /><button aria-label="Search Artist Hub" disabled={!query.trim()}><ArrowForward /></button></form>
      <div className="home-hero-actions"><Link className="primary-action" to="/artist/mellavoss"><Headphones />Meet {artist.name}</Link><a className="text-action" href={artist.youtubeUrl} target="_blank" rel="noreferrer">YouTube <ArrowOutward /></a></div></div>
      <Link to="/artist/mellavoss" className="mella-home-spotlight"><ArtistAvatar large /><span className="eyebrow">ARTIST SPOTLIGHT</span><h2>{artist.name}</h2><p>{artist.genre || 'The artist. The music. The community.'}</p><span className="text-action">Step into the artist’s world <ArrowForward /></span></Link></section>
    <ArtistStatus />
    <nav className="home-paths" aria-label="Explore MellaVoss"><Link to="/music?artist=mellavoss"><span className="home-path-icon"><MusicNote /></span><div><strong>Find your sound</strong><span>{artist.name} · releases & videos</span></div><ArrowOutward /></Link><Link to="/shop?artist=mellavoss"><span className="home-path-icon"><ShoppingBag /></span><div><strong>Wear your support</strong><span>The artist’s collection</span></div><ArrowOutward /></Link><Link to="/feed?artist=mellavoss"><span className="home-path-icon"><ChatBubbleOutline /></span><div><strong>Get a little closer</strong><span>The {artist.name} community</span></div><ArrowOutward /></Link></nav>
    <section className="home-artists-section"><div className="home-section-heading"><div><h2>Meet {artist.name}</h2><p>A real artist profile, connected to YouTube.</p></div><Link className="text-action" to="/artist/mellavoss">View profile <ArrowForward /></Link></div><Link className="mella-featured-artist" to="/artist/mellavoss"><ArtistAvatar /><div><strong>{artist.name}</strong><p>{artist.genre || 'Artist on Artist Hub'}</p></div><ArrowOutward /></Link></section>
    <section className="home-editorial-section"><Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Homepage content" className="home-content-tabs">{[['featured','Featured Content'],['latest','Latest Posts'],['platforms','Spotify & iTunes']].map(([value,label]) => <Tab key={value} value={value} label={label} id={'home-tab-' + value} aria-controls={'home-panel-' + value} />)}</Tabs><div role="tabpanel" id={'home-panel-' + activeTab} aria-labelledby={'home-tab-' + activeTab}>
      {activeTab === 'featured' && <><Link className="mella-feature-story" to="/artist/mellavoss"><img src="/artist-hub-studio.jpg" alt="A music studio" /><div><span className="eyebrow">MEET THE ARTIST</span><h2>One artist.<br />A world of possibilities.</h2><p>Get to know {artist.name} and follow what comes next.</p><span className="text-action">Explore the profile <ArrowOutward /></span></div></Link><section className="mella-section"><h2>From the YouTube channel</h2><PublicVideos /></section></>}
      {activeTab === 'latest' && <ArtistEmpty title="The first update is still ahead." text={'Published posts from ' + artist.name + ' will appear here once community posting is connected.'} />}
      {activeTab === 'platforms' && <MusicIntegrations />}
    </div></section>
    <section className="home-trending-section"><div className="home-section-heading"><div><h2>Trending Now</h2><p>Highlights will come from published music, videos, and merchandise.</p></div></div><ArtistEmpty title="Something to look forward to." text="There’s no published catalog activity to rank yet. Check back as MellaVoss adds music and merchandise." /></section>
    <section className="home-community-callout"><div><span className="eyebrow">MAKE YOURSELF AT HOME</span><h2>The music brings us here.<br />The community keeps us close.</h2><p>Follow the next chapter of {artist.name}.</p><Link className="primary-action" to="/feed?artist=mellavoss">Explore the community <ArrowForward /></Link></div><div className="mella-community-links"><ArtistAvatar large /><h3>{artist.name}</h3><a className="text-action" href={artist.youtubeUrl} target="_blank" rel="noreferrer"><YouTube />Visit the YouTube channel <ArrowOutward /></a></div></section>
  </main>;
}
