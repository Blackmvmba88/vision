function normalizeObjectLabel(item) {
  const candidates = typeof item === "string"
    ? [item]
    : item && typeof item === "object"
      ? [item.alias, item.label, item.className, item.name]
      : [];
  return candidates.find(value => typeof value === "string" && value.trim())?.trim() ?? "unknown";
}

function normalizeObjectConfidence(item) {
  if (!item || typeof item !== "object") return null;
  const confidence = item.confidence ?? item.score ?? item.probability;
  return typeof confidence === "number" && Number.isFinite(confidence) && confidence >= 0 && confidence <= 1
    ? confidence : null;
}

function snapshotObjects(snapshot) {
  return Array.isArray(snapshot?.objects) ? snapshot.objects : [];
}

export function deriveInventoryFromSnapshot(snapshot) {
  const grouped = new Map();

  for (const item of snapshotObjects(snapshot)) {
    const label = normalizeObjectLabel(item);
    const confidence = normalizeObjectConfidence(item);
    const current = grouped.get(label) ?? {
      label,
      count: 0,
      maxConfidence: null,
      avgConfidence: null,
      confidenceSum: 0,
      confidenceSamples: 0,
    };

    current.count += 1;

    if (typeof confidence === "number") {
      current.maxConfidence = Math.max(current.maxConfidence ?? confidence, confidence);
      current.confidenceSum += confidence;
      current.confidenceSamples += 1;
      current.avgConfidence = Number((current.confidenceSum / current.confidenceSamples).toFixed(4));
    }

    grouped.set(label, current);
  }

  return [...grouped.values()]
    .map(({ confidenceSum, confidenceSamples, ...item }) => item)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function createInventoryPayload(snapshot) {
  return {
    zone: snapshot?.zone ?? "default",
    session: snapshot?.session ?? "local-session",
    snapshotId: snapshot?.id ?? null,
    createdAt: snapshot?.createdAt ?? null,
    count: snapshotObjects(snapshot).length,
    objects: deriveInventoryFromSnapshot(snapshot),
  };
}
