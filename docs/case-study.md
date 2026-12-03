# Case Study: One Origin, Two Authorities

A real, read-only case study from the `ev-cars-india` catalogue. The proposed patch was not
applied to that repository; the excerpt is used to show the decision process.

## Context

`ev-cars-india` is a Node.js/SQLite electric-vehicle catalogue. It generates static pages
and serves a Worker build. The public origin appears in two modules:

`lib/routes.js`:

```js
/* SPA routes that need their own <head>. */
const SITE_ORIGIN = "https://ev-india.ranjithraj.workers.dev";

const SPA_META = {
  "/compare": {
    title: "Compare electric vehicles — price, range, charging & running cost | EV India 2026",
    description: "Compare any electric car, two-wheeler, e-cycle, three-wheeler or bus side by side: ...",
    canonicalPath: "/compare"
  }
};

function spaMeta(pathname) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const meta = SPA_META[clean];
  return meta ? { ...meta, canonical: `${SITE_ORIGIN}${meta.canonicalPath || clean}` } : null;
}
```

`lib/page-shell.js`:

```js
const BASE = "https://ev-india.ranjithraj.workers.dev";

// ...
`<link rel="canonical" href="${BASE}${canonical}">`
`<meta property="og:url" content="${BASE}${canonical}">`
```

Both values are the same public origin. One feeds SPA canonical metadata; the other feeds
canonical and `og:url` tags in generated pages.

## Why this is a problem

- **Duplicate by meaning, not text.** Two names (`SITE_ORIGIN`, `BASE`) encode the same
  deployment fact.
- **Drift risk.** Changing a custom domain or migrating the Worker origin requires finding
  both modules. If one changes, canonical and `og:url` disagree, which is a search and
  sharing regression.
- **Hidden coupling.** The value is deployment configuration, but it is embedded in two
  build/render modules.

This is not a business-rule table, and it does not need a database. The right first move is
a shared constant/module, not a configuration service.

## Decision

| Question | Answer |
| --- | --- |
| Independent change? | The origin changes with deployment/domain, not with page logic. |
| Owner? | Whoever owns the deployment/domain. |
| Reuse? | Yes, both generated pages and SPA metadata. |
| Management? | No runtime editing or audit requirement shown. |
| Comprehension? | One named origin is clearer than two literals. |
| Change shape? | No open set; a single value, not a table. |

**Chosen rung:** shared typed/named module. **Not** an environment variable yet, because the
same origin is used by both build and runtime code and there is no evidence of per-environment
divergence. If preview deployments or custom domains appear, promote the module to validated
config.

## Proposed after

`lib/site.js`:

```js
const SITE_ORIGIN = "https://ev-india.ranjithraj.workers.dev";

module.exports = { SITE_ORIGIN };
```

`lib/routes.js`:

```js
const { SITE_ORIGIN } = require("./site");

function spaMeta(pathname) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const meta = SPA_META[clean];
  return meta ? { ...meta, canonical: `${SITE_ORIGIN}${meta.canonicalPath || clean}` } : null;
}
```

`lib/page-shell.js`:

```js
const { SITE_ORIGIN } = require("./site");
const BASE = SITE_ORIGIN; // preserve the existing export for callers

// canonical and og:url continue to use BASE
```

The exported `BASE` remains for compatibility. The URL concatenation, escaping, and page
metadata logic stay in code.

## Parity checks

1. **Before/after output diff.** Generate `/compare` and one normal page; compare the
   canonical and `og:url` values. They must be byte-identical.
2. **Grep.** Confirm the origin literal exists once in `lib/site.js`.
3. **Import compatibility.** Confirm `require("./page-shell").BASE` still resolves.
4. **Build.** Run the static generation and Worker build; no behavior change.

## What we deliberately did not do

- Add an environment variable for one origin used by a single deployment.
- Create a config table or service.
- Move URL concatenation, escaping, or metadata selection into data.
- Change canonical paths or page copy.

## Result

- Two declarations become one.
- A domain change becomes a one-file change.
- Canonical and social metadata cannot disagree.
- The fix is a shared constant/module, not an over-engineered configuration system.

## Lessons

- “Data” includes a deployment fact like an origin, but the lowest sufficient
  representation can still be a code module.
- Duplicate by meaning: two names for one value are a drift risk even when the strings are
  identical today.
- The test is output parity, not “the refactor looks cleaner.”
- Promote to config only when a real deployment or ownership requirement appears.

The same pattern applies to duplicated API base URLs, support addresses, brand names, and
default locale identifiers: one authority, a narrow accessor, and a parity test.
