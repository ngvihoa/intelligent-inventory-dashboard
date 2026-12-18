# Inventory Management

This context helps dealership managers review vehicle stock, identify actionable inventory issues, and record decisions for follow-up.

## Organizations and people

**Dealer Group**:
A business customer that operates one or more dealerships.
_Avoid_: Tenant, when speaking with dealership users

**Dealership**:
An individual vehicle-retail location within a dealer group.
_Avoid_: Store, branch, tenant

**Manager**:
A human user who reviews inventory and records dealership decisions.
_Avoid_: Account, user, when referring to the person rather than the login identity

**Dealership Membership**:
The relationship that grants a manager access to a dealership. A manager may have memberships in multiple dealerships.
_Avoid_: Assignment, dealership user

## Inventory and decisions

**Vehicle**:
A vehicle listed in a dealership's inventory.
_Avoid_: Stock item, car, when referring to the inventory record

**Aging Vehicle**:
A vehicle that has remained in stock beyond the configured aging threshold; the challenge scenario uses more than 90 days.
_Avoid_: Old car

**Actionable Signal**:
An observable inventory condition that may warrant a manager's review, such as an aging vehicle or missing listing photos.
_Avoid_: Recommendation, alert, when no action has yet been chosen

**Proposed Action**:
A manager-recorded response to an actionable signal, including its status, note, actor, and timestamp.
_Avoid_: Automated recommendation, price change
