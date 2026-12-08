// Deterministic CART with a fixed depth and leaf size for comparable benchmark arms.
export const treeSettings = { maxDepth: 4, minLeaf: 2 };

export function fitDecisionTree(features, labels, classification) {
  const gainByFeature = new Array(features[0].length).fill(0);
  function grow(ids, depth) {
    const counts = new Map();
    let mean = 0;
    for (const id of ids) {
      if (classification) counts.set(labels[id], (counts.get(labels[id]) ?? 0) + 1);
      else mean += labels[id] / ids.length;
    }
    const value = classification
      ? [...counts.keys()].sort().reduce((a,b) => counts.get(b) > counts.get(a) ? b : a)
      : mean;
    if (depth === treeSettings.maxDepth || ids.length < 2 * treeSettings.minLeaf || ids.every(id => labels[id] === labels[ids[0]])) return { value };

    let bestGain = 0, feature = -1, threshold;
    const squares = [...counts.values()].reduce((sum,n) => sum + n*n, 0);
    for (let f = 0; f < gainByFeature.length; f++) {
      const ordered = ids.slice().sort((a,b) => features[a][f] - features[b][f]);
      const leftCounts = new Map();
      let leftSquares = 0, rightSquares = squares, centeredSum = 0;
      for (let n = 1; n < ordered.length; n++) {
        const id = ordered[n-1], label = labels[id], remaining = ordered.length-n;
        if (classification) {
          const left = leftCounts.get(label) ?? 0;
          leftSquares += 2*left + 1;
          rightSquares -= 2*(counts.get(label)-left) - 1;
          leftCounts.set(label,left+1);
        } else centeredSum += label - mean;
        if (n < treeSettings.minLeaf || remaining < treeSettings.minLeaf || features[id][f] === features[ordered[n]][f]) continue;
        const gain = classification
          ? leftSquares/n + rightSquares/remaining - squares/ids.length
          : centeredSum**2 * (1/n + 1/remaining);
        if (gain > bestGain) {
          bestGain = gain;
          feature = f;
          threshold = features[id][f];
        }
      }
    }
    if (feature < 0) return { value };
    gainByFeature[feature] += bestGain;
    const left = [], right = [];
    for (const id of ids) (features[id][feature] <= threshold ? left : right).push(id);
    return { feature, threshold, left:grow(left,depth+1), right:grow(right,depth+1) };
  }
  const root = grow(features.map((_,i) => i),0);
  return {
    gainByFeature,
    predict(queries) {
      return queries.map(row => {
        let node = root;
        while (node.left) node = row[node.feature] <= node.threshold ? node.left : node.right;
        return node.value;
      });
    }
  };
}
