export type ShortPointFlag = {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  hasValue: boolean;
};

export type FeatureFlagsResponse =
  | {
      ok: true;
      flags: ShortPointFlag[];
    }
  | {
      ok: false;
      error: string;
    };

export type FeatureFlagsRequest =
  | {
      type: "FEATURE_FLAGS_LIST";
    }
  | {
      type: "FEATURE_FLAGS_SET";
      key: string;
      value: boolean;
    }
  | {
      type: "FEATURE_FLAGS_REMOVE";
      key: string;
    };

async function getActiveTabId(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (typeof tab?.id !== "number") {
    throw new Error("No active tab is available.");
  }

  return tab.id;
}

async function sendFeatureFlagRequest(request: FeatureFlagsRequest): Promise<FeatureFlagsResponse> {
  const tabId = await getActiveTabId();
  const response = await chrome.tabs.sendMessage(tabId, request);

  if (!response || typeof response !== "object") {
    return { ok: false, error: "The active page did not return feature flags." };
  }

  return response as FeatureFlagsResponse;
}

export async function getFlags(): Promise<ShortPointFlag[]> {
  const response = await sendFeatureFlagRequest({ type: "FEATURE_FLAGS_LIST" });

  if (!response.ok) {
    throw new Error(response.error);
  }

  return response.flags;
}

export async function setFlag(key: string, value: boolean): Promise<ShortPointFlag[]> {
  const response = await sendFeatureFlagRequest({ type: "FEATURE_FLAGS_SET", key, value });

  if (!response.ok) {
    throw new Error(response.error);
  }

  return response.flags;
}

export async function removeFlag(key: string): Promise<ShortPointFlag[]> {
  const response = await sendFeatureFlagRequest({ type: "FEATURE_FLAGS_REMOVE", key });

  if (!response.ok) {
    throw new Error(response.error);
  }

  return response.flags;
}
