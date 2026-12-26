import { describe, expect, test } from "vitest";
import {
  blockReason,
  canCancel,
  limitWarning,
  orderStatus,
  travelMinutes,
  type Diet,
} from "./rules";

type Dish = Parameters<typeof blockReason>[0];

const dosa: Dish = { vegType: "veg", jainFriendly: false, allergens: [] };
const chikki: Dish = { vegType: "veg", jainFriendly: true, allergens: ["peanut"] };
const eggRice: Dish = { vegType: "egg", jainFriendly: false, allergens: ["egg"] };
const chicken: Dish = { vegType: "nonveg", jainFriendly: false, allergens: [] };

function check(dish: Dish, diet: Diet, allergens: string[] = []) {
  return blockReason(dish, { diet, allergens });
}

describe("allergies", () => {
  test("blocks a dish with the user's allergen", () => {
    expect(check(chikki, "veg", ["peanut"])).toContain("peanut");
  });
  test("blocks it for every diet, even nonveg", () => {
    expect(check(chikki, "nonveg", ["peanut"])).toContain("peanut");
  });
  test("allows it when the user has a different allergy", () => {
    expect(check(chikki, "veg", ["soy"])).toBeNull();
  });
});

describe("diets", () => {
  test("veg blocks egg and meat", () => {
    expect(check(eggRice, "veg")).not.toBeNull();
    expect(check(chicken, "veg")).not.toBeNull();
    expect(check(dosa, "veg")).toBeNull();
  });
  test("jain blocks a veg dish that is not Jain-friendly", () => {
    expect(check(dosa, "jain")).not.toBeNull();
    expect(check(chikki, "jain")).toBeNull();
  });
  test("eggetarian allows egg but blocks meat", () => {
    expect(check(eggRice, "eggetarian")).toBeNull();
    expect(check(chicken, "eggetarian")).not.toBeNull();
  });
  test("nonveg allows everything", () => {
    expect(check(chicken, "nonveg")).toBeNull();
    expect(check(eggRice, "nonveg")).toBeNull();
  });
});

test("travel time grows with distance", () => {
  const home = { lat: 12.97, lng: 77.59 };
  expect(travelMinutes(home, home)).toBe(0);
  expect(travelMinutes(home, { lat: 13.06, lng: 77.59 })).toBeGreaterThan(20);
});

describe("spending limits", () => {
  test("asks again above 2000, but not at exactly 2000", () => {
    expect(limitWarning(2001, 5000)).toContain("2000");
    expect(limitWarning(2000, 5000)).toBeNull();
  });
  test("asks again above the user's own budget", () => {
    expect(limitWarning(450, 400)).toContain("budget");
    expect(limitWarning(400, 400)).toBeNull();
  });
});

describe("order status", () => {
  const placedAt = new Date("2026-12-25T10:00:00Z");
  const after = (seconds: number) =>
    orderStatus(
      { placedAt, cancelledAt: null },
      new Date(placedAt.getTime() + seconds * 1000),
    );

  test("moves through every stage in order", () => {
    expect([0, 30, 90, 180, 300].map(after)).toEqual([
      "PLACED",
      "ACCEPTED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
    ]);
  });
  test("a cancelled order stays cancelled", () => {
    expect(orderStatus({ placedAt, cancelledAt: placedAt }, new Date())).toBe("CANCELLED");
  });
  test("can't be cancelled once cooking starts", () => {
    expect(canCancel(after(10))).toBe(true);
    expect(canCancel(after(90))).toBe(false);
  });
});