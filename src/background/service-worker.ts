chrome.runtime.onInstalled.addListener(() => {
  void chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      if (typeof tab.id !== "number" || !tab.url?.startsWith("http")) {
        continue;
      }

      void chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["src/content/page-bridge.js"],
        world: "MAIN"
      });

      void chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["src/content/content-script.js"]
      });
    }
  });
});
