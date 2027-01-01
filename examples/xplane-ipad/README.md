# X-Plane iPad PFD/MFD (prototype)

One or two iPads as G1000 displays for X-Plane, via a small
zero-dependency Node bridge. Architecture, rationale and limits:
[`docs/xplane-ipad.md`](../../docs/xplane-ipad.md). Unofficial
training aid — not for navigation.

![iPad MFD driving X-Plane live](../../docs/xplane-ipad/ipad-drive-live.jpg)

*Verified live 2027-01-01: a single iPad in `/swipe` drive mode
commanding the Laminar 172 in X-Plane on the laptop behind it.*

```sh
npm run build                                   # once, repo root
node examples/xplane-ipad/bridge.mjs --demo     # synthetic flight, no sim
node examples/xplane-ipad/bridge.mjs            # real X-Plane, mirror only
node examples/xplane-ipad/bridge.mjs --drive    # iPad bezels command the sim
```

Then on the iPad(s), same Wi-Fi:

- `http://<sim-machine-LAN-IP>:8790/pfd`
- `http://<sim-machine-LAN-IP>:8790/mfd`
- `http://<sim-machine-LAN-IP>:8790/both` (one iPad, both displays)
- `http://<sim-machine-LAN-IP>:8790/swipe` (one iPad, one fullscreen
  unit; swipe left/right on the display to switch PFD ↔ MFD)

`?aircraft=172S|182T|DA40` picks the type. Health check:
`http://<sim-machine-LAN-IP>:8790/health`.

Env: `PORT` (8790), `XP_HOST` (127.0.0.1), `XP_PORT` (49000),
`XP_DRIVE=1`, `XP_DRIVE_TOKEN` (page must add `?token=…`),
`XP_AFCS_UNIT=n1|n3` (default n3, the MFD — where the default
172 binds its AFCS keys and HDG/ALT knobs).

The bridge binds the LAN while running. Mirror mode never writes
to X-Plane. Drive mode forwards bezel touches as the sim's own
G1000 commands (radios, bugs, AFCS, FMS/softkeys — flight-plan
entry included) from a fixed allowlist; anyone on the LAN who can
POST to the bridge can then work the panel, so it is opt-in and
can require the token. Ctrl-C to stop.
Tests: `node examples/xplane-ipad/test.mjs`.
