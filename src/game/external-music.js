export const SPOTIFY_CHOICE_MAX_LENGTH = 300

const spotifyId = '[A-Za-z0-9]{22}'
const spotifyPath = new RegExp(`^/(?:intl-[a-z]{2}/|embed/)?(track|album|playlist)/(${spotifyId})/?$`, 'i')
const spotifyUri = new RegExp(`^spotify:(track|album|playlist):(${spotifyId})$`, 'i')
const unsafeCharacters = /[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u

function spotifyResource(kind, id, input) {
  const normalizedKind = kind.toLowerCase()
  return {
    kind: normalizedKind,
    href: `https://open.spotify.com/${normalizedKind}/${id}`,
    label: `Spotify ${normalizedKind}`,
    input,
  }
}

/**
 * Canonicalize a supported Spotify resource or build a Spotify search link.
 * Always reparse a saved `input` with this function; saved hrefs and labels
 * are untrusted. This does not connect a Spotify account or fetch audio.
 */
export function parseSpotifyChoice(value) {
  if (typeof value !== 'string' || value.length > SPOTIFY_CHOICE_MAX_LENGTH || unsafeCharacters.test(value)) return null

  const input = value.normalize('NFC').trim()
  if (!input || input.length > SPOTIFY_CHOICE_MAX_LENGTH) return null

  if (/^spotify:/i.test(input)) {
    const match = spotifyUri.exec(input)
    return match ? spotifyResource(match[1], match[2], input) : null
  }

  if (/^https:/i.test(input)) {
    if (!/^https:\/\//i.test(input) || input.includes('\\')) return null
    let url
    try { url = new URL(input) } catch { return null }
    if (url.protocol !== 'https:' || url.hostname !== 'open.spotify.com' || url.port || url.username || url.password) return null
    const match = spotifyPath.exec(url.pathname)
    return match ? spotifyResource(match[1], match[2], input) : null
  }

  // Reject URL-like input instead of treating a mistyped or unsupported link as
  // a song title. Search links themselves are always built on a fixed origin.
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|www\.|(?:[^\s/@]+\.)+[^\s/@]+(?:\/|$))/i.test(input)) return null

  return {
    kind: 'search',
    href: `https://open.spotify.com/search/${encodeURIComponent(input)}`,
    label: input,
    input,
  }
}

/**
 * Derive an official player URL from the original input, including when given
 * a saved choice. Search text has no embeddable resource until a link is chosen.
 * Never use saved hrefs, resource kinds, or arbitrary iframe URLs directly.
 */
export function getSpotifyEmbedUrl(choiceOrInput) {
  const input = typeof choiceOrInput === 'string'
    ? choiceOrInput
    : choiceOrInput && typeof choiceOrInput === 'object' ? choiceOrInput.input : null
  const choice = parseSpotifyChoice(input)
  if (!choice || choice.kind === 'search') return null

  const resourcePath = new URL(choice.href).pathname
  return `https://open.spotify.com/embed${resourcePath}?theme=0`
}
