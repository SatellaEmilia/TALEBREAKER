import test from 'node:test'
import assert from 'node:assert/strict'
import { getSpotifyEmbedUrl, parseSpotifyChoice, SPOTIFY_CHOICE_MAX_LENGTH } from './external-music.js'

const id = '4uLU6hMCjMI75M1A2tKUQC'

test('Spotify resource links have a fixed origin and remove tracking queries and fragments', () => {
  for (const kind of ['track', 'album', 'playlist']) {
    const input = `https://open.spotify.com/${kind}/${id}?si=tracking#fragment`
    assert.deepEqual(parseSpotifyChoice(input), {
      kind,
      href: `https://open.spotify.com/${kind}/${id}`,
      label: `Spotify ${kind}`,
      input,
    })
  }
})

test('international Spotify URLs and Spotify URIs canonicalize to resource links', () => {
  assert.equal(parseSpotifyChoice(`https://open.spotify.com/intl-th/track/${id}/?si=abc`).href, `https://open.spotify.com/track/${id}`)
  for (const kind of ['track', 'album', 'playlist']) {
    assert.equal(parseSpotifyChoice(`spotify:${kind}:${id}`).href, `https://open.spotify.com/${kind}/${id}`)
  }
})

test('song and artist text preserves international names and safely encodes search characters', () => {
  for (const input of ['ลาวดวงเดือน ศรคีรี ศรีประจวบ', 'Björk & Rosalía / Oral?', '坂本龍一 # Merry Christmas', 'Soundtrack 🎶']) {
    const choice = parseSpotifyChoice(`  ${input}  `)
    assert.deepEqual(choice, {
      kind: 'search',
      href: `https://open.spotify.com/search/${encodeURIComponent(input)}`,
      label: input,
      input,
    })
  }
  assert.equal(parseSpotifyChoice('Beyonce\u0301').input, 'Beyoncé')
})

test('invalid or unsupported Spotify resources are rejected', () => {
  for (const input of [
    `https://open.spotify.com/artist/${id}`,
    `https://open.spotify.com/track/${id}/extra`,
    `https://open.spotify.com/track/${id.slice(1)}`,
    `https://open.spotify.com/track/${id}!`,
    `https://open.spotify.com/intl-th-th/track/${id}`,
    `spotify:artist:${id}`,
    `spotify:track:${id}:extra`,
    'https://open.spotify.com/search/a-song',
  ]) assert.equal(parseSpotifyChoice(input), null, input)
})

test('external URLs, scheme tricks, credentials, and lookalike Spotify hosts are rejected', () => {
  for (const input of [
    `http://open.spotify.com/track/${id}`,
    `https://open.spotify.com.evil.example/track/${id}`,
    `https://open.spotify.com@evil.example/track/${id}`,
    `https://evil.example@open.spotify.com/track/${id}`,
    `https://open.spotify.com:8443/track/${id}`,
    `https://evil.example/track/${id}`,
    `https:open.spotify.com/track/${id}`,
    `https:\\open.spotify.com/track/${id}`,
    `//open.spotify.com/track/${id}`,
    `open.spotify.com/track/${id}`,
    'www.example.com',
    'example.com',
    'javascript:alert(1)',
    'data:text/html,example',
    'file:///tmp/music.mp3',
  ]) assert.equal(parseSpotifyChoice(input), null, input)
})

test('empty, non-string, long, and control-character inputs cannot produce links', () => {
  for (const input of [null, undefined, 42, {}, [], '', '   ', 'a'.repeat(SPOTIFY_CHOICE_MAX_LENGTH + 1), 'song\nartist', '\nsong', 'song\u0000', 'song\u007f', '\u202eevil', '\u2066song', '\ud800', '\udfff']) {
    assert.equal(parseSpotifyChoice(input), null)
  }
  assert.equal(parseSpotifyChoice('a'.repeat(SPOTIFY_CHOICE_MAX_LENGTH)).kind, 'search')
})

test('a forged saved choice cannot supply a trusted link or label', () => {
  const stored = { input: `spotify:track:${id}`, href: 'javascript:alert(1)', label: 'Untrusted label', kind: 'search' }
  assert.equal(parseSpotifyChoice(stored), null)
  const restored = parseSpotifyChoice(stored.input)
  assert.equal(restored.href, `https://open.spotify.com/track/${id}`)
  assert.equal(restored.label, 'Spotify track')
  assert.equal(parseSpotifyChoice({ ...stored, input: 'javascript:alert(1)' }.input), null)
})

test('official resource links, international links, URIs, and embeds produce the same player URL', () => {
  for (const kind of ['track', 'album', 'playlist']) {
    const expected = `https://open.spotify.com/embed/${kind}/${id}?theme=0`
    for (const input of [
      `https://open.spotify.com/${kind}/${id}?si=tracking#fragment`,
      `https://open.spotify.com/intl-th/${kind}/${id}/`,
      `spotify:${kind}:${id}`,
      `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=1#fragment`,
    ]) {
      assert.equal(getSpotifyEmbedUrl(input), expected, input)
      assert.equal(getSpotifyEmbedUrl(parseSpotifyChoice(input)), expected, input)
      assert.equal(parseSpotifyChoice(input).href, `https://open.spotify.com/${kind}/${id}`)
    }
  }
})

test('player URLs never trust saved hrefs, URIs, kinds, or labels', () => {
  const stored = {
    input: `spotify:track:${id}`,
    href: 'https://evil.example/embed/player',
    uri: 'javascript:alert(1)',
    kind: 'playlist',
    label: '<script>alert(1)</script>',
  }
  assert.equal(getSpotifyEmbedUrl(stored), `https://open.spotify.com/embed/track/${id}?theme=0`)
  for (const input of [undefined, '', 'javascript:alert(1)', `https://evil.example/track/${id}`, 'song title']) {
    assert.equal(getSpotifyEmbedUrl({ ...stored, input }), null)
  }
  assert.equal(getSpotifyEmbedUrl({ href: `https://open.spotify.com/track/${id}`, uri: `spotify:track:${id}` }), null)
})

test('malformed and unsupported embed URLs cannot load an iframe', () => {
  for (const input of [
    null, undefined, 42, {}, [], 'song title',
    `https://open.spotify.com/embed/artist/${id}`,
    `https://open.spotify.com/embed/episode/${id}`,
    `https://open.spotify.com/embed/track/${id}/extra`,
    `https://open.spotify.com/embed/track/${id.slice(1)}`,
    `https://open.spotify.com/embed//track/${id}`,
    `https://open.spotify.com/embed/track%2F${id}`,
    `https://open.spotify.com/embed/track/${id}%0A`,
    `https://open.spotify.com/embed/track/${id}\n`,
    `https://open.spotify.com/embed/track/${id}\\extra`,
    `https://open.spotify.com.evil.example/embed/track/${id}`,
    `https://evil.example@open.spotify.com/embed/track/${id}`,
    `https://open.spotify.com:8443/embed/track/${id}`,
    `http://open.spotify.com/embed/track/${id}`,
    `//open.spotify.com/embed/track/${id}`,
    `spotify:track:${id}:extra`,
    `spotify:track:javascript:alert(1)`,
  ]) assert.equal(getSpotifyEmbedUrl(input), null, String(input))
})
