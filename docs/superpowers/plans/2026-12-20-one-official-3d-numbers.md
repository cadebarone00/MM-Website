# One official 3D per course: loading numbers

Measured with `scripts/scenery/measure.browser.mjs`. Fields: `downloadMB` (everything the page fetched), `readySeconds` (canvas present and network quiet for 1.5 s), `fpsTurning` (frames per second while dragging the mouse across the canvas for 4 s), `heapMB` (JavaScript memory), `drawsIdle3s` (redraws in 3 s with no input; null means the page has no `data-draws` counter, because it redraws continuously).

## Before

- Date: 2026-12-20
- Machine: this development machine, headed Chrome (Chromium via playwright), 1280x900
- Graphics chip: ANGLE (Intel, Intel(R) UHD Graphics 0x00009B41, Direct3D11)
- Server: http://localhost:3011 (dev mode, so downloads are larger and slower than production)
- Command: `node scripts/scenery/measure.browser.mjs "http://localhost:3011/dev/scenery?course=dye&hole=18" --headed`

```json
{"url":"http://localhost:3011/dev/scenery?course=dye&hole=18","downloadMB":29.76,"readySeconds":49.5,"fpsTurning":2.2,"heapMB":217,"drawsIdle3s":null}
```

## Before, owner's desktop (to be filled in)

Run this on the desktop, with the owner's own dev server on port 3001 running, then paste the JSON line below:

```
node scripts/scenery/measure.browser.mjs "http://localhost:3001/dev/scenery?course=dye&hole=18" --headed
```

Result: (not yet measured)
