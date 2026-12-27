import { expect, test } from "vitest";
import { placeLabel } from "./labelPlacement";

const base = {
  others: [],
  planetRadius: 26,
  width: 200,
  height: 40,
  gap: 52,
  bounds: { x: 540, y: 396 },
};

test("sin vecinos sale hacia fuera", () => {
  expect(placeLabel({ ...base, planet: { x: 0, y: 100 } })).toEqual({ x: 0, y: 172, side: "bottom" });
  expect(placeLabel({ ...base, planet: { x: 0, y: -100 } })).toEqual({ x: 0, y: -172, side: "top" });
});

test("se aparta del vecino que taparía: otro lado, alineada a un extremo o al costado", () => {
  const planet = { x: 0, y: 100 };
  const below = { x: 20, y: 180 };
  const above = { x: -60, y: 20 };
  expect(placeLabel({ ...base, planet, others: [below] }).side).toBe("top");
  expect(placeLabel({ ...base, planet, others: [below, above] }).side).toBe("top-right");
  const row = [-160, -80, 0, 80, 160].flatMap((x) => [{ x, y: 20 }, { x, y: 180 }]);
  expect(placeLabel({ ...base, planet, others: row }).side).toBe("right");
});

test("conserva su lado mientras no tape a nadie", () => {
  const planet = { x: 0, y: 100 };
  expect(placeLabel({ ...base, planet, current: "top" }).side).toBe("top");
  expect(placeLabel({ ...base, planet, current: "top", others: [{ x: 0, y: 20 }] }).side).toBe(
    "bottom",
  );
});

test("nunca se sale del mapa", () => {
  expect(placeLabel({ ...base, planet: { x: 480, y: 0 } }).x).toBe(440);
  expect(placeLabel({ ...base, planet: { x: 0, y: 336 } }).side).toBe("top");
});
