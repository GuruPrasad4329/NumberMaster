// Utility to generate and check grid matches

export const generateGrid = (size = 4) => {
  const numbers = [];
  for (let i = 0; i < size * size; i++) {
    numbers.push(Math.floor(Math.random() * 9) + 1);
  }
  return numbers;
};

export const checkMatch = (grid) => {
  // Example: just check if all numbers are same
  return grid.every(num => num === grid[0]);
};
