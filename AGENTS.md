# Docks of Silicon

- Give calculator methods named inputs that show which numbers the formula uses. Pass fields such as original price, monetary product value, and quantity demanded directly when those are the inputs. Return the calculated values and let the caller decide when to update game state.
- Prefer ordinary arithmetic operators for game ratios when they give the required behavior. Use BigDecimal where it serves a purpose, such as storing money or preserving a rounding rule. Name intermediate values and make conversions explicit.
- Use Given, When, and Then to make tests readable. Name the values passed in the When step and show the expected outcome in the Then step. Use parameterized tests for tables of cases.
