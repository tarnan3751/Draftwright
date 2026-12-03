// The release's tag names the package's version (docs/releases.md, decision R6): on a tag ref,
// `refs/tags/v<version>` must equal `v` + package.json's version, else the pipeline stops before it
// builds anything; on any other ref (a manual run) it only prints the version. A release is cut by
// `npm version <x.y.z>` (the commit and the tag in one), then `git push --follow-tags`.
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const ref = process.env.GITHUB_REF ?? ''
const tag = ref.startsWith('refs/tags/') ? ref.slice('refs/tags/'.length) : null
if (tag === null) {
  console.log(`not a tag build; the package's version is ${pkg.version}`)
} else if (tag !== `v${pkg.version}`) {
  console.error(
    `the tag ${tag} does not name the package's version ${pkg.version}: cut a release with npm version`
  )
  process.exit(1)
} else {
  console.log(`the tag ${tag} names the package's version`)
}
