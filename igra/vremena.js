// Vremena za Classic Chess i Nation War: [sekunde za cijelu partiju, dodatak u sekundama po potezu].
export const VREMENA = {
  Bullet: [[60, 0], [60, 1], [120, 1], [30, 0], [20, 1]],
  Blitz: [[180, 0], [180, 2], [300, 0], [300, 3]],
  Rapid: [[600, 0], [600, 5], [900, 10], [1200, 0], [1800, 0], [3600, 0]],
};
export const ZADANO_VRIJEME = VREMENA.Blitz[3];
