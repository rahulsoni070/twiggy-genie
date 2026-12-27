import type { ModelMessage } from "ai";
import { expect, test } from "vitest";
import { whyNotPlace } from "./yes";

const user = (content: string): ModelMessage => ({ role: "user", content });
const genie = (content: string): ModelMessage => ({ role: "assistant", content });
const bill = genie("Bill abc-123: total 200");

test("allows an order after the bill and a yes", () => {
  expect(whyNotPlace({ confirmation_id: "abc-123" }, [user("dosa"), bill, user("Yes")])).toBeNull();
  expect(whyNotPlace({ confirmation_id: "abc-123" }, [user("dosa"), bill, user("haan kar do")])).toBeNull();
});

test("refuses when the user did not say yes", () => {
  expect(whyNotPlace({ confirmation_id: "abc-123" }, [user("dosa"), bill, user("add a coke")])).not.toBeNull();
});

test("refuses when the bill was made after the user's last message", () => {
  expect(whyNotPlace({ confirmation_id: "abc-123" }, [user("yes, order dosa"), bill])).not.toBeNull();
});

test("needs a second yes for a high total", () => {
  const input = { confirmation_id: "abc-123", confirmed_over_limit: true };
  const refused = genie("Not placed: above the limit");
  expect(whyNotPlace(input, [bill, user("yes")])).not.toBeNull();
  expect(whyNotPlace(input, [bill, user("yes"), refused])).not.toBeNull();
  expect(whyNotPlace(input, [bill, user("yes"), refused, user("yes")])).toBeNull();
});