import assert from "node:assert/strict";
import { test } from "node:test";
import { bundledDocs } from "../docs.js";
import { loadBundledDocs } from "../docs-loader.js";

class TestDOMParser {
  constructor() {
    this.rootName = "SCL";
  }

  parseFromString() {
    return {
      documentElement: { localName: this.rootName },
      getElementsByTagName: () => [],
    };
  }
}

function replaceGlobal(name, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value,
    writable: true,
  });
  return () => {
    if (previous) {
      Object.defineProperty(globalThis, name, previous);
    } else {
      delete globalThis[name];
    }
  };
}

test("loads listed docs while preserving existing documents", async (t) => {
  const requests = [];
  bundledDocs["custom.xml"] = "custom/example.xml";
  const restoreParser = replaceGlobal("DOMParser", TestDOMParser);
  t.after(() => {
    delete bundledDocs["custom.xml"];
    restoreParser();
  });

  const existingDoc = { existing: true };
  const shell = {
    docs: {
      "2003/SCL.xsd": existingDoc,
      "sample.scd": { sample: true },
    },
  };

  await loadBundledDocs(shell, async (name, path) => {
    requests.push([name, path]);
    return "<SCL/>";
  });

  const expectedRequests = Object.entries(bundledDocs);
  assert.deepEqual(requests.sort(), expectedRequests.sort());
  assert.equal(shell.docs["2003/SCL.xsd"], existingDoc);
  assert.equal(shell.docs["sample.scd"].sample, true);
  assert.equal(
    shell.docs["IEC_61850-7-2_2007A3.nsd"].documentElement.localName,
    "SCL",
  );
  assert.equal(shell.docs["custom.xml"].documentElement.localName, "SCL");
});

test("preserves documents added while bundled docs are loading", async (t) => {
  let release;
  let markStarted;
  const pendingResponse = new Promise((resolve) => {
    release = resolve;
  });
  const started = new Promise((resolve) => {
    markStarted = resolve;
  });
  const readText = () => {
    markStarted();
    return pendingResponse;
  };
  const restoreParser = replaceGlobal("DOMParser", TestDOMParser);
  t.after(restoreParser);

  const shell = { docs: {} };
  const loading = loadBundledDocs(shell, readText);
  await started;
  const openedDoc = { opened: true };
  shell.docs = { "2003/SCL.xsd": openedDoc };
  release("<SCL/>");

  await loading;
  assert.equal(shell.docs["2003/SCL.xsd"], openedDoc);
});

test("does not update docs if a document read fails", async () => {
  const readText = async (name) => {
    if (name === "2003/SCL.xsd") {
      throw new Error(`Could not read ${name}`);
    }
    return "<SCL/>";
  };

  const originalDocs = { "sample.scd": { sample: true } };
  const shell = { docs: originalDocs };

  await assert.rejects(loadBundledDocs(shell, readText), /2003\/SCL\.xsd/);
  assert.equal(shell.docs, originalDocs);
});

test("does not update docs if a document contains invalid XML", async (t) => {
  const readText = async (name) =>
    name === "2007B4/SCL.xsd" ? "invalid XML" : "<SCL/>";
  const restoreParser = replaceGlobal(
    "DOMParser",
    class extends TestDOMParser {
      parseFromString(text) {
        this.rootName = text === "invalid XML" ? "parsererror" : "SCL";
        return super.parseFromString(text);
      }
    },
  );
  t.after(restoreParser);

  const originalDocs = { "sample.scd": { sample: true } };
  const shell = { docs: originalDocs };

  await assert.rejects(
    loadBundledDocs(shell, readText),
    /2007B4\/SCL\.xsd.*not valid XML/,
  );
  assert.equal(shell.docs, originalDocs);
});
