import { createContext, useContext, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { initialPosts } from '../../data/discover';

const DiscoverContext = createContext(null);
const demoAudio = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

export function DiscoverProvider({ children }) {
  const audio = useRef(null);
  const [track, setTrack] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bag, setBag] = useState([]);
  const [posts, setPosts] = useState(initialPosts);

  async function play(release) {
    const element = audio.current;
    if (track?.id === release.id) {
      if (element.paused) {
        try { await element.play(); } catch { toast.error('Audio could not play. Please try again.'); }
      } else element.pause();
      return;
    }
    setTrack(release);
    setProgress(0);
    element.src = demoAudio;
    try { await element.play(); } catch { toast.error('Demo audio could not load. Try a platform link.'); }
  }

  function addToBag(product, size) {
    setBag(current => {
      const key = product.id + size;
      const found = current.find(item => item.key === key);
      if (found) return current.map(item => item.key === key ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { ...product, size, key, quantity: 1 }];
    });
    toast.success('Added to your preview bag');
  }

  return (
    <DiscoverContext.Provider value={{ track, playing, progress, duration, play, bag, setBag, addToBag, posts, setPosts,
      pause: () => audio.current.pause(),
      seek: value => { audio.current.currentTime = value; setProgress(value); } }}>
      {children}
      <audio ref={audio} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)} onTimeUpdate={() => setProgress(audio.current.currentTime)}
        onLoadedMetadata={() => setDuration(audio.current.duration)}
        onError={() => { setPlaying(false); toast.error('Preview audio is unavailable.'); }} />
    </DiscoverContext.Provider>
  );
}

export const useDiscover = () => useContext(DiscoverContext);
