import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { serializeIncident } from './routes.js';

describe('incidents path serialization', () => {
  it('keeps existing fields and normalizes path-like properties to strings', () => {
    const input = {
      id: 'inc-1',
      title: 'Test',
      audio_path: 'uploads/audio.mp3',
      cover_image_path: null,
      video_path: 123,
      incedent_file: undefined
    };
    const out = serializeIncident(input);
    assert.equal(out.id, 'inc-1');
    assert.equal(out.title, 'Test');
    assert.equal(out.audio_path, 'uploads/audio.mp3');
    assert.equal(out.cover_image_path, null);
    assert.equal(out.video_path, '123');
    assert.equal(out.incedent_file, undefined);
  });
});
