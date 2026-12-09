import { describe, expect, it } from "vitest";
import {
  bubbleGridSize,
  chord,
  flagsLeft,
  mineGridSize,
  mineReveal,
  neighbours,
  newBoard,
  reveal,
  toggleFlag,
} from "./model";

const seeded = (start: number) => {
  let seed = start;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
};

describe("扫雷逻辑", () => {
  it("第一下必不触雷，且周围一圈也没有雷（能翻开一片）", () => {
    for (let s = 1; s < 60; s++) {
      const { board } = reveal(newBoard(12, 8, 16), 42, seeded(s));
      expect(board.state).not.toBe("lost");
      expect(board.cells[42]?.mine).toBe(false);
      for (const j of neighbours(board, 42)) expect(board.cells[j]?.mine).toBe(false);
      expect(board.cells.filter((c) => c.mine)).toHaveLength(16);
      expect(board.cells[42]?.n).toBe(0);
      expect(board.cells.filter((c) => c.open).length).toBeGreaterThan(1);
    }
  });

  it("翻开所有非雷格算赢，并自动给剩余雷补旗", () => {
    let { board } = reveal(newBoard(9, 6, 9), 0, seeded(3));
    for (let i = 0; i < board.cells.length; i++) {
      if (!board.cells[i]?.mine) board = reveal(board, i, seeded(3)).board;
    }
    expect(board.state).toBe("won");
    expect(flagsLeft(board)).toBe(0);
    expect(board.cells.filter((c) => c.mine).every((c) => c.flag)).toBe(true);
  });

  it("触雷后结束，雷按离触雷处的远近依次显出", () => {
    let { board } = reveal(newBoard(9, 6, 9), 0, seeded(5));
    const mine = board.cells.findIndex((c) => c.mine);
    board = reveal(board, mine, seeded(5)).board;
    expect(board.state).toBe("lost");
    expect(board.boom).toBe(mine);
    expect(mineReveal(board)).toHaveLength(8);
    expect(reveal(board, 1, seeded(5)).opened).toEqual([]);
  });

  it("插旗的格子不能翻开，旗数够时在数字上按翻开周围", () => {
    let { board } = reveal(newBoard(9, 6, 9), 0, seeded(9));
    const i = board.cells.findIndex((c, k) => c.open && c.n > 0 && k >= 0);
    expect(i).toBeGreaterThanOrEqual(0);
    const around = neighbours(board, i);
    for (const j of around) if (board.cells[j]?.mine) board = toggleFlag(board, j);
    expect(flagsLeft(board)).toBeLessThan(9);
    expect(
      reveal(board, around.find((j) => board.cells[j]?.flag) as number, seeded(1)).opened,
    ).toEqual([]);
    const r = chord(board, i, seeded(1));
    expect(r.board.state).not.toBe("lost");
  });

  it("宽窄两档泡泡纸与扫雷网格都保持精确 3:2 比例", () => {
    for (const wide of [true, false]) {
      const b = bubbleGridSize(wide);
      const m = mineGridSize(wide);
      expect(b.cols / b.rows).toBeCloseTo(1.5, 5);
      expect(m.w / m.h).toBeCloseTo(1.5, 5);
    }
  });
});
