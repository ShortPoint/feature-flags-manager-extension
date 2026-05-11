type ExtensionRequest =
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

type BridgeRequest = ExtensionRequest & {
  requestId: string;
  source: "feature-flag-manager:content";
};

type BridgeResponse = {
  requestId: string;
  source: "feature-flag-manager:page";
  ok: boolean;
  flags?: unknown[];
  error?: string;
};

const pendingRequests = new Map<
  string,
  {
    resolve: (response: BridgeResponse) => void;
    timeoutId: number;
  }
>();

window.addEventListener("message", (event: MessageEvent<BridgeResponse>) => {
  if (event.source !== window || event.data?.source !== "feature-flag-manager:page") {
    return;
  }

  const pendingRequest = pendingRequests.get(event.data.requestId);

  if (!pendingRequest) {
    return;
  }

  window.clearTimeout(pendingRequest.timeoutId);
  pendingRequests.delete(event.data.requestId);
  pendingRequest.resolve(event.data);
});

chrome.runtime.onMessage.addListener((message: ExtensionRequest, _sender, sendResponse) => {
  if (!message?.type?.startsWith("FEATURE_FLAGS_")) {
    return false;
  }

  sendBridgeRequest(message)
    .then((response) => {
      sendResponse(
        response.ok
          ? { ok: true, flags: response.flags ?? [] }
          : { ok: false, error: response.error ?? "Unable to read feature flags." }
      );
    })
    .catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : "Unknown error";
      sendResponse({ ok: false, error: detail });
    });

  return true;
});

function sendBridgeRequest(message: ExtensionRequest): Promise<BridgeResponse> {
  const requestId = crypto.randomUUID();
  const bridgeRequest: BridgeRequest = {
    ...message,
    requestId,
    source: "feature-flag-manager:content"
  };

  return new Promise((resolve) => {
    const timeoutId = window.setTimeout(() => {
      pendingRequests.delete(requestId);
      resolve({
        requestId,
        source: "feature-flag-manager:page",
        ok: false,
        error: "shortpointFeatureFlags is not available on this page."
      });
    }, 2000);

    pendingRequests.set(requestId, { resolve, timeoutId });
    window.postMessage(bridgeRequest, "*");
  });
}
