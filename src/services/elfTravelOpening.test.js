import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  avatarPlaysElfTravelGame,
  buildElfTravelOpeningBubble,
  elfTravelOpeningClaimKey,
  elfTravelOpeningMayBeClaimed,
} from './elfTravelOpening.js';

test('avatarPlaysElfTravelGame reads the lifted flag and the metadata flag', () => {
  assert.equal(
    avatarPlaysElfTravelGame({ elf_travel: { guessing_game_active: true } }),
    true
  );
  assert.equal(
    avatarPlaysElfTravelGame({ metadata: { elf_travel: { guessing_game_active: true } } }),
    true
  );
  assert.equal(
    avatarPlaysElfTravelGame({ elf_travel: { guessing_game_active: false } }),
    false
  );
  assert.equal(avatarPlaysElfTravelGame({ assistant_id: 'guide-1' }), false);
  assert.equal(avatarPlaysElfTravelGame(null), false);
});

test('the claim key changes with the avatar and with the day', () => {
  const morning = new Date(2026, 11, 23, 9);
  assert.equal(
    elfTravelOpeningClaimKey('elf', morning),
    elfTravelOpeningClaimKey('elf', new Date(2026, 11, 23, 22))
  );
  assert.notEqual(
    elfTravelOpeningClaimKey('elf', morning),
    elfTravelOpeningClaimKey('elf', new Date(2026, 11, 24, 9))
  );
  assert.notEqual(
    elfTravelOpeningClaimKey('elf', morning),
    elfTravelOpeningClaimKey('other', morning)
  );
});

test('the opening bubble is an avatar message, and empty text gives no bubble', () => {
  const bubble = buildElfTravelOpeningBubble(' Can you guess where in the world I am? ');
  assert.equal(bubble.type, 'ai');
  assert.equal(bubble.content, 'Can you guess where in the world I am?');
  assert.equal(bubble.elfTravelOpening, true);
  assert.equal(buildElfTravelOpeningBubble(''), null);
  assert.equal(buildElfTravelOpeningBubble(null), null);
});

test('the opening is claimed on a new conversation and on a loaded earlier one', () => {
  const mayClaim = (conversation, isEmpty) =>
    elfTravelOpeningMayBeClaimed(conversation, isEmpty, '__new__');
  assert.equal(mayClaim('__new__', true), true);
  assert.equal(mayClaim('thread-1', false), true);
  // History still loading, or a first message already typed.
  assert.equal(mayClaim(null, true), false);
  assert.equal(mayClaim('thread-1', true), false);
  assert.equal(mayClaim('__new__', false), false);
});
