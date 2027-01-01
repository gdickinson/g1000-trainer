# X-Plane iPad PFD/MFD (prototype)

One or two iPads as G1000 displays for X-Plane, via a small
zero-dependency Node bridge. Architecture, rationale and limits:
[`docs/xplane-ipad.md`](../../docs/xplane-ipad.md). Unofficial
training aid — not for navigation.

```sh
npm run build                                   # once, repo root
node examples/xplane-ipad/bridge.mjs --demo     # synthetic flight, no sim
node examples/xplane-ipad/bridge.mjs            # real X-Plane (UDP 49000)
```

Then on the iPad(s), same Wi-Fi:

- `http://<sim-machine-LAN-IP>:8790/pfd`
- `http://<sim-machine-LAN-IP>:8790/mfd`
- `http://<sim-machine-LAN-IP>:8790/both` (one iPad, both displays)

`?aircraft=172S|182T|DA40` picks the type. Health check:
`http://<sim-machine-LAN-IP>:8790/health`.

Env: `PORT` (8790), `XP_HOST` (127.0.0.1), `XP_PORT` (49000).
The bridge binds the LAN while running and never writes to
X-Plane; Ctrl-C to stop. Tests: `node examples/xplane-ipad/test.mjs`.
