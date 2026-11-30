import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../redux/slices/authSlice';
import api from '../../services/api';
const Context = createContext(null);
const identity = { slug: 'mellavoss', name: 'MellaVoss', bio: '', genre: '', website: '', profileImage: '', youtubeUrl: 'https://www.youtube.com/channel/UCWLSsMmy8cgs_7aId-tm4Kw' };
export function ArtistProvider({ children }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const authenticated = useSelector(selectIsAuthenticated);
  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try { setData((await api.get('/artist-pages/mellavoss', { timeout: 65000 })).data); }
    catch (err) { setError(err.response?.status === 404 ? 'MellaVoss’s artist profile is being set up.' : 'The artist profile could not load. Please retry.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    let active = true;
    setIsOwner(false);
    if (authenticated && data?.artist?.id) api.get('/artist-pages/mellavoss/owner')
      .then(response => { if (active) setIsOwner(response.data.isOwner); }).catch(() => {});
    return () => { active = false; };
  }, [authenticated, data?.artist?.id]);
  return <Context.Provider value={{ artist: data?.artist || identity, youtube: data?.youtube,
    releases: data?.releases || [], merchandise: data?.merchandise || [], posts: data?.posts || [],
    published: Boolean(data), loading, error, isOwner, reload }}>{children}</Context.Provider>;
}
export const useArtist = () => useContext(Context);
