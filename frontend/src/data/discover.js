export const artists = [
  { id: 'nova_rhythm', name: 'Nova Rhythm', initials: 'NR', genre: 'Hip-hop · Electronic', color: '#a484ff', bio: 'Late nights. Heavy drums. A world built around the music.' },
  { id: 'luna_waves', name: 'Luna Waves', initials: 'LW', genre: 'R&B · Alternative', color: '#70c9ef', bio: 'Soft edges, deep grooves, and stories after dark.' },
  { id: 'echo_theory', name: 'Echo Theory', initials: 'ET', genre: 'Alternative · Soul', color: '#f4ac80', bio: 'Independent sounds for people who listen a little closer.' },
  { id: 'midnight_syntax', name: 'Midnight Syntax', initials: 'MS', genre: 'Electronic · Hip-hop', color: '#b7d78a', bio: 'Finding the frequency between the city and the studio.' },
];

export const releases = [
  { id: 'neon-dreams', title: 'Neon Dreams', artist: 'nova_rhythm', kind: 'Album', year: '2026', tracks: 12, palette: 'violet', tag: 'Latest release' },
  { id: 'after-hours', title: 'After Hours', artist: 'nova_rhythm', kind: 'Single', year: '2026', tracks: 1, palette: 'blue' },
  { id: 'southside', title: 'Southside Stories', artist: 'nova_rhythm', kind: 'Album', year: '2025', tracks: 9, palette: 'orange' },
  { id: 'frequency', title: 'Frequency', artist: 'nova_rhythm', kind: 'Single', year: '2025', tracks: 1, palette: 'green' },
  { id: 'blue-hour', title: 'Blue Hour', artist: 'luna_waves', kind: 'EP', year: '2026', tracks: 5, palette: 'blue' },
  { id: 'moonlight', title: 'Moonlight Sessions', artist: 'echo_theory', kind: 'EP', year: '2026', tracks: 6, palette: 'orange' },
  { id: 'midnight-drive', title: 'Midnight Drive', artist: 'midnight_syntax', kind: 'Single', year: '2026', tracks: 1, palette: 'green' },
];

const photo = (id) => 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=800&q=85';
export const merchandise = [
  { id: 'studio-tee', name: 'Studio essentials tee', artist: 'nova_rhythm', category: 'T-shirts', price: 32, color: 'Off white', sizes: ['S', 'M', 'L', 'XL'], image: photo('photo-1521572163474-6864f9cf17ab') },
  { id: 'after-hours-hoodie', name: 'After Hours hoodie', artist: 'nova_rhythm', category: 'Hoodies', price: 68, color: 'Heather gray', sizes: ['S', 'M', 'L', 'XL', '2XL'], image: photo('photo-1556821840-3a63f95609a7') },
  { id: 'rhythm-cap', name: 'Rhythm club cap', artist: 'nova_rhythm', category: 'Hats', price: 28, color: 'Black', sizes: ['One size'], image: photo('photo-1588850561407-ed78c282e89b') },
  { id: 'vinyl', name: 'Neon Dreams vinyl', artist: 'nova_rhythm', category: 'Vinyl', price: 38, color: '12-inch record', sizes: ['Standard'], image: photo('photo-1539375665275-f9de415ef9ac') },
  { id: 'luna-tee', name: 'Blue Hour tee', artist: 'luna_waves', category: 'T-shirts', price: 34, color: 'Black', sizes: ['S', 'M', 'L', 'XL'], image: photo('photo-1503341504253-dff4815485f1') },
  { id: 'echo-tote', name: 'Everyday record tote', artist: 'echo_theory', category: 'Accessories', price: 24, color: 'Natural canvas', sizes: ['One size'], image: photo('photo-1544816155-12df9643f363') },
];

export const initialPosts = [
  { id: 'studio-note', artist: 'nova_rhythm', author: 'Nova Rhythm', role: 'Artist', time: '2 hours ago', topic: 'Studio notes', content: 'The best part of making this record? The little moments between takes. Here’s where Neon Dreams came together. What track have you had on repeat?', image: '/artist-hub-studio.jpg', likes: 128, comments: [{ author: 'Jules', text: 'After Hours on the late-night drive. Every time.' }, { author: 'Nova Rhythm', text: 'Exactly the feeling I wanted that one to have.' }] },
  { id: 'question', artist: 'nova_rhythm', author: 'Nova Rhythm', role: 'Artist', time: 'Yesterday', topic: 'The listening room', content: 'Working on the next beat pack. Dusty samples or clean synths? Tell me what you want to hear next.', likes: 86, comments: [{ author: 'Maya', text: 'Dusty samples with those big drums, please.' }] },
  { id: 'fan-note', artist: 'nova_rhythm', author: 'Alex Rivera', role: 'Fan', time: 'Yesterday', topic: 'Fan moments', content: 'Finally got the vinyl setup going. There’s something about hearing a whole album from start to finish. Who else is collecting records?', likes: 42, comments: [] },
  { id: 'luna-note', artist: 'luna_waves', author: 'Luna Waves', role: 'Artist', time: '3 hours ago', topic: 'Studio notes', content: 'Blue Hour started as a voice memo. Five songs later, it feels like a little world of its own. Glad you’re here for it.', likes: 67, comments: [] },
];
