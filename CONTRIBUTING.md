# Contributing

GravScope is maintained by GeekGravity. Small bug fixes and focused improvements are welcome. Open an issue before a large feature or API change.

Use Node.js 22.12+ and run `npm ci`. Start the demo with `npm run dev`.

Before submitting a pull request, run:

```sh
npm run typecheck
npm test
npm run build
npm run check:quickstart
npm run check:package
```

Describe the observed problem, expected behavior and how you verified the fix. Add regression coverage for capture, lifecycle or serialization changes. For UI changes, include light/dark screenshots and report the browser/device used. Never include real credentials, private request bodies or customer logs in issues or fixtures.

Keep dependencies and shipped bundle size small. Capture failures must not change host-page behavior. Preserve wrappers owned by other tools on teardown. Document browser API limitations instead of inferring device support from ES5 syntax alone.

Do not commit `dist`, `node_modules`, package archives or credentials. Maintainers build the release artifacts from source.


Follow the [community guidelines](CODE_OF_CONDUCT.md) and [private disclosure instructions](SECURITY.md).

For a release candidate, run `node scripts/check-release.mjs --publish`, build the package, then run `node scripts/build-site.mjs --local-bundle`, `node scripts/check-site.mjs` and `node scripts/check-site-seo.mjs`. The local flag still enforces the pinned SHA-256. The Pages workflow always downloads the published bundle.

Once npm, GitHub Releases and Pages have all updated, run `npm run check:published`. This read-only check also runs daily and can be started manually from Actions.
