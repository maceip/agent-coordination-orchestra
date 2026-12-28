# Agentic Orchestration

[Open the solar system](https://maceip.github.io/agent-coordination-orchestra/) · [Preview](preview.png) · [Research index](https://maceip.github.io/agent-coordination-orchestra/systems.html) · [Family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html)

Compare Antigravity, Grok Bot, Claude, Perplexity, Deep Seek Agent and StepCode. The three views show who delegates work, how agents communicate and which tools share code or design ideas. JetSki refers to Antigravity in the studies. Muse, the dead planet, sits outside the comparison.

- Choose a planet or press **1–7**. Expand a lineage entry to see the evidence, open the family tree at that system or read its study.
- Drag to rotate and tilt the orbits. Scroll in either direction to increase their speed briefly. Press Escape to return to the comparison.
- Select the title to explore all 37 systems in the research index. Search by name or topic with **/**.
- Open **Browse the swarm directory** to filter by coordination and implementation type. Export CSV saves only the visible rows. Keep `swarms.html` beside the offline home page.

The sun and seven planets each use an 81,408-triangle sphere. Each planet follows a separate orbit. The sky combines a procedural nebula, three star fields and two smaller solar systems. With reduced motion enabled, the scene moves only in response to input.

The navbar prefers a locally installed MK1 Grotesk Mono. The embedded Orbit Title font supplies just the capital letters in the title, drawn from the supplied type specimen.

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

Run `node verify-worlds.mjs` to check coverage, sources and projected orbit spacing without a browser. The interaction tests use Google Chrome on macOS. Set `CHROME` to choose another executable. The tests open the offline files, check the text and controls, and look for overlapping labels at seven screen sizes.

### Maintaining the swarm directory

Edit `swarm-catalog.js` and cite the exact product mode or implementation. Record handoffs, side-by-side sessions and uncertain results separately. Give each existing tree node one matching entry. A shared implementation can cover multiple node IDs. New directory entries need no invented family ties.

Run `node verify-swarms.mjs` to check categories, source format and mappings. The build writes the interactive `swarms.html` and a full `swarms.csv` in both output modes. The in-page export uses the current filters.
