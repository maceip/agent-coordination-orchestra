# Agentic Orchestration

[Open the solar system](https://maceip.github.io/agent-coordination-orchestra/) · [Preview](preview.png) · [Research index](https://maceip.github.io/agent-coordination-orchestra/systems.html) · [Family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html)

Six agents investigate a coding job that closed without an answer. Choose a planet or press **1–7**. Muse is a dead planet and has no investigation. Antigravity is called JetSki in the research notes.

- Choose a step or press the left and right arrow keys. **How we know** opens the study behind the example.
- Drag to rotate and tilt the orbit. Scroll to zoom. Press Escape to return to all agents.
- Select the title to explore the 37 systems in the research index. Search by name or topic with **/**. Pick a system to see its connections in the family tree.

The sun and seven planets each use an 81,408-triangle sphere. The sky combines a procedural nebula, three star fields, two smaller solar systems and one black hole. Reduced motion keeps the scene still until you interact.

The research index uses vector marks from [LobeHub Icons](https://github.com/lobehub/lobe-icons) under the [MIT license](marks/LICENSE).

## Development

From this directory use Node.js and npm.

```sh
npm ci
npm run build
npm test
```

Open `dist/Agentic Orchestration.html` in a WebGL 2 browser. Keep `Systems.html` and `Family Tree.html` alongside it for offline navigation. The build also refreshes `Agent Orbit.html` and `Walkthrough.html` for existing bookmarks.

On pushes to `main`, [GitHub Actions](../.github/workflows/pages.yml) builds and publishes the site from source. Run `node build.mjs pages` here to reproduce the site in `dist/pages/`.

Run `node verify-worlds.mjs` to check coverage, sources and projected orbit spacing without a browser. The interaction tests use Google Chrome on macOS. Set `CHROME` to choose another executable. The tests open the offline files, check the text and controls, and look for overlapping labels at six screen sizes.
