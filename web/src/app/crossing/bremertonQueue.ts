// The first two riders turn into the gate. Friends farther back
// turn across the aisle without obstructing the waterside rail.
export const bremertonQueue = [
  [-15.35, -20.21, Math.PI],
  [-15.31, -19.02, 2.81],
  [-14.72, -17.88, 2.31],
  [-13.27, -18.93, 1.22],
  [-11.83, -17.61, 1.76],
  [-11.11, -17.13, 2.41],
  [-9.26, -19.02, 1.24],
  [-7.41, -18.16, 1.69],
  [-5.35, -17.04, -2.55],
  [-4.87, -17.81, 0.52],
  [-2.39, -18.97, 1.39],
  [-1.62, -18.32, 0.84],
  [1.67, -19.36, -0.12],
  [4.02, -17.24, -2.06],
  [4.91, -17.94, 1.13],
] as const;

export const queueScale = (index: number) =>
  0.96 + 0.092 * Math.sin(index * 4.2);

// Waterfront promenade from the end of the covered pier toward the plaza.
// Follow the inner shoulder of the path, clear of the mapped street.
export const promenadePoint = (u: number, offset: number) => {
  const v = offset - 1.8;
  return [25 + (u + v) * Math.SQRT1_2, -66.5 + (v - u) * Math.SQRT1_2] as const;
};

export const arrivals = [
  [34.2, 0.7, -2.52, 1.02, 0x2e4556],
  [35, -0.32, -1.99, 0.94, 0xae5038],
  [40.1, 0.04, -2.37, 1.06, 0x36423c],
  [53.7, -0.74, 0.84, 0.96, 0xc68e43],
] as const;
