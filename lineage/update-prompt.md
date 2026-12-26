# Prompt for a regular update

Update the family tree of agent systems in `/Users/mac/agent-orchestration`.

A daily job already records new builds and compares them with the last ones. Your part is what a script cannot judge: what the changes mean, whether they show a new link between systems, and whether the page still works.

## Before you start

Read `lineage/README.md` and the last three entries of `LOG.md`. Run `git status --short`. If there are uncommitted changes, stop and tell me. Do not commit, stash or undo them.

## Steps

1. Run `./lineage/update.sh`. Exit code 0 means every product was read. Code 75 means the daily job is running, so wait two minutes and try once more. Anything else means a product could not be read or evidence is missing. Note the exact message and continue with the products that worked.
2. Find the builds nobody has written about. These are the comparisons in `lineage/changes.json` that were not there at commit `479e848` and whose product and new version do not appear in `LOG.md`. If there are none and step 1 returned 0, say "No new builds" and stop without changing anything.
3. For each of those builds, read its entry in `lineage/changes.json`. Look at the new and missing names in each topic. Say what they suggest about ownership, messages, workflows, saved state or starting agents.
4. Look for links to other systems in the new build, such as another product's package names or folders. Add a link to `lineage/tree.json` only if you can give an exact piece of text and the installed file that contains it, in the `proof` field. Copy the form of the existing links. If you only suspect a link, tell me and leave the tree alone.
5. Change a product's `text` in `lineage/tree.json` only if the new build makes it wrong or leaves out something major. Two or three plain sentences at most.
6. Add one dated, numbered entry at the end of `LOG.md`. Name each product with its old and new version, what changed, and what could not be determined.
7. Check the result. All three must pass:

   ```sh
   lineage/lineage verify
   node viewer/build.mjs
   (cd viewer && npm test)
   ```

8. Commit your files on `main` with a short message. Do not push, create a branch or add a co-author line.

## Rules

- Never invent anything. If you do not know, say so. An empty search result proves nothing unless the search finished.
- These are names and fingerprints from installed files. A new name shows that code was added, not that a feature works or is switched on. A missing name may only have been renamed.
- "Changed" means the machine code differs. A compiler update can cause that. Claude Code changes cannot be tied to a feature, and Grok Bot is compared as JavaScript.
- Change only `lineage/tree.json` and `LOG.md`. The update script writes `lineage/snapshots` and `lineage/changes.json`, so never edit those by hand. Do not edit the other reports, earlier log entries, `lineage/targets.json`, the scanner, the tests, or anything outside this folder.
- If a test fails or a product cannot be read, report it. Do not loosen the test or the patterns to make it pass.
- Do not install, update, open or sign in to any of the products. Do not send anything from this project to an outside service.
- Do not copy application code, credentials or private content into the project.

## When you finish

Tell me in five lines or fewer: which products changed, the most important change, any new link with its evidence, anything that failed, and the commit.
