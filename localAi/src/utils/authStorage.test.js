import { beforeEach, describe, expect, it } from 'vitest';
import { clearAuthStorage, getAuthToken, readAuthFromStorage, writeAuthToStorage } from './authStorage';

describe('authStorage', () => {
  beforeEach(() => {
    clearAuthStorage();
  });

  it('writes to sessionStorage when rememberMe is false', () => {
    writeAuthToStorage({ token: 't1', user: { id: 'u1' }, rememberMe: false });
    expect(sessionStorage.getItem('localai_token')).toBe('t1');
    expect(localStorage.getItem('localai_token')).toBeNull();
  });

  it('writes to localStorage when rememberMe is true', () => {
    writeAuthToStorage({ token: 't2', user: { id: 'u2' }, rememberMe: true });
    expect(localStorage.getItem('localai_token')).toBe('t2');
    expect(sessionStorage.getItem('localai_token')).toBeNull();
  });

  it('reads sessionStorage before localStorage', () => {
    localStorage.setItem('localai_token', 'local');
    sessionStorage.setItem('localai_token', 'session');
    expect(getAuthToken()).toBe('session');
    expect(readAuthFromStorage().token).toBe('session');
  });

  it('clears both storages', () => {
    localStorage.setItem('localai_token', 'local');
    sessionStorage.setItem('localai_token', 'session');
    clearAuthStorage();
    expect(localStorage.getItem('localai_token')).toBeNull();
    expect(sessionStorage.getItem('localai_token')).toBeNull();
  });
});

