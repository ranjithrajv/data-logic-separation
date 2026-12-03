# C# Language Pack

Use this pack when the codebase is C#. Records, enums, and read-only dictionaries make the
boundary explicit.

## Lookup table instead of a switch

```csharp
using System.Collections.Generic;
using System.Collections.ObjectModel;

namespace Pricing;

public sealed record TierDefinition(int MonthlyPerSeat);

public static class Pricing
{
    private static readonly IReadOnlyDictionary<string, TierDefinition> PricingTable =
        new ReadOnlyDictionary<string, TierDefinition>(
            new Dictionary<string, TierDefinition>
            {
                ["starter"] = new(12),
                ["growth"] = new(28),
                ["scale"] = new(54),
            });

    public static int PriceFor(string tier, int seats)
    {
        if (!PricingTable.TryGetValue(tier, out var plan))
        {
            throw new ArgumentException($"Unknown tier: {tier}", nameof(tier));
        }
        return plan.MonthlyPerSeat * seats;
    }
}
```

`IReadOnlyDictionary` is a view; keep it private. Keep arithmetic, currency, and rounding in
code. If prices are finance-owned and change independently, move the table to an owned
config/database surface.

## Enum plus definitions

```csharp
public enum OrderStatus
{
    Pending,
    Approved,
    Rejected,
}

public sealed record StatusDefinition(string Label, string Color);

public static class Statuses
{
    private static readonly IReadOnlyDictionary<OrderStatus, StatusDefinition> Definitions =
        new ReadOnlyDictionary<OrderStatus, StatusDefinition>(
            new Dictionary<OrderStatus, StatusDefinition>
            {
                [OrderStatus.Pending] = new("Awaiting review", "amber"),
                [OrderStatus.Approved] = new("Approved", "green"),
                [OrderStatus.Rejected] = new("Rejected", "red"),
            });

    public static string LabelFor(OrderStatus status) =>
        Definitions.TryGetValue(status, out var definition) ? definition.Label : "Unknown";
}
```

Test that every enum member has a definition. If unknown values must be rejected, return a
`Result`/`Option`-style result instead of a string fallback.

## Config at the boundary

```csharp
public sealed record AppConfig(Uri OrdersApiUrl, int TimeoutMs)
{
    public static AppConfig FromEnvironment(IReadOnlyDictionary<string, string?> env)
    {
        if (!env.TryGetValue("ORDERS_API_URL", out var rawUrl) ||
            !Uri.TryCreate(rawUrl, UriKind.Absolute, out var url))
        {
            throw new InvalidOperationException("ORDERS_API_URL must be an absolute URI");
        }

        var rawTimeout = env.TryGetValue("ORDERS_TIMEOUT_MS", out var value) ? value : "3000";
        if (!int.TryParse(rawTimeout, out var timeout) || timeout <= 0)
        {
            throw new InvalidOperationException("ORDERS_TIMEOUT_MS must be a positive integer");
        }

        return new AppConfig(url, timeout);
    }
}
```

Inject the environment dictionary for tests. In ASP.NET, validate options at startup
(`ValidateOnStart`) and inject `IOptions<AppConfig>`; do not read environment variables in
controllers.

## Tests

```csharp
using Xunit;

public class PricingTests
{
    [Theory]
    [InlineData("starter", 2, 24)]
    [InlineData("growth", 2, 56)]
    [InlineData("scale", 2, 108)]
    public void PricesKnownTiers(string tier, int seats, int expected)
    {
        Assert.Equal(expected, Pricing.PriceFor(tier, seats));
    }

    [Fact]
    public void RejectsUnknownTier()
    {
        Assert.Throws<ArgumentException>(() => Pricing.PriceFor("mystery", 1));
    }
}
```

Use `[Theory]` for every row, and explicit tests for unknown, null, and malformed config.

## What stays code

- Arithmetic, `decimal` rounding, currency rules.
- HTTP/database calls and transactions.
- Exception types/messages and status codes.
- Retry/backoff mechanics.
- Protocol constants.

## C# notes

- Records give value equality and concise immutable definitions.
- `ReadOnlyDictionary` is a view over a mutable dictionary; don't keep a public mutable
  reference.
- Prefer `TryGetValue` over exceptions for expected "not found" paths in internal code;
  preserve the public error contract where callers depend on it.
- Use `decimal` for money, not `double`.
- Validate options at startup with `ValidateOnStart`.

## When to keep the code

A small exhaustive `switch` on a closed enum is still clear. A single constant does not
need an options class. Do not add a generic registry for one handler.
