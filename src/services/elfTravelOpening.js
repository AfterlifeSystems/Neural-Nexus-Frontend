/**
 * The Elf travel guessing game: one avatar stands at a different wonder of
 * the world on each day of December and greets each visitor once a day with
 * "Can you guess where in the world I am?".
 *
 * The messaging service decides everything: which avatar plays (the
 * `elf_travel` flag on the avatar record, in the metadata for the owner and
 * lifted to the top level on public listings), and whether this visitor has
 * already been greeted today (POST /avatar/{assistant_id}/elf_travel_opening
 * answers the opening once per visitor per day). The browser asks when the
 * avatar is first selected or a new conversation opens. The answer is the
 * first bubble of a new conversation: the messaging service writes the
 * opening to the next new thread, so the opening survives a reload there.
 *
 * Kept free of `import.meta.env` so the Node test runner can load the module;
 * the network call lives in `avatarService.jsx`.
 */

/**
 * Whether the avatar record says the guessing game is running now.
 *
 * @param {Object|null|undefined} avatar
 * @returns {boolean}
 */
export function avatarPlaysElfTravelGame(avatar) {
  const flag = avatar?.elf_travel ?? avatar?.metadata?.elf_travel;
  return Boolean(flag && typeof flag === 'object' && flag.guessing_game_active === true);
}

/**
 * One claim per avatar per calendar day per page session, so two mounted
 * views and a re-render never ask twice. The messaging service still holds
 * the real once-per-day rule.
 *
 * @param {string} assistantId
 * @param {Date} [now]
 * @returns {string}
 */
export function elfTravelOpeningClaimKey(assistantId, now = new Date()) {
  return `${assistantId}|${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/**
 * Whether the conversation on screen has settled, so the opening can be asked
 * for without the answer being replaced by a history still loading: a new
 * conversation while it is empty, or a stored one once its messages are in.
 *
 * @param {string|null} activeConversation
 * @param {boolean} conversationIsEmpty
 * @param {string} newConversationId The sentinel of an unsent conversation.
 * @returns {boolean}
 */
export function elfTravelOpeningMayBeClaimed(
  activeConversation,
  conversationIsEmpty,
  newConversationId
) {
  if (!activeConversation) return false;
  return (activeConversation === newConversationId) === conversationIsEmpty;
}

/**
 * The opening question as a transcript bubble.
 *
 * @param {string} openingMessage The text the messaging service returned.
 * @param {Date} [now]
 * @returns {Object|null}
 */
export function buildElfTravelOpeningBubble(openingMessage, now = new Date()) {
  const content = String(openingMessage ?? '').trim();
  if (!content) return null;
  return {
    id: `elf-travel-opening-${now.getTime()}`,
    type: 'ai',
    content,
    elfTravelOpening: true,
    timestamp: now.toISOString(),
  };
}
