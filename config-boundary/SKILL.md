---
name: config-boundary
description: Use when deciding whether a value, endpoint, timeout, threshold, flag, tenant setting, credential, or environment-specific setting belongs in code, a typed module, a config file, environment variables, a database, or a secret manager. Covers validation, precedence, defaults, feature flags, secret handling, and avoiding config sprawl.
license: CC-BY-SA-4.0
compatibility: Portable Agent Skill; no scripts, network access, credentials, or tool permissions required.
metadata:
  version: "1.0.1"
---

# Config Boundary

**Configuration is a contract with a deployment lifecycle.**

The question is not "can this be configurable?" It is "who owns this value, when does it
change, and what is the lowest-cost place to put it?" Moving everything into environment
variables is not architecture; it is an untyped second codebase.

## Decide first

Ask, in order:

1. **Is it a secret?** A credential, token, private key, or connection string with a
   password belongs in a secret manager. Config holds a reference, never the value.
2. **Is it known at build time and owned by developers?** Use a named constant or a typed
   module. It does not need deployment machinery.
3. **Does it vary by deployment or environment?** Use validated config from environment
   variables or files. Examples: endpoints, regions, timeouts, resource paths.
4. **Is it runtime-owned, audited, per-tenant, or large?** Use a database or admin-managed
   store. This is where non-developers change policy without a release.
5. **Is it central dynamic policy for many services?** Use an external config service with
   an owner, cache, fallback, and failure behavior.

Choose the **lowest** rung that satisfies the ownership and change requirement.

## The config contract

Every key is an API:

- **Name and type** — stable, typed, documented.
- **Required or default** — required keys have no silent default.
- **Owner** — who changes it and who approves.
- **Scope** — global, per-service, per-tenant, per-user.
- **Precedence** — defaults < base file < environment file < environment < CLI.
- **Lifecycle** — read once at startup or dynamic; how changes propagate.
- **Validation** — fail fast with the key and expected shape.
- **Secret status** — secret values never live in ordinary config.

Load and validate once at the composition root, then treat the result as immutable. Do not
read environment variables deep inside request handlers.

## Representation ladder

| Rung | Use for | Avoid when |
| --- | --- | --- |
| Named constant | Stable values owned by developers | Operations or tenants need to change it |
| Typed module | Static reference data, mappings, rule tables | The value is environment-specific |
| Environment variable | Deployment identity, endpoints, simple flags, secret references | Structured data, lists of objects, business policy |
| Config file | Structured, versioned deployment config; environment overlays | Secrets, per-request changes |
| Database / admin store | Per-tenant, audited, runtime-owned, queryable data | A static module is enough |
| External config service | Central dynamic policy at scale | One service, one value; no owner |
| Secret manager | Credentials, keys, tokens | Ordinary non-secret settings |

## Environment overlays

- Keep a base file with shared values and schema defaults in the schema, not copied into
  every file.
- Environment files contain only genuine overrides.
- Use flat keys or a deliberate deep merge. A shallow spread of nested objects silently
  drops settings.
- Validate the merged result, not each source separately.
- Use an allowlist for environment names; never interpolate an arbitrary string into a
  file path.
- Read only known keys from `process.env`/`os.environ`.
- Parse strings into typed values: booleans, numbers, durations, URLs, lists.
- Test a fixture for every environment, including invalid and missing required keys.

## Secrets

- Never put secret values in source, config files, example files, logs, errors, analytics,
  or client bundles.
- Put a reference such as `ORDERS_API_KEY_ID` in config; resolve the value from a secret
  manager.
- Provide a local development path that does not require production secrets.
- Redact config objects before logging.
- Plan rotation and access control.
- If config carries personal data, classify it, limit access, and define retention; prefer
  keeping PII out of config entirely.

## Feature flags

A flag is config with a lifecycle, not a permanent branch.

- Give it an owner, a default, and a removal date.
- Define behavior when the flag service is unavailable.
- Test both states.
- Keep the kill switch and rollout separate from business rules.
- Remove stale flags; a flag that has been `true` for a year is either behavior (delete
  it) or debt (decide and delete it).

## Testing configuration

- Invalid type, missing required key, out-of-range value.
- Precedence: file overrides default; environment overrides file; CLI overrides
  environment.
- Every environment fixture parses.
- Secret values are absent from logs and client output.
- Feature-flag on/off and provider-unavailable behavior.
- Boolean parsing: `"false"` must not become `true`.

## Guardrails

- **Do not move business rules into environment variables.** Policy belongs in data with a
  schema and review, not in ad-hoc strings.
- **Do not build config for one value with no owner.** A named constant is enough.
- **Do not feed all of `process.env` into the app.** Use a schema and a known-key filter.
- **Do not give required values plausible defaults.** Missing configuration should fail.
- **Do not hide secrets in config.** Use a secret manager and references.
- **Do not let config sprawl.** Every knob is an API with a lifetime and a test matrix.
- **Do not read env vars in every module.** One loader at the composition root.
- **Do not make build-time values runtime-configurable** without a real requirement.

## Review checklist

- [ ] The value has a named owner and a change axis.
- [ ] The chosen rung is the lowest sufficient one.
- [ ] Required/default behavior is explicit and tested.
- [ ] Precedence is documented and tested.
- [ ] The loader validates once and returns a typed, immutable value.
- [ ] Environment names and keys are allowlisted.
- [ ] Secrets are references, not values, and never logged.
- [ ] Feature flags have an owner, default, and removal plan.
- [ ] Every environment has a fixture test.
- [ ] No business rule is encoded as an environment string.

## Output contract

```text
Decision: rung + representation + owner.
Contract: keys, types, required/default, precedence.
Validation: where and how it fails.
Secrets/flags: references and lifecycle.
Migration: how existing values move without behavior change.
Tests: invalid input, precedence, per-environment fixtures.
```

## Definition of done

- [ ] The representation is justified by ownership and change cadence.
- [ ] A schema or type validates the merged config at startup.
- [ ] The config is immutable after loading.
- [ ] No secret value is committed or logged.
- [ ] Precedence and defaults are documented and tested.
- [ ] Environment overlays contain overrides only.
- [ ] Feature flags have an owner and removal plan.
- [ ] The change does not add unnecessary configuration surface.

## Reference map

| Read | When |
| --- | --- |
| [references/config-contract.md](references/config-contract.md) | You are designing the schema, loader, precedence, and tests |
| [references/secrets-flags-and-environments.md](references/secrets-flags-and-environments.md) | You are handling secrets, environments, PII, or feature flags |
| [examples/config-decision-cases.md](examples/config-decision-cases.md) | You need concrete code-vs-config decisions |
