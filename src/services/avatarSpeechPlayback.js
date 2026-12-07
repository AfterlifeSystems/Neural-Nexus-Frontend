// src/services/avatarSpeechPlayback.js
//
// Two different questions, kept apart on purpose:
//
//   Speech-to-text (dictation / live listening) — anyone who can send a turn
//   may talk into the microphone. Character avatars such as a public figure
//   still take spoken input.
//
//   Cloned-voice playback (speak aloud / live vocal replies) — narrower.
//   Default: signed-in account on a personal avatar only.
//   Exceptions: avatars created by the administrator (that account may hear
//   them), and a personal avatar published on /share/… (visitors included).
//
// Entering voice mode itself is always allowed. A public listing with
// metadata stripped is not enough on its own inside signed-in /chat — that
// would also unlock admin-shared character avatars for every other account.
//
// Above all of that sits availability: an avatar whose cloned voice ElevenLabs
// has banned has no audio to play for anybody, so it is treated as an avatar
// with no voice audio model rather than as a permission failure.

import { isAdminAccount } from '../config/adminAccount.js';
import { isUnrestrictedSpokenAudioAccount } from '../config/unrestrictedSpokenAudioAccount.js';

const SHARED_AVATAR_ROUTE_PREFIX = '/share';

/**
 * @param {string} [pathname]
 * @returns {boolean}
 */
function isSharedAvatarChatPath(pathname) {
  const path =
    pathname ??
    (typeof window !== 'undefined' ? (window.location?.pathname ?? '') : '');
  return (
    new RegExp(`^${SHARED_AVATAR_ROUTE_PREFIX}/[^/]+/?$`).test(path) ||
    new RegExp(`^${SHARED_AVATAR_ROUTE_PREFIX}/[^/]+/c/[^/]+/?$`).test(path)
  );
}

/**
 * @param {Object|null|undefined} avatar
 * @param {Object|null|undefined} user
 * @returns {boolean}
 */
function isAvatarOwnedByUser(avatar, user) {
  if (!avatar || !user?.id) return false;
  const creatorId = avatar.metadata?.user_id;
  return Boolean(creatorId) && creatorId === user.id;
}

/**
 * Personal flag must be the boolean true (API / backend compare with `is True`).
 *
 * @param {Object|null|undefined} avatar
 * @returns {boolean}
 */
function isPersonalAvatar(avatar) {
  return avatar?.metadata?.is_personal_avatar_of_creator === true;
}

/**
 * Whether ElevenLabs has banned this avatar's cloned voice.
 *
 * The API writes the note onto the avatar the moment it confirms the ban, so
 * every screen holding the avatar knows without asking again.
 *
 * @param {Object|null|undefined} avatar
 * @returns {boolean}
 */
export function hasBlockedVoiceModel(avatar) {
  return avatar?.metadata?.voice_model_blocked === true;
}

/**
 * Whether the owner chose a standard (stock vendor) voice for this avatar.
 *
 * The API mirrors the choice onto the avatar's metadata when the owner makes
 * it. A standard voice stands in for a banned cloned voice, so an avatar with
 * both is still heard.
 *
 * @param {Object|null|undefined} avatar
 * @returns {boolean}
 */
export function hasStandardVoice(avatar) {
  const voiceId = avatar?.metadata?.standard_voice_id;
  return typeof voiceId === 'string' && voiceId.trim().length > 0;
}

/**
 * Decide whether this reader may dictate to the avatar (speech-to-text).
 *
 * Distinct from {@link canUseAvatarSpeechPlayback}. Talking in is allowed
 * whenever a turn can be sent; hearing a cloned voice back is not.
 *
 * @param {Object|null|undefined} avatar The open avatar.
 * @param {Object|null|undefined} user The signed-in user, if any.
 * @param {Object} [options]
 * @param {string} [options.pathname] Path to judge for shared-link access;
 *   defaults to the current location.
 * @returns {boolean}
 */
export function canUseAvatarSpeechInput(avatar, user, { pathname } = {}) {
  if (!avatar) return false;
  if (user?.id) return true;
  return isSharedAvatarChatPath(pathname);
}

/**
 * Decide whether this avatar may play cloned-voice audio for the current
 * reader. Voice mode and dictation may still run when this is false.
 *
 * A voice ElevenLabs has banned answers false for everyone, ahead of the
 * permission question: there is no audio to play, so the avatar is treated
 * exactly as one with no voice audio model — the speak button is not offered
 * and live voice mode replies in text. The ban is explained in one place, the
 * settings Voice panel, rather than reported again on every reply. A standard
 * voice the owner chose lifts that: the avatar speaks with the stock voice.
 *
 * An account listed in VITE_UNRESTRICTED_SPOKEN_AUDIO_ACCOUNT_EMAILS may hear
 * every avatar that still has audio to play.
 *
 * @param {Object|null|undefined} avatar The open avatar.
 * @param {Object|null|undefined} user The signed-in user, if any.
 * @param {Object} [options]
 * @param {string} [options.pathname] Path to judge for shared-link access;
 *   defaults to the current location.
 * @returns {boolean}
 */
export function canUseAvatarSpeechPlayback(avatar, user, { pathname } = {}) {
  if (!avatar) return false;
  if (hasBlockedVoiceModel(avatar) && !hasStandardVoice(avatar)) return false;

  const isPersonal = isPersonalAvatar(avatar);
  const owned = isAvatarOwnedByUser(avatar, user);
  const userIsAdmin = isAdminAccount(user);
  const onSharedLink = isSharedAvatarChatPath(pathname);

  // An account listed for unrestricted spoken audio (the free_key account)
  // may hear every avatar, including another person's public avatar, whose
  // metadata the API strips. The list grants spoken audio only and no
  // administrator privilege.
  if (isUnrestrictedSpokenAudioAccount(user)) return true;

  // Owner may hear any avatar they created (clone or standard voice).
  if (user?.id && owned) return true;

  // Administrator may use spoken audio on any avatar they created.
  if (userIsAdmin && owned) return true;

  // Signed-in reader on a personal avatar (private or their own public copy).
  if (user?.id && isPersonal) return true;

  // Public share link: ordinary creators may publish only a personal avatar.
  // When metadata is still present, require the personal flag so an
  // administrator-shared character does not unlock spoken audio for others.
  if (onSharedLink) {
    if (avatar.metadata) return isPersonal;
    return true;
  }

  return false;
}
