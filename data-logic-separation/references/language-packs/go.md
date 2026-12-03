# Go Language Pack

Use this pack when the codebase is Go. The same boundary applies; the idioms change.

## Lookup table instead of a switch

```go
package pricing

import "fmt"

type Tier struct {
	MonthlyPerSeat int
}

// Keep the table unexported; callers use the accessor.
var pricing = map[string]Tier{
	"starter": {MonthlyPerSeat: 12},
	"growth":  {MonthlyPerSeat: 28},
	"scale":   {MonthlyPerSeat: 54},
}

func PriceFor(tier string, seats int) (int, error) {
	plan, ok := pricing[tier]
	if !ok {
		return 0, fmt.Errorf("unknown tier %q", tier)
	}
	return plan.MonthlyPerSeat * seats, nil
}
```

Keep the multiplication, rounding, and currency handling in code. The table is data.

Go maps are mutable. Do not export `pricing`; return values through a function. If the table
must be immutable at runtime, build it in `init` and only expose accessors, or use a slice
of structs when order matters.

## Typed status definitions

```go
type OrderStatus string

const (
	StatusPending  OrderStatus = "pending"
	StatusApproved OrderStatus = "approved"
	StatusRejected OrderStatus = "rejected"
)

type StatusDefinition struct {
	Label string
	Color string
}

var statusDefinitions = map[OrderStatus]StatusDefinition{
	StatusPending:  {Label: "Awaiting review", Color: "amber"},
	StatusApproved: {Label: "Approved", Color: "green"},
	StatusRejected: {Label: "Rejected", Color: "red"},
}

func StatusLabel(status OrderStatus) (string, bool) {
	def, ok := statusDefinitions[status]
	return def.Label, ok
}
```

Callers must decide what an unknown status means. Do not silently default to pending.

## Config at the boundary

```go
package pricing

import (
	"fmt"
	"strconv"
)

type Config struct {
	OrdersAPIURL string
	TimeoutMS    int
}

func LoadConfig(getenv func(string) string) (Config, error) {
	apiURL := getenv("ORDERS_API_URL")
	if apiURL == "" {
		return Config{}, fmt.Errorf("ORDERS_API_URL is required")
	}
	timeout, err := strconv.Atoi(getenv("ORDERS_TIMEOUT_MS"))
	if err != nil || timeout <= 0 {
		return Config{}, fmt.Errorf("ORDERS_TIMEOUT_MS must be a positive integer")
	}
	return Config{OrdersAPIURL: apiURL, TimeoutMS: timeout}, nil
}
```

Inject `getenv` in tests. Load once at `main` or the composition root; pass `Config` into
clients. Do not call `os.Getenv` deep in request handlers.

## Tests

```go
func TestPriceFor(t *testing.T) {
	cases := []struct {
		tier string
		seats int
		want int
	}{
		{"starter", 2, 24},
		{"growth", 2, 56},
	}
	for _, tc := range cases {
		got, err := PriceFor(tc.tier, tc.seats)
		if err != nil || got != tc.want {
			t.Fatalf("PriceFor(%q, %d) = %d, %v; want %d", tc.tier, tc.seats, got, err, tc.want)
		}
	}
	if _, err := PriceFor("mystery", 1); err == nil {
		t.Fatal("expected unknown tier error")
	}
}
```

Use table-driven tests for every row, the default, and malformed config. Test unknown
statuses explicitly.

## What stays code

- Arithmetic, rounding, currency conversion.
- HTTP and database calls.
- Retry classification and backoff.
- Error wrapping and context.
- Protocol constants.

## Go notes

- Prefer small interfaces at the consumer, not giant producer interfaces.
- Use `errors.Is`/`errors.As` for error contracts.
- Keep maps private; expose read-only accessors.
- Use `go:generate` only when a generated artifact is the single source of truth.
- Avoid `init()` magic for config; make loading explicit.

## When to keep the code

A three-case `switch` that is exhaustive and stable is clearer than a map. A `const` used
once in one function does not need a config package. Do not create a registry for one
handler.
