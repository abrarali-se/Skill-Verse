import { describe, expect, it } from "vitest";

import { applySwapAction, type SwapBoard, type SwapItem } from "@/modules/peer-to-peer/lib/swaps";

const item = (id: string, direction: SwapItem["direction"], status: SwapItem["status"] = "pending") =>
  ({ id, direction, status, respondedAt: null, cancelledByYou: false }) as SwapItem;

const board: SwapBoard = {
  received: [item("r1", "received"), item("r2", "received")],
  sent: [item("s1", "sent")],
  active: [item("a1", "received", "accepted")],
  history: [],
};

describe("swap request actions update the board at once", () => {
  it("accept moves the request to Active", () => {
    const next = applySwapAction(board, board.received[0], "accept");
    expect(next.received.map((row) => row.id)).toEqual(["r2"]);
    expect(next.active[0]).toMatchObject({ id: "r1", status: "accepted" });
    expect(next.active).toHaveLength(2);
  });

  it.each([
    ["reject", "rejected"],
    ["ignore", "ignored"],
  ] as const)("%s moves the request to History", (action, status) => {
    const next = applySwapAction(board, board.received[1], action);
    expect(next.received.map((row) => row.id)).toEqual(["r1"]);
    expect(next.history[0]).toMatchObject({ id: "r2", status });
  });

  it("withdrawing a sent request marks it cancelled by you", () => {
    const next = applySwapAction(board, board.sent[0], "cancel");
    expect(next.sent).toHaveLength(0);
    expect(next.history[0]).toMatchObject({ id: "s1", status: "cancelled", cancelledByYou: true });
  });

  it("cancelling an active swap removes it from Active", () => {
    const next = applySwapAction(board, board.active[0], "cancel");
    expect(next.active).toHaveLength(0);
    expect(next.history[0].id).toBe("a1");
  });

  it("does not change the original board (so it can be put back)", () => {
    applySwapAction(board, board.received[0], "accept");
    expect(board.received).toHaveLength(2);
    expect(board.active).toHaveLength(1);
  });

  it("stamps the response time", () => {
    const next = applySwapAction(board, board.received[0], "accept");
    expect(next.active[0].respondedAt).not.toBeNull();
  });
});
