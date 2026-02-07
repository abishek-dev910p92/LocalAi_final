import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CNNNewsCard from '../components/CNNNewsCard';
import PostDetail from './PostDetail';
import { AuthContext } from '../auth/AuthContext';

describe('Post routing and detail rendering', () => {
  it('links incident cards to /incidents/:id', () => {
    render(
      <MemoryRouter>
        <CNNNewsCard
          article={{
            id: 'incident-123',
            incidentId: 'incident-123',
            postType: 'incident',
            title: 'Road closure reported',
            category: 'Local',
            description: 'Details',
            time: 'now',
            source: 'LocalAI'
          }}
        />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: /open post/i });
    expect(link).toHaveAttribute('href', '/incidents/incident-123');
  });

  it('fetches and displays incident content by ID', async () => {
    const fetchMock = vi.fn(async (url) => {
      const u = String(url);
      if (u.includes('/api/incidents/incident-1/media')) {
        return new Response(JSON.stringify({ items: [{ id: 'm1', type: 'image', path: 'uploads/test.png' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (u.includes('/api/incidents/incident-1/comments')) {
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (u.includes('/api/incidents/incident-1/reactions')) {
        return new Response(JSON.stringify({ type: 'like', count: 3, userHasReacted: false }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (u.includes('/api/incidents/incident-1')) {
        return new Response(
          JSON.stringify({
            id: 'incident-1',
            title: 'Incident Title',
            description: 'Incident Description',
            created_at: '2026-01-01T12:00:00.000Z',
            location_id: 'loc-1',
            author_name: 'Reporter',
            cover_image_path: 'uploads/cover.png'
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ message: 'Not Found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' }
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/incidents/incident-1']}>
        <Routes>
          <Route path="/incidents/:id" element={<PostDetail />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Incident Title' })).toBeInTheDocument();
    expect(await screen.findByText('Incident Description')).toBeInTheDocument();
    expect(await screen.findByText('Reporter')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('generates correct links for multiple incident cards including the first', () => {
    render(
      <MemoryRouter>
        <>
          {['incident-1', 'incident-2', 'incident-3'].map((incidentId) => (
            <CNNNewsCard
              key={incidentId}
              article={{
                id: incidentId,
                incidentId,
                postType: 'incident',
                title: `Incident ${incidentId}`,
                category: 'Local',
                description: 'Details',
                time: 'now',
                source: 'LocalAI'
              }}
            />
          ))}
        </>
      </MemoryRouter>
    );

    ['incident-1', 'incident-2', 'incident-3'].forEach((incidentId) => {
      const link = screen.getByRole('link', {
        name: `Open post: Incident ${incidentId}`
      });
      expect(link).toHaveAttribute('href', `/incidents/${incidentId}`);
    });
  });

  it('shows comments empty state and like count when authenticated', async () => {
    const fetchMock = vi.fn(async (url) => {
      const u = String(url);
      if (u.includes('/api/incidents/demo-1/media')) {
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (u.includes('/api/incidents/demo-1/comments')) {
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (u.includes('/api/incidents/demo-1/reactions')) {
        return new Response(JSON.stringify({ type: 'like', count: 5, userHasReacted: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (u.includes('/api/incidents/demo-1')) {
        return new Response(
          JSON.stringify({
            id: 'demo-1',
            title: 'Demo Incident',
            description: 'Demo Description',
            created_at: '2026-01-01T12:00:00.000Z',
            location_id: 'loc-1',
            author_name: 'Reporter',
            cover_image_path: 'uploads/cover.png'
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ message: 'Not Found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' }
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    const authValue = {
      status: 'authenticated',
      user: { id: 'user-1', name: 'Test User' },
      isAuthenticated: true
    };

    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={['/incidents/demo-1']}>
          <Routes>
            <Route path="/incidents/:id" element={<PostDetail />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    const toggle = await screen.findByRole('button', { name: /Show comments/i });
    fireEvent.click(toggle);

    expect(await screen.findByText(/No comments yet/i)).toBeInTheDocument();
    expect(await screen.findByText(/5 likes/)).toBeInTheDocument();
  });
});
