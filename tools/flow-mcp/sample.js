const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function initialiseWalkthrough(panel) {
  const transcript = panel.querySelector(".flow-conversation");
  const turns = [...transcript.querySelectorAll("[data-turn]")];
  const records = [...panel.querySelectorAll("[data-record]")];
  const chapters = [...panel.querySelectorAll("[data-chapter]")];
  const pod = panel.querySelector("#sample-pod");
  const toggle = panel.querySelector('[data-conversation-action="toggle"]');
  const status = panel.querySelector("[data-conversation-status]");
  const walkthrough = panel.closest(".flow-demo-walkthrough");
  const personalExample = document.getElementById("example-personal");
  const workExample = document.getElementById("example-work");
  let position = 1;
  let chapter = "plan";
  let phase = "ready";
  let timer;

  function updateControls() {
    toggle.textContent = {
      ready: "Play story",
      playing: "Pause",
      paused: "Resume",
      complete: "Replay story",
      chapter: "Play story",
      read: "Play story",
    }[phase];
    transcript.dataset.mode = phase;
    transcript.setAttribute("aria-live", phase === "playing" ? "polite" : "off");
    for (const link of chapters) {
      if (phase !== "read" && link.dataset.chapter === chapter) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    status.textContent = phase === "complete" ? "Story complete." : "";
  }

  function showRecords(turn) {
    const stage = turn.dataset.reveals;
    if (!stage) return;
    for (const record of records) {
      if (record.dataset.record === stage) record.hidden = false;
      if (record.dataset.replacedBy === stage) record.hidden = true;
    }
  }

  function revealNext() {
    const turn = turns[position++];
    const isFollowing = transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 28;
    turn.hidden = false;
    showRecords(turn);
    if (turn.dataset.chapterStart) {
      chapter = turn.dataset.chapterStart;
      updateControls();
    }
    if (!reducedMotion.matches) {
      turn.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "translateY(0)" }], 230);
    }
    if (isFollowing) transcript.scrollTop = transcript.scrollHeight;
  }

  function schedule() {
    const previous = turns[position - 1];
    const next = turns[position];
    const readingTime = Math.min(5400, previous.textContent.trim().length * 24);
    timer = setTimeout(() => {
      revealNext();
      if (position === turns.length) {
        phase = "complete";
        updateControls();
      } else {
        schedule();
      }
    }, Math.max(Number(next.dataset.delay), readingTime));
  }

  function showRange(start, end) {
    clearTimeout(timer);
    for (const record of records) record.hidden = true;
    for (const detail of pod.querySelectorAll("details[open]")) detail.open = false;
    turns.forEach((turn, index) => {
      turn.hidden = index < start || index >= end;
      if (index < end) showRecords(turn);
    });
    chapter = turns[start].dataset.chapterStart;
    transcript.scrollTop = 0;
  }

  function readAll() {
    phase = "read";
    showRange(0, turns.length);
    updateControls();
  }

  function selectChapter(id) {
    const start = turns.findIndex(turn => turn.dataset.chapterStart === id);
    if (start < 0) return;
    const next = turns.findIndex((turn, index) => index > start && turn.dataset.chapterStart);
    phase = "chapter";
    showRange(start, next < 0 ? turns.length : next);
    updateControls();
  }

  function pause() {
    if (phase !== "playing") return;
    clearTimeout(timer);
    phase = "paused";
    updateControls();
  }

  function togglePlayback() {
    if (phase === "playing") {
      pause();
      return;
    }
    if (reducedMotion.matches) {
      readAll();
      return;
    }
    if (phase !== "paused") {
      position = 1;
      showRange(0, 1);
    }
    phase = "playing";
    updateControls();
    schedule();
  }

  panel.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;

    const chapterLink = event.target.closest("[data-chapter]");
    if (chapterLink && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      selectChapter(chapterLink.dataset.chapter);
      return;
    }

    const source = event.target.closest("[data-show-record]");
    if (source) {
      const record = document.getElementById(source.hash.slice(1));
      if (record instanceof HTMLDetailsElement) {
        pause();
        pod.open = true;
        record.open = true;
      }
      return;
    }

    const action = event.target.closest("[data-conversation-action]")?.dataset.conversationAction;
    if (action === "toggle") togglePlayback();
    if (action === "read") readAll();
    if (action === "peek") {
      pause();
      pod.open = true;
    }
  });

  function selectFragment() {
    const chapterLink = chapters.find(link => link.hash === window.location.hash);
    if (!chapterLink && window.location.hash !== "#sample") return;
    personalExample.checked = true;
    walkthrough.open = true;
    if (chapterLink) selectChapter(chapterLink.dataset.chapter);
    panel.scrollIntoView();
  }

  showRange(0, 1);
  updateControls();
  panel.querySelector("[data-player-controls]").hidden = false;
  workExample.addEventListener("change", pause);
  walkthrough.addEventListener("toggle", () => {
    if (!walkthrough.open) pause();
  });
  selectFragment();
  window.addEventListener("hashchange", selectFragment);
}

function initialiseWhenMounted() {
  const panel = document.getElementById("sample");
  if (!panel) return false;
  initialiseWalkthrough(panel);
  return true;
}

if (!initialiseWhenMounted()) {
  // The shared layout briefly detaches the page content while its template loads.
  const layout = new MutationObserver(() => {
    if (initialiseWhenMounted()) layout.disconnect();
  });
  layout.observe(document.body, { childList: true, subtree: true });
}

document.addEventListener("toggle", async event => {
  const detail = event.target;
  if (!(detail instanceof HTMLDetailsElement) || !detail.open || !detail.matches("[data-sample-source]")) return;
  const preview = detail.querySelector("pre");
  if (!preview.hidden) return;

  // The download remains available if the inline preview cannot load.
  try {
    const response = await fetch(detail.querySelector("a").href);
    if (!response.ok) return;
    preview.querySelector("code").textContent = await response.text();
    preview.hidden = false;
  } catch {
    return;
  }
}, true);
