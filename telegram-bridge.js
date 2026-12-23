/* Telegram-only presentation bridge. Gameplay stays in the Construct 2 runtime. */
(function () {
  "use strict";

  var app = window.Telegram && window.Telegram.WebApp;
  if (!app || !app.initData) return; // Normal browser previews remain playable.

  function updateInsets() {
    var inset = app.contentSafeAreaInset || app.safeAreaInset || {};
    var root = document.documentElement;
    ["top", "right", "bottom", "left"].forEach(function (side) {
      var value = Number(inset[side]);
      root.style.setProperty("--game-inset-" + side,
        (isFinite(value) && value > 0 ? value : 0) + "px");
    });
    window.dispatchEvent(new Event("gameviewportchange"));
  }

  try {
    app.ready();
    app.expand();
    if (app.setBackgroundColor) app.setBackgroundColor("#000000");
    if (app.setHeaderColor) app.setHeaderColor("#000000");
    if (app.disableVerticalSwipes) app.disableVerticalSwipes();
    if (app.onEvent) {
      app.onEvent("viewportChanged", updateInsets);
      app.onEvent("safeAreaChanged", updateInsets);
      app.onEvent("contentSafeAreaChanged", updateInsets);
    }
    updateInsets();
  } catch (error) {
    console.warn("Telegram presentation setup failed:", error);
  }
}());
