import { describe, expect, it } from "vitest";

import { addPenButton } from "../nativePenButton";
import { isBarrelPressed } from "../penInput";

const event = (type: string, pointerType: string) => ({
  type,
  pointerType,
  button: 0,
  buttons: 1,
});

describe("botón del S Pen avisado por Android", () => {
  it("el evento del lápiz queda como con el botón del costado", () => {
    const down = event("pointerdown", "pen");
    addPenButton(down);
    expect([down.button, down.buttons]).toEqual([2, 3]);
    expect(isBarrelPressed(down)).toBe(true);
  });

  it("el dedo no cambia", () => {
    const touch = event("pointerdown", "touch");
    addPenButton(touch);
    expect([touch.button, touch.buttons]).toEqual([0, 1]);
  });
});
