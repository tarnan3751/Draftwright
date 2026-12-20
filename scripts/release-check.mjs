// Checks that a release tag matches the version in package.json. On a tag build, the tag must be
// `v` followed by that version. If it is not, the script exits with an error before anything is
// built. On any other build, such as a manual run, it only prints the version.
//
// To cut a release, run `npm version <x.y.z>`, which creates the commit and the tag, and then
// `git push --follow-tags`.
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const ref = process.env.GITHUB_REF ?? ''
const tag = ref.startsWith('refs/tags/') ? ref.slice('refs/tags/'.length) : null
if (tag === null) {
  console.log(`Not a tag build. The version in package.json is ${pkg.version}.`)
} else if (tag !== `v${pkg.version}`) {
  console.error(
    `Tag ${tag} does not match the version in package.json (${pkg.version}). ` +
      'Cut releases with "npm version".'
  )
  process.exit(1)
} else {
  console.log(`Tag ${tag} matches the version in package.json.`)
}
