import { dealerships } from "./dealerships.server";
import { inventory } from "./inventory.server";
import { proposedActions } from "./proposed-actions.server";

export const router = { ...proposedActions, dealerships, inventory };
