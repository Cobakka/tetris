function orientPoints(pieceType, rotation) {
  let results = [];
  switch (pieceType) {
    case 0:
      switch (rotation) {
        case 0:
          results = [
            [-2, 0],
            [1, 0],
            [0, 0],
            [1, 0],
          ];

          break;
        case 1:
          results = [
            [0, -1],
            [0, 0],
            [0, 1],
            [0, 2],
          ];

          break;
        case 2:
          results = [
            [-2, 1],
            [-1, 1],
            [0, 1],
            [1, 1],
          ];

          break;
        case 3:
          results = [
            [-1, -1],
            [-1, 0],
            [-1, 1],
            [-1, 2],
          ];
        break;
      }
    break;
  }
  return results;
}
