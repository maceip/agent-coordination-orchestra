#!/bin/zsh
# Check every product, record new builds, rebuild the page and commit the result.
set -u
here=${0:A:h}
cd "$here" || exit 1
mkdir -p cache
if [[ -z ${LINEAGE_LOCKED:-} ]]; then
  LINEAGE_LOCKED=1 exec /usr/bin/lockf -t 0 cache/lock "$here/update.sh"
fi
newest() { local found=($~1(Nom)); print -r -- "${found[1]:-}" }
if [[ ! -x lineage || -n $(find scan -name '*.go' -newer lineage) ]]; then
  go=$(command -v go || newest '/opt/homebrew/bin/go')
  (cd scan && "$go" build -o ../lineage .) || exit 1
fi
result=$(./lineage update); failed=$?
print -r -- "$result"
./lineage verify || failed=2
if [[ -n $(git status --porcelain -- snapshots changes.json) ]]; then
  node=$(command -v node || newest "$HOME/.nvm/versions/node/*/bin/node")
  "$node" ../viewer/build.mjs tree || exit 1
  files=(snapshots changes.json "../viewer/dist/Family Tree.html")
  git add -- $files &&
    git commit -q -m "Record new agent builds" -m "$(print -r -- "$result" | grep -E 'updated from|first reading')" -- $files || exit 1
  print "Committed."
fi
exit $failed
