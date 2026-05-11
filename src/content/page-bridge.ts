type FlagsInterface = {
  label: string;
  description: string;
  get: <D = boolean>(defaultValue?: D | undefined) => boolean | D;
  remove: () => void;
  has: () => boolean;
  set: (value: boolean, expire?: Date | undefined) => void;
};

type ShortPointFeatureFlags = {
  get: () => unknown;
};

type SerializableFlag = {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  hasValue: boolean;
};

type BridgeRequest =
  | {
      requestId: string;
      source: "feature-flag-manager:content";
      type: "FEATURE_FLAGS_LIST";
    }
  | {
      requestId: string;
      source: "feature-flag-manager:content";
      type: "FEATURE_FLAGS_SET";
      key: string;
      value: boolean;
    }
  | {
      requestId: string;
      source: "feature-flag-manager:content";
      type: "FEATURE_FLAGS_REMOVE";
      key: string;
    };

declare global {
  interface Window {
    shortPointExposeFeatureFlags: boolean;
    shortpointFeatureFlags?: ShortPointFeatureFlags;
    featureFlagManagerBridgeReady?: boolean;
  }
}

window.shortPointExposeFeatureFlags = true;

if (!window.featureFlagManagerBridgeReady) {
  window.featureFlagManagerBridgeReady = true;

  window.addEventListener("message", (event: MessageEvent<BridgeRequest>) => {
    if (event.source !== window || event.data?.source !== "feature-flag-manager:content") {
      return;
    }

    try {
      const entries = getFlagEntries();

      if (event.data.type === "FEATURE_FLAGS_SET") {
        getFlagByKey(entries, event.data.key).set(event.data.value);
      }

      if (event.data.type === "FEATURE_FLAGS_REMOVE") {
        getFlagByKey(entries, event.data.key).remove();
      }

      postSuccess(event.data.requestId, serializeFlags(getFlagEntries()));
    } catch (error) {
      postError(event.data.requestId, error);
    }
  });
}

function getFlagEntries(): Array<[string, FlagsInterface]> {
  const featureFlags = window.shortpointFeatureFlags;

  if (typeof featureFlags?.get !== "function") {
    throw new Error("shortpointFeatureFlags.get() is not available.");
  }

  const rawFlags = featureFlags.get();

  if (rawFlags instanceof Map) {
    const entries = Array.from(rawFlags.entries()).map(([key, value]) => [String(key), value] as [
      string,
      unknown
    ]);

    return entries.filter(isFlagEntry);
  }

  if (Array.isArray(rawFlags)) {
    const entries = rawFlags.map(
      (flag, index): [string, unknown] => [getKeyFromFlag(flag, index), flag]
    );

    return entries.filter(isFlagEntry);
  }

  if (rawFlags && typeof rawFlags === "object") {
    return Object.entries(rawFlags).filter(isFlagEntry);
  }

  return [];
}

function serializeFlags(entries: Array<[string, FlagsInterface]>): SerializableFlag[] {
  return entries.map(([key, flag]) => ({
    key,
    label: flag.label,
    description: flag.description,
    enabled: Boolean(flag.get(false)),
    hasValue: flag.has()
  }));
}

function getFlagByKey(entries: Array<[string, FlagsInterface]>, key: string): FlagsInterface {
  const entry = entries.find(([entryKey]) => entryKey === key);

  if (!entry) {
    throw new Error(`Feature flag "${key}" was not found.`);
  }

  return entry[1];
}

function isFlagEntry(entry: [string, unknown]): entry is [string, FlagsInterface] {
  const [, value] = entry;

  if (!value || typeof value !== "object") {
    return false;
  }

  const possibleFlag = value as Partial<FlagsInterface>;

  return (
    typeof possibleFlag.label === "string" &&
    typeof possibleFlag.description === "string" &&
    typeof possibleFlag.get === "function" &&
    typeof possibleFlag.set === "function" &&
    typeof possibleFlag.remove === "function" &&
    typeof possibleFlag.has === "function"
  );
}

function getKeyFromFlag(flag: unknown, index: number): string {
  if (flag && typeof flag === "object") {
    if ("key" in flag && typeof flag.key === "string") {
      return flag.key;
    }

    if ("name" in flag && typeof flag.name === "string") {
      return flag.name;
    }

    if ("label" in flag && typeof flag.label === "string") {
      return flag.label;
    }
  }

  return `flag-${index + 1}`;
}

function postSuccess(requestId: string, flags: SerializableFlag[]) {
  window.postMessage(
    {
      requestId,
      source: "feature-flag-manager:page",
      ok: true,
      flags
    },
    "*"
  );
}

function postError(requestId: string, error: unknown) {
  window.postMessage(
    {
      requestId,
      source: "feature-flag-manager:page",
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error"
    },
    "*"
  );
}

export {};
