const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function addRecordPreview(link) {
  const filename = link.textContent;
  const preview = document.createElement("details");
  const summary = document.createElement("summary");
  const source = document.createElement("pre");
  const code = document.createElement("code");
  const status = document.createElement("p");
  let loading = false;
  let loaded = false;

  summary.textContent = filename;
  source.append(code);
  source.tabIndex = 0;
  source.setAttribute("aria-label", `Contents of ${filename}`);
  source.hidden = true;
  status.setAttribute("role", "status");
  link.textContent = "Open file";
  link.setAttribute("aria-label", `Open ${filename}`);
  link.replaceWith(preview);
  preview.append(summary, status, source, link);

  preview.addEventListener("toggle", async () => {
    if (!preview.open || loading || loaded) return;
    loading = true;
    status.hidden = false;
    status.textContent = "Loading file…";
    try {
      const response = await fetch(link.href, { mode: "same-origin" });
      if (!response.ok) throw new Error(`File request failed: ${response.status}`);
      code.textContent = await response.text();
      status.hidden = true;
      source.hidden = false;
      loaded = true;
    } catch {
      status.textContent = "Couldn’t load the preview. Open the file directly or reopen this preview to retry.";
    } finally {
      loading = false;
    }
  });
}

function initialiseRecordPreviews(picker) {
  for (const link of picker.querySelectorAll(".flow-demo-record-list a")) {
    if (new URL(link.href).origin === window.location.origin) addRecordPreview(link);
  }

  const visited = new WeakSet();
  function openFirstRecord() {
    const example = picker.querySelector(".flow-example-grid > input:checked + label + .flow-example-panel");
    const step = example?.querySelector(".flow-demo-grid > input:checked + label + .flow-demo-state");
    if (!step || visited.has(step)) return;
    visited.add(step);
    const first = step.querySelector(".flow-demo-record-list details");
    if (first) first.open = true;
  }

  picker.addEventListener("change", openFirstRecord);
  return openFirstRecord;
}

function initialiseStory(story) {
  const list = story.querySelector(".flow-conversation");
  const turns = [...list.children];
  const controls = story.querySelector("[data-story-controls]");
  const play = story.querySelector("[data-story-play]");
  let next = 0;
  let mode = "read";
  let timer;

  function setMode(value) {
    mode = value;
    list.dataset.mode = value;
    list.setAttribute("aria-live", value === "playing" ? "polite" : "off");
    play.textContent = {
      read: "Play conversation",
      playing: "Pause",
      paused: "Resume",
      complete: "Replay conversation",
    }[value];
  }

  function showNext() {
    turns[next++].hidden = false;
    list.scrollTop = list.scrollHeight;
    if (next === turns.length) {
      setMode("complete");
      return;
    }
    const delay = Math.min(7000, Math.max(1300, turns[next - 1].textContent.trim().length * 23));
    timer = setTimeout(showNext, delay);
  }

  function readAll() {
    clearTimeout(timer);
    for (const turn of turns) turn.hidden = false;
    list.scrollTop = 0;
    setMode("read");
  }

  function pause() {
    if (mode === "playing") {
      clearTimeout(timer);
      setMode("paused");
    }
  }

  play.addEventListener("click", () => {
    if (mode === "playing") {
      pause();
    } else if (reducedMotion.matches) {
      readAll();
    } else {
      if (mode !== "paused") {
        next = 0;
        for (const turn of turns) turn.hidden = true;
        list.scrollTop = 0;
      }
      setMode("playing");
      showNext();
    }
  });
  story.querySelector("[data-story-read]").addEventListener("click", readAll);
  story.addEventListener("toggle", () => { if (!story.open) pause(); });
  story.closest(".flow-example-picker").addEventListener("change", event => {
    if (event.target.name === "flow-demo-example") pause();
  });
  controls.hidden = false;
}

function initialise() {
  const stories = document.querySelectorAll("[data-example-story]");
  if (!stories.length) return false;
  for (const story of stories) initialiseStory(story);
  const picker = stories[0].closest(".flow-example-picker");
  const openFirstRecord = initialiseRecordPreviews(picker);

  function openFragment() {
    const id = window.location.hash.slice(1);
    const target = document.getElementById(id);
    const story = target?.closest("[data-example-story]");
    if (!story) return;
    const choice = document.getElementById("example-" + story.dataset.exampleStory);
    choice.checked = true;
    openFirstRecord();
    story.open = true;
    target.scrollIntoView();
  }

  openFragment();
  openFirstRecord();
  window.addEventListener("hashchange", openFragment);
  return true;
}

if (!initialise()) {
  const layout = new MutationObserver(() => {
    if (initialise()) layout.disconnect();
  });
  layout.observe(document.body, { childList: true, subtree: true });
}
