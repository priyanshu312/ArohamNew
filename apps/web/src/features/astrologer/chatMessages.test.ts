import { describe, expect, it } from "vitest";
import { settleSentMessage } from "./chatMessages";

const msg = (id: string, text: string) => ({ id, text });

describe("settleSentMessage", () => {
  it("replaces the optimistic copy with the saved one in the same place", () => {
    const list = [msg("a", "hi"), msg("tmp", "call 9876543210"), msg("b", "later")];
    const out = settleSentMessage(list, "tmp", msg("srv", "call [hidden by Ishavya]"));
    expect(out).toEqual([msg("a", "hi"), msg("srv", "call [hidden by Ishavya]"), msg("b", "later")]);
  });

  it("drops the optimistic copy when the saved one already arrived", () => {
    const list = [msg("tmp", "call 9876543210"), msg("srv", "call [hidden by Ishavya]")];
    const out = settleSentMessage(list, "tmp", msg("srv", "call [hidden by Ishavya]"));
    expect(out).toEqual([msg("srv", "call [hidden by Ishavya]")]);
  });

  it("adds the saved message if the optimistic copy is gone", () => {
    expect(settleSentMessage([msg("a", "hi")], "tmp", msg("srv", "x"))).toEqual([msg("a", "hi"), msg("srv", "x")]);
  });
});
