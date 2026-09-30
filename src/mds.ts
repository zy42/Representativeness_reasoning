export interface SimilarityObservation {
  leftId: string;
  rightId: string;
  rating: number;
}

export interface MdsPoint {
  id: string;
  x: number;
  y: number;
}

export function allPairs<T>(items: readonly T[]): Array<readonly [T, T]> {
  const pairs: Array<readonly [T, T]> = [];
  for (let left = 0; left < items.length; left += 1) {
    for (let right = left + 1; right < items.length; right += 1) {
      pairs.push([items[left] as T, items[right] as T]);
    }
  }
  return pairs;
}

function identity(size: number): number[][] {
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, column) => Number(row === column)),
  );
}

function jacobiEigen(matrix: number[][]) {
  const size = matrix.length;
  const values = matrix.map((row) => [...row]);
  const vectors = identity(size);

  for (let iteration = 0; iteration < size * size * 60; iteration += 1) {
    let p = 0;
    let q = 1;
    let largest = 0;
    for (let row = 0; row < size; row += 1) {
      for (let column = row + 1; column < size; column += 1) {
        const magnitude = Math.abs(values[row]![column] as number);
        if (magnitude > largest) {
          largest = magnitude;
          p = row;
          q = column;
        }
      }
    }
    if (largest < 1e-10) break;

    const app = values[p]![p] as number;
    const aqq = values[q]![q] as number;
    const apq = values[p]![q] as number;
    const angle = 0.5 * Math.atan2(2 * apq, aqq - app);
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);

    for (let index = 0; index < size; index += 1) {
      if (index === p || index === q) continue;
      const aip = values[index]![p] as number;
      const aiq = values[index]![q] as number;
      values[index]![p] = cosine * aip - sine * aiq;
      values[p]![index] = values[index]![p] as number;
      values[index]![q] = sine * aip + cosine * aiq;
      values[q]![index] = values[index]![q] as number;
    }

    values[p]![p] = cosine * cosine * app - 2 * sine * cosine * apq + sine * sine * aqq;
    values[q]![q] = sine * sine * app + 2 * sine * cosine * apq + cosine * cosine * aqq;
    values[p]![q] = 0;
    values[q]![p] = 0;

    for (let row = 0; row < size; row += 1) {
      const vip = vectors[row]![p] as number;
      const viq = vectors[row]![q] as number;
      vectors[row]![p] = cosine * vip - sine * viq;
      vectors[row]![q] = sine * vip + cosine * viq;
    }
  }

  return {
    eigenvalues: values.map((row, index) => row[index] as number),
    eigenvectors: vectors,
  };
}

export function classicalMds(
  ids: readonly string[],
  observations: readonly SimilarityObservation[],
): MdsPoint[] {
  if (ids.length < 2) throw new RangeError('MDS requires at least two items');
  const index = new Map(ids.map((id, position) => [id, position]));
  const distances = Array.from({ length: ids.length }, () =>
    Array.from({ length: ids.length }, () => 0),
  );

  for (const observation of observations) {
    const left = index.get(observation.leftId);
    const right = index.get(observation.rightId);
    if (left === undefined || right === undefined) continue;
    const distance = (7 - Math.max(1, Math.min(7, observation.rating))) / 6;
    distances[left]![right] = distance;
    distances[right]![left] = distance;
  }

  const squared = distances.map((row) => row.map((value) => value * value));
  const rowMeans = squared.map((row) => row.reduce((sum, value) => sum + value, 0) / ids.length);
  const grandMean = rowMeans.reduce((sum, value) => sum + value, 0) / ids.length;
  const centered = squared.map((row, rowIndex) =>
    row.map(
      (value, columnIndex) =>
        -0.5 *
        (value - (rowMeans[rowIndex] as number) - (rowMeans[columnIndex] as number) + grandMean),
    ),
  );

  const { eigenvalues, eigenvectors } = jacobiEigen(centered);
  const dimensions = eigenvalues
    .map((value, position) => ({ value, position }))
    .sort((left, right) => right.value - left.value)
    .slice(0, 2);

  return ids.map((id, row) => ({
    id,
    x:
      (eigenvectors[row]![dimensions[0]!.position] as number) *
      Math.sqrt(Math.max(0, dimensions[0]!.value)),
    y:
      (eigenvectors[row]![dimensions[1]!.position] as number) *
      Math.sqrt(Math.max(0, dimensions[1]!.value)),
  }));
}
