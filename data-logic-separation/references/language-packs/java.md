# Java Language Pack

Use this pack when the codebase is Java. Records, enums, and immutable maps make the
data/logic boundary explicit.

## Lookup table instead of a switch

```java
// TierDefinition.java
package pricing;

public record TierDefinition(int monthlyPerSeat) {}
```

```java
// Pricing.java
package pricing;

import java.util.Map;

public final class Pricing {
    private static final Map<String, TierDefinition> PRICING = Map.of(
        "starter", new TierDefinition(12),
        "growth", new TierDefinition(28),
        "scale", new TierDefinition(54)
    );

    private Pricing() {}

    public static int priceFor(String tier, int seats) {
        TierDefinition plan = PRICING.get(tier);
        if (plan == null) {
            throw new IllegalArgumentException("Unknown tier: " + tier);
        }
        return plan.monthlyPerSeat() * seats;
    }
}
```

`Map.of` is immutable. Keep the map private and expose a method, not the mutable map.
Keep arithmetic and currency rules in code.

## Enum plus definitions

```java
// OrderStatus.java
package pricing;

public enum OrderStatus {
    PENDING, APPROVED, REJECTED
}
```

```java
// StatusDefinition.java
package pricing;

public record StatusDefinition(String label, String color) {}
```

```java
// Statuses.java
package pricing;

import java.util.Map;

public final class Statuses {
    private static final Map<OrderStatus, StatusDefinition> DEFINITIONS = Map.of(
        OrderStatus.PENDING, new StatusDefinition("Awaiting review", "amber"),
        OrderStatus.APPROVED, new StatusDefinition("Approved", "green"),
        OrderStatus.REJECTED, new StatusDefinition("Rejected", "red")
    );

    public static String labelFor(OrderStatus status) {
        StatusDefinition definition = DEFINITIONS.get(status);
        return definition == null ? "Unknown" : definition.label();
    }
}
```

Use `EnumMap` when you need a compact, ordered map keyed by an enum. Test that every enum
constant has a definition.

## Config at the boundary

```java
import java.net.URI;
import java.util.Map;

public record AppConfig(URI ordersApiUrl, int timeoutMs) {
    public static AppConfig fromEnvironment(Map<String, String> env) {
        String url = env.get("ORDERS_API_URL");
        if (url == null || url.isBlank()) {
            throw new IllegalArgumentException("ORDERS_API_URL is required");
        }

        int timeout;
        try {
            timeout = Integer.parseInt(env.getOrDefault("ORDERS_TIMEOUT_MS", "3000"));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("ORDERS_TIMEOUT_MS must be an integer", e);
        }
        if (timeout <= 0) {
            throw new IllegalArgumentException("ORDERS_TIMEOUT_MS must be positive");
        }

        return new AppConfig(URI.create(url), timeout);
    }
}
```

Inject the environment map for tests; do not call `System.getenv` deep in services. If you
use Spring `@ConfigurationProperties`, still validate with Bean Validation and keep the
composition root explicit.

## Tests

```java
import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PricingTest {
    @ParameterizedTest
    @CsvSource({"starter,2,24", "growth,2,56", "scale,2,108"})
    void pricesKnownTiers(String tier, int seats, int expected) {
        assertEquals(expected, Pricing.priceFor(tier, seats));
    }

    @org.junit.jupiter.api.Test
    void rejectsUnknownTier() {
        assertThrows(IllegalArgumentException.class, () -> Pricing.priceFor("mystery", 1));
    }
}
```

Use parameterized tests for rows and explicit tests for unknown, null, and invalid input.

## What stays code

- Arithmetic, `BigDecimal` rounding, currency rules.
- HTTP/database calls and transactions.
- Exception types and messages.
- Retry/backoff mechanics.
- Protocol constants.

## Java notes

- Records are a good fit for immutable data definitions.
- `Map.of`/`List.of` are immutable; `HashMap` is not.
- Prefer `Optional` for "not found" APIs; don't return `null` from new code.
- Don't use a giant `switch` on strings for an open set; use a table or enum strategy.
- Keep `@ConfigurationProperties` classes validated at startup.

## When to keep the code

A closed enum with a small `switch` is still clear. A single constant does not need a
configuration class. Do not add a registry for one implementation.
