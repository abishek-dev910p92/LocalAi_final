import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { clearAuthStorage } from '../utils/authStorage';

afterEach(() => {
  vi.restoreAllMocks();
  clearAuthStorage();
  localStorage.clear();
  sessionStorage.clear();
});

function Consumer({ onReady }) {
  const auth = useAuth();

  React.useEffect(() => {
    onReady(auth);
  }, [auth, onReady]);

  return null;
}

describe('AuthContext', () => {
  it('exposes loginWithOtp that can be called without TypeError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        const href = String(url);

        if (href.endsWith('/api/auth/login-otp')) {
          return new Response(
            JSON.stringify({
              token: 'jwt-token',
              user: { id: '1', email: 'user@phone.local', name: 'User', role: 'user' }
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' }
            }
          );
        }

        if (href.endsWith('/api/auth/me')) {
          return new Response(
            JSON.stringify({
              user: null
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' }
            }
          );
        }

        return new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      })
    );

    const onReady = vi.fn();

    render(
      <AuthProvider>
        <Consumer onReady={onReady} />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(onReady).toHaveBeenCalled();
    });

    const auth = onReady.mock.calls[0][0];

    expect(typeof auth.loginWithOtp).toBe('function');

    await expect(
      auth.loginWithOtp({
        name: 'Test User',
        phone: '9876543210',
        location: 'Test City',
        rememberMe: false
      })
    ).resolves.toBeDefined();
  });
});
