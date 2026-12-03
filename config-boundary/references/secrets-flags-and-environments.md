# Secrets, Flags, and Environments

These are the parts of configuration most likely to cause incidents. Treat them as
lifecycle problems, not just values in a file.

## Secrets

A secret is a value whose disclosure grants access: passwords, API keys, private keys,
session signing keys, connection strings with credentials.

- Store the value in a secret manager, not in source, config files, examples, or client
  bundles.
- Keep only a reference in ordinary config, such as `ORDERS_API_KEY_ID`.
- Redact the config object before logging; never log a resolved secret.
- Limit access by service and environment.
- Prefer short-lived credentials and rotation.
- Provide a local development path that does not require production secrets.
- Do not put secrets in error messages, analytics, traces, or test snapshots.
- If a secret is committed, revoke and rotate it; deleting the commit is not enough.

## Environments

Environment-specific config is data selected by the deployment.

- Keep a base file with shared values; keep schema defaults in the schema.
- Environment files contain only overrides.
- Use an allowlist of environment names; never interpolate an arbitrary string into a
  file path.
- Read only known keys from the process environment.
- Parse and validate the merged result once.
- Test a fixture per environment.
- Do not use `NODE_ENV`/`ENV` checks scattered through business logic; pass an explicit,
  typed setting from the composition root.

### Example layout

```text
config/
  default.json      # shared values, no secrets
  development.json  # local overrides
  production.json   # production overrides, no secrets
.env.example        # key names and shapes, no real values
```

## Feature flags

A feature flag is configuration with a lifecycle.

| Field | Question |
| --- | --- |
| Owner | Who can change it and who removes it? |
| Default | What happens when the flag is missing or the provider is down? |
| Scope | Global, per-tenant, per-user, percentage? |
| Expiry | When will it be removed? |
| Kill switch | How do we turn it off without a deploy? |
| Test plan | Are both states covered? |

Rules:

- Never let a flag silently change a security decision.
- Do not use flags as a permanent architecture; remove stale branches.
- Test provider-unavailable behavior.
- Keep rollout flags separate from business policy.
- Log the flag state used for important decisions, without logging secrets.

## PII and sensitive data

- Prefer not to put personal data in configuration at all.
- If you must, classify it, restrict access, define retention, and redact logs.
- Do not copy production PII into fixtures.
- Do not expose tenant data through shared config caches.

## Boolean and list parsing

Environment values are strings.

- `"false"` must parse to `false`, not `true`.
- `"0"` and `"no"` need an explicit policy.
- Lists need a documented encoding (comma-separated, JSON, repeated key) and a test.
- Durations need units and bounds.
- Empty string is not the same as missing.

## Failure behavior

| Situation | Expected |
| --- | --- |
| Secret manager unavailable | Fail closed or use a documented short-lived cache |
| Flag provider unavailable | Use a safe default; never grant access by accident |
| Required env missing | Startup error |
| Unknown environment | Startup error; no arbitrary file path |
| Invalid boolean | Startup error |
| Production secret in dev | Refuse to start or require explicit override |

## Checklist

- [ ] Secrets are references, not values, in config.
- [ ] Logs and errors redact secrets.
- [ ] Local development does not need production secrets.
- [ ] Environment names and keys are allowlisted.
- [ ] Every environment has a fixture.
- [ ] Flags have an owner, default, expiry, and kill switch.
- [ ] Both flag states are tested.
- [ ] PII is absent from config or explicitly governed.
- [ ] Boolean/list/duration parsing is strict and tested.
