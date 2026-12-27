# Agent Orbit

[Open Agent Orbit in 3D](https://maceip.github.io/agent-coordination-orchestra/) · [Open the family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html) · [Desktop preview](preview.png)

The globe represents a bug that let a coding agent mark a job done without an answer. The five teams around it show different ways to investigate the same problem. Each works independently. The minute on the clock sets the pace of the story.

## How to explore

- Pick a team to follow its part in the investigation. Choose **All teams** or press Escape to go back.
- Choose **Compare teams** to see how all five might handle the current step. **What went wrong?** explains the original bug.
- Choose **Notes and sources** to read the short explanations and find links to the studies. The offline files include the technical reports too.
- Drag to rotate and scroll to zoom. **Enlarge the diagram** hides the panels. Escape brings them back.
- Use the slider or the arrow keys to move through the five steps. Press Space to pause or play when the page has focus. With reduced motion on, the story starts paused.
- In the family tree, choose a card to see what connects it to the others. Search by name or topic, or use **Overview** to return to the examples and version comparisons.

## Development

From this directory use Node.js and npm.

```sh
npm ci
npm run build
npm test
```

The build imports the Markdown reports and lineage data and writes `dist/Agent Orbit.html` and `dist/Family Tree.html`. Keep them together so you can switch between views offline. The preview is a browser screenshot.

On pushes to `main`, [GitHub Actions](../.github/workflows/pages.yml) builds and publishes both viewers from source. Run `node build.mjs pages` here to reproduce the site in `dist/pages/`.

The tests use Google Chrome on macOS. Set `CHROME` to choose another executable. The tests open the offline files, check the text and controls, and look for overlapping labels at six screen sizes. If your browser can’t draw the 3D view, **Compare teams** and **Notes and sources** still work.
