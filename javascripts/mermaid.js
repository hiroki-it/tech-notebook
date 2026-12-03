let mermaidInitialized = false;

document$.subscribe(async () => {
  if (!mermaidInitialized) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "default",
    });
    mermaidInitialized = true;
  }

  await mermaid.run({querySelector: ".mermaid"});
});
