import { bundledDocs } from "./docs.js";

async function loadXmlDoc(docName, path, readText) {
  const text = await readText(docName, path);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (
    doc.documentElement?.localName === "parsererror" ||
    doc.getElementsByTagName("parsererror").length > 0
  ) {
    throw new Error(`Bundled document '${docName}' is not valid XML.`);
  }
  return doc;
}

export async function loadBundledDocs(shell, readText) {
  const entries = await Promise.all(
    Object.entries(bundledDocs).map(async ([docName, path]) => [
      docName,
      await loadXmlDoc(docName, path, readText),
    ]),
  );
  shell.docs = { ...Object.fromEntries(entries), ...shell.docs };
}
