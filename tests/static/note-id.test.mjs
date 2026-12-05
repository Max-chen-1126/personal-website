import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteId } from '../../src/utils/note-id.ts';

test('chapter number never reaches the URL', () => {
  assert.equal(noteId('mit-6s191/01-foundations-of-deep-learning.mdx'), 'mit-6s191/foundations-of-deep-learning');
  assert.equal(noteId('mit-6s191/03-cnn/index.mdx'), 'mit-6s191/cnn');
  assert.equal(noteId('standalone/my-post.md'), 'standalone/my-post');
  assert.equal(noteId('mit-6s191/01-x.mdx', 'custom/slug'), 'custom/slug');
});
