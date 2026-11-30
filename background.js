'use strict';

// ClipNote 后台 Service Worker。
// 作用：让点击工具栏图标时打开侧边栏，并让侧边栏在不同网页之间保持可用。

chrome.runtime.onInstalled.addListener(() => {
  // Chrome 114+ 可显式声明“点击图标打开侧边栏”的行为。
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch(() => {});
  }
});

// Chrome 116+ 的显式打开方式（也用于 setPanelBehavior 不可用时）：
// 点击图标时手动打开当前窗口的侧边栏。
chrome.action.onClicked.addListener((tab) => {
  if (chrome.sidePanel && chrome.sidePanel.open) {
    chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  }
});
