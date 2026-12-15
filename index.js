import "@webcomponents/scoped-custom-element-registry";
import "@omicronenergy/oscd-shell/oscd-shell.js";
import { loadPlugins } from "./plugins.js";
import { loadBundledDocs } from "./docs-loader.js";

// Scoped elements can use different classes for the same tag, but the registry
// polyfill shares form association across scopes and fixes it at first registration.
// Reserve this tag so an older, non-form-associated Ace editor cannot prevent a
// newer form-associated version from using ElementInternals.
window.CustomElementRegistryPolyfill.formAssociated.add("oscd-ace-editor");

const _customElementsDefine = window.customElements.define;
window.customElements.define = (name, cl, conf) => {
  if (!customElements.get(name)) {
    try {
      _customElementsDefine.call(window.customElements, name, cl, conf);
    } catch (e) {
      console.warn(e);
    }
  }
};

const oscdShell = document.querySelector("oscd-shell");

const params = new URL(document.location).searchParams;
for (const [name, value] of params) {
  oscdShell.setAttribute(name, value);
}

const isElectron = !!window?.electronAPI;

// Browser documents can be fetched directly; Electron loads from file://, so
// its main process reads the fixed list and passes text through the preload bridge.
async function createBundledDocTextReader() {
  if (isElectron) {
    if (typeof window.electronAPI.readBundledDocTexts !== "function") {
      throw new Error("Electron preload does not expose bundled documents.");
    }

    const texts = await window.electronAPI.readBundledDocTexts();
    if (
      typeof texts !== "object" ||
      texts === null ||
      Array.isArray(texts) ||
      !Object.values(texts).every((text) => typeof text === "string")
    ) {
      throw new Error("Electron returned invalid bundled documents.");
    }
    return (docName) => {
      if (!Object.hasOwn(texts, docName)) {
        throw new Error(
          `Electron did not return bundled document '${docName}'.`,
        );
      }
      return texts[docName];
    };
  }

  return async (_docName, path) => {
    const url = `./resources/docs/${path}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Could not load bundled document '${url}' (${response.status}).`,
      );
    }
    return response.text();
  };
}

if (isElectron) {
  window.electronAPI.onFileOpen(async (fileName, filePath) => {
    try {
      const text = await window.electronAPI.readFile(filePath);
      const doc = new DOMParser().parseFromString(text, "application/xml");
      const openScd = document.querySelector("oscd-shell");
      openScd.dispatchEvent(
        new CustomEvent("oscd-open", {
          bubbles: true,
          composed: true,
          detail: { doc, docName: fileName },
        }),
      );
    } catch (err) {
      console.error("Error reading file:", err);
    }
  });

  window.electronAPI.onZoom((direction) => {
    window.electronAPI.zoom(direction);
  });

  document.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey) {
        event.preventDefault();
        // Send zoom event to preload script via window.postMessage
        window.postMessage(
          {
            type: "zoom",
            direction: event.deltaY < 0 ? "in" : "out",
          },
          "*",
        );
      }
    },
    { passive: false },
  );
}

try {
  await loadPlugins(oscdShell);
  // Give the browser a chance to paint between frames before loading documents.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      void createBundledDocTextReader()
        .then((readText) => loadBundledDocs(oscdShell, readText))
        .catch((error) => {
          console.error("Error loading bundled documents:", error);
        });
    }),
  );
  if (isElectron) {
    window.electronAPI.ready();
  }
} catch (err) {
  console.error("Error loading plugins:", err);
}
