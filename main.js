function showRuntimeError(error) {
  let panel = document.getElementById("runtime-error");
  if (!panel) {
    panel = document.createElement("pre");
    panel.id = "runtime-error";
    panel.style.cssText = "position:fixed;z-index:9999;left:12px;right:12px;top:12px;max-height:40vh;overflow:auto;padding:14px;background:#35191d;color:#ffe8e8;border:1px solid #ff7b7b;border-radius:12px;font:12px/1.45 monospace;white-space:pre-wrap;";
    document.body.appendChild(panel);
  }
  panel.textContent = "STREET EVOLUTION — ERRO DE ARRANQUE\n" + String(error?.stack || error?.message || error);
}

window.addEventListener("error", event => showRuntimeError(event.error || event.message));
window.addEventListener("unhandledrejection", event => showRuntimeError(event.reason));

try {
  await import("./game.js");
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker:", error));
    });
  }
} catch (error) {
  showRuntimeError(error);
}
