# Audible annunciations

Everything the Pilot's Guide (190-00498-04 Rev. A, Cessna Nav III;
DA40 AFMS/guide where they differ) says the airplane says out loud,
synthesized from scratch in `app/audio-synth.js` — no recorded voice
or tone ships, per CONTRIBUTING. Voice alerts are a small formant
synthesizer over the alert vocabulary; tones are plain oscillators.
The MALE/FEMALE choice is the AUX setup one (App. A p.478). Losing
GIA #1 silences voice alerts, as the guide notes.

Sound starts with the sim (browsers require a gesture) and can be
muted with the Sound button in the header. Package hosts own
playback: `audioEvents()`, `audioChannels()`, `renderAudio()`,
`renderAudioLoop()` (see `docs/embedding.md`).

## Voice alerts

| Phrase | When | Source |
|---|---|---|
| "Minimums, minimums" | Descending to baro MDA/DH | p.76, App.A |
| "Vertical track" | 1 minute to top of descent, VNV enabled | App.A |
| "Traffic, Traffic" / "Traffic" | First TA / each further TA (TAS); TIS says "Traffic" | p.70, 330, 340 |
| "Traffic not available" | Traffic service unavailable (no GPS position here); MUTE silences | App.A, p.330 |
| "Warning; Terrain, Terrain" / "…Obstacle, Obstacle" | Terrain-SVS warning | Table 6-6 |
| "Caution; Terrain, Terrain" / "…Obstacle, Obstacle" | Terrain-SVS caution | Table 6-6 |
| "Pull up" | TAWS excessive descent rate warning | Table 6-11 |
| "Terrain ahead, pull up" ×2 / obstacle | TAWS FLTA warning (default config) | Table 6-11 |
| "Terrain ahead" ×2 / obstacle; "Caution, Terrain" ×2 | TAWS FLTA caution | Table 6-11 |
| "Too low, terrain" | TAWS premature descent | Table 6-11 |
| "Sink rate" | TAWS excessive descent rate caution | Table 6-11 |
| "Don't sink" | TAWS negative climb rate after takeoff | Table 6-11 |
| "Five hundred" | TAWS, descending through 500 ft AGL; no annunciation | p.324 |
| "Terrain system test OK / failure / not available / available" | Terrain-SVS status and test | Tables 6-8/6-9 |
| "TAWS system test OK / failure", "TAWS not available / available" | TAWS status and test | Table 6-13 |
| "TAS system test passed" | Traffic self-test (~8 s, from TEST softkey) | sec.6 |

A terrain/TAWS warning repeats while it persists (interval `[I]`);
cautions sound on entry. Inhibited terrain alerting is silent, as
in the guide. Power-up self-tests are not modelled (there is no
power-up sequence); the manual terrain and traffic tests are.

## Tones

| Sound | When | Source |
|---|---|---|
| Continuous tone (Cessna) / chime every 2 s (DA40) | CAS WARNING unacknowledged; LOW VOLTS inhibited on the ground | App.A p.474; DA40 AFMS |
| Single tone | New CAS CAUTION | App.A p.474-475 |
| Altitude tone | Passing 1000 ft to the Selected Altitude, and leaving ±200 ft after capture (DA40: at 200 ft `[U]`) | p.76 |
| AP disconnect alert, 2 s | Manual disconnect (AP DISC / GA / AP key) | p.378 |
| AP disconnect alert until acknowledged | Automatic disconnect | p.378 |
| Annunciation test tone | ANN TEST softkey | sec.3 |
| Marker tones: outer 400 Hz dashes, middle 1300 Hz dot/dash, inner 3000 Hz dots | In the beam, MKR selected, not muted; MKR/MUTE silences that marker only | sec.4; AIM patterns |
| NAV Morse ident (~1020 Hz `[U]`) | NAV receiver audio + VOL/ID on, station received | sec.4 |
| Stall horn, louder approaching the stall | Within ~8 kt of the stall speed (aircraft horn, not G1000) | POH |

Frequencies and durations the guide does not state are `[U]`:
chosen plain and distinct, not claimed exact. The CAS items
themselves are per-aircraft (`cas` in `app/aircraft.js`).

Not modelled, because the systems are not: entertainment-audio
muting beeps (no entertainment source), clearance playback audio
(PLAY steps blocks silently), COM/NAV receiver audio beyond the
ident, intercom sidetone, and the GFC 700 preflight-test tone
(no preflight test sequence). Perspective+ has no audio yet; it is
a separate shell and does not share this core.
