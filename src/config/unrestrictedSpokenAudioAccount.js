// src/config/unrestrictedSpokenAudioAccount.js
//
// Which accounts may hear spoken audio on EVERY avatar those accounts can
// open, including another person's public avatar.
//
// The API strips the metadata from another person's public avatar, so the
// browser cannot tell whether that avatar is a personal avatar, and the
// speak-aloud button is withheld from a signed-in reader. The free_key account
// (free_key@neuralnexus.site) drives the Minecraft companion and demonstrates
// avatars the free_key account did not create, so the free_key account is
// listed here and is offered the speak-aloud button everywhere.
//
// The list grants spoken audio ONLY. A listed account is NOT the
// administrator: `isAdminAccount` does not read this list, so a listed account
// cannot mark an avatar adult-only, cannot share another person's avatar, and
// cannot upload reference media. The API enforces the same split: POST /speak
// accepts a listed account through TIER_EXEMPT_ACCOUNT_IDENTIFIERS, while the
// adult-only switch is refused for every account except ADMIN_USER_ID.

/**
 * Comma-separated email addresses of the accounts that may hear spoken audio
 * on every avatar. Configured through
 * VITE_UNRESTRICTED_SPOKEN_AUDIO_ACCOUNT_EMAILS; must name the same accounts as
 * the API's TIER_EXEMPT_ACCOUNT_IDENTIFIERS.
 */
export const UNRESTRICTED_SPOKEN_AUDIO_ACCOUNT_EMAILS =
  import.meta.env?.VITE_UNRESTRICTED_SPOKEN_AUDIO_ACCOUNT_EMAILS ??
  'free_key@neuralnexus.site';

/**
 * Decide whether the signed-in user may hear spoken audio on every avatar.
 *
 * Fails closed: with no signed-in user, no email address on the signed-in
 * user, or an empty list, nobody is listed.
 *
 * @param {Object} user The signed-in user, as held in AuthContext.
 * @param {string} [configuredEmails] The list to judge against; defaults to
 *   the configured list.
 * @returns {boolean} Whether the signed-in user is a listed account.
 */
export const isUnrestrictedSpokenAudioAccount = (
  user,
  configuredEmails = UNRESTRICTED_SPOKEN_AUDIO_ACCOUNT_EMAILS
) => {
  const signedInEmail = user?.email?.trim().toLowerCase();
  if (!user?.id || !signedInEmail || !configuredEmails) return false;
  return configuredEmails
    .split(',')
    .map((listedEmail) => listedEmail.trim().toLowerCase())
    .filter(Boolean)
    .includes(signedInEmail);
};
