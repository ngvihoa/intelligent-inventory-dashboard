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
A human user who reviews inventory and records dealership decisions. In this application, the authenticated identity is the Manager; dealership access comes only from Dealership Membership.
_Avoid_: Account, user, when referring to the person rather than the login identity

**Dealership Membership**:
The relationship that grants a manager access to a dealership. A manager may have memberships in multiple dealerships.
_Avoid_: Assignment, dealership user

## Inventory and decisions

**Vehicle**:
A vehicle listed in a dealership's inventory.
_Avoid_: Stock item, car, when referring to the inventory record

**Make**:
The manufacturer identity shared by vehicle models, such as Toyota.
_Avoid_: Brand, when referring to the vehicle catalog entity

**Model**:
A vehicle line produced by a Make, such as Camry.
_Avoid_: Vehicle, trim

**Trim**:
A specific variant of a Model, such as Camry 2.5Q.
_Avoid_: Model, grade, when referring to the catalog entity

**Vehicle Photo**:
An image associated with a Vehicle; image files are stored outside the application database.
_Avoid_: Vehicle image blob

**Aging Vehicle**:
A vehicle that has remained in stock beyond the configured aging threshold; the challenge scenario uses more than 90 days.
_Avoid_: Old car

**Actionable Signal**:
An observable inventory condition that may warrant a manager's review, such as an aging vehicle or missing listing photos.
_Avoid_: Recommendation, alert, when no action has yet been chosen

**Proposed Action**:
A manager-recorded response to an actionable signal, including its status, note, actor, and timestamp.
_Avoid_: Automated recommendation, price change
