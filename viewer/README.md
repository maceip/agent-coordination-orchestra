# Agent Orbit

[Open the standalone viewer](dist/Agent%20Orbit.html) · [Desktop preview](preview.png)

Open the HTML directly in a WebGL 2 browser. The file embeds Three.js, scene geometry generation, fonts, licenses and research notes. No installation, local server or network connection is required to view it.

## Reading the scene

The central globe represents the GG completion bug in commit b6077d5. Each satellite represents a different architecture for working on the same task. The five paths are independent. There is no communication between products in this illustration.

The animation moves outward during submission and investigation, in both directions during the edit, and inward during testing and review. The one-minute duration and packet motion are visual pacing. Neither is a measurement of agent performance. The source notes distinguish code evidence from architectural interpretations. The two Google Edge applications have reference notes only because the investigation did not establish them as peer coding agents.

- Click a satellite or its label to inspect the current phase and its evidence. Return with All agents or Escape.
- Choose Compare agents to read all five paths for one phase. Research notes contains the underlying studies.
- Drag to rotate and tilt, scroll to zoom, or reset the view. Expand scene hides the panels, and Escape restores them. Pause freezes both playback and the scene. Auto-rotate only controls orbital movement during playback.
- Use the progress slider, previous and next buttons, or arrow keys to navigate. Space toggles playback when the document has focus. Reduced-motion mode starts paused with auto-rotation off.

## Development

From this directory use Node.js and npm.

```sh
npm ci
npm run build
npm test
```

The build imports the Markdown reports from the parent directory and bundles the page at dist/Agent Orbit.html. Save changes to the source files and rebuild before updating the tracked page. The preview is a browser screenshot.

The test uses the installed Google Chrome on macOS and ANGLE Metal. Set CHROME to override the executable path. It opens the exported file in an offline context, examines WebGL errors and animation frame intervals, exercises all five agents across five phases and checks label bounds at six screen sizes. The frame sample measures browser animation callbacks in the test session. Device performance and display refresh rates vary.

The scene uses orthographic 3D projection, GPU point shaders, batched lines, additive glow and a capped pixel budget. Slow frame sequences on high-density displays reduce rendering resolution. A device without WebGL 2 can still open the comparison and source notes.
