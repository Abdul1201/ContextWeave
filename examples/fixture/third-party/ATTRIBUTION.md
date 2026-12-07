# Third-party benchmark fixture attribution

This offline benchmark fixture includes source from two MIT-licensed projects by Sindre Sorhus:

- `p-limit/index.js` from [sindresorhus/p-limit](https://github.com/sindresorhus/p-limit), revision `a8a6fbec4e0e866d6d779b10889bb4f5567e70eb`.
- `yocto-queue/index.js` from [sindresorhus/yocto-queue](https://github.com/sindresorhus/yocto-queue), revision `72a8fa96a9d389765cdf2bb9c6daba8302fc375d`.

The corresponding upstream MIT license texts are included beside each source file. The p-limit source has one fixture-only adaptation: its package import `yocto-queue` is changed to the relative path `../yocto-queue/index.js` so ContextWeave can resolve the dependency locally without installing or executing either project. Remaining source content is copied from the pinned revisions.
