import { useEffect, useRef } from 'react';
import { Typography } from '@mui/material';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { setCredentials } from '../redux/slices/authSlice';

export default function GoogleCallbackPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const completion = new URLSearchParams(window.location.hash.slice(1)).get('code');
    const verifier = sessionStorage.getItem('google_verifier');
    sessionStorage.removeItem('google_verifier');
    window.history.replaceState(null, '', window.location.pathname);
    const url = api.getUri({ url: '/auth/google/complete' });
    fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: completion, verifier }),
    })
      .then(response => {
        if (!response.ok) throw new Error('Google sign-in could not be completed');
        return response.json();
      })
      .then(credentials => {
        dispatch(setCredentials(credentials));
        navigate('/', { replace: true });
      })
      .catch(() => navigate('/login?error=auth_failed', { replace: true }));
  }, [dispatch, navigate]);

  return <Typography role="status" sx={{ p: 4 }}>Finishing Google sign-in…</Typography>;
}
