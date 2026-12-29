const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let player;

function createConversation(panel) {
  const transcript = panel.querySelector(".flow-conversation");
  const turns = [...transcript.querySelectorAll("[data-turn]")];
  const records = [...panel.querySelectorAll("[data-record]")];
  const pod = panel.querySelector("#sample-pod");
  const toggle = panel.querySelector('[data-conversation-action="toggle"]');
  const read = panel.querySelector('[data-conversation-action="read"]');
  const peek = panel.querySelector('[data-conversation-action="peek"]');
  const status = panel.querySelector("[data-conversation-status]");
  let position = 1;
  let phase = "ready";
  let timer;

  function updateControls() {
    toggle.textContent = { ready: "Play", playing: "Pause", paused: "Resume", complete: "Replay" }[phase];
    read.hidden = phase === "complete";
    peek.hidden = phase !== "complete";
    status.textContent = phase === "complete" ? "Conversation complete." : "";
  }

  function reveal(animate) {
    const turn = turns[position++];
    const isFollowing = transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 28;
    turn.hidden = false;
    for (const record of records) {
      if (record.dataset.record === turn.dataset.reveals) record.hidden = false;
      if (turn.dataset.reveals && record.dataset.replacedBy === turn.dataset.reveals) record.hidden = true;
    }
    if (animate && !reducedMotion.matches) {
      turn.animate([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "translateY(0)" }], 230);
    }
    if (isFollowing) transcript.scrollTop = transcript.scrollHeight;
  }

  function finish() {
    phase = "complete";
    updateControls();
  }

  function schedule() {
    timer = setTimeout(() => {
      reveal(true);
      if (position === turns.length) finish();
      else schedule();
    }, Number(turns[position].dataset.delay));
  }

  function reset() {
    position = 1;
    phase = "ready";
    for (const turn of turns.slice(1)) turn.hidden = true;
    for (const record of records) record.hidden = true;
    for (const detail of pod.querySelectorAll("details[open]")) detail.open = false;
    pod.open = false;
    transcript.scrollTop = 0;
  }

  function readAll() {
    clearTimeout(timer);
    while (position < turns.length) reveal(false);
    transcript.scrollTop = 0;
    finish();
    transcript.focus({ preventScroll: true });
  }

  function play() {
    if (phase === "playing") return;
    if (phase === "complete") reset();
    if (reducedMotion.matches) {
      readAll();
      return;
    }
    phase = "playing";
    updateControls();
    schedule();
  }

  function pause() {
    if (phase !== "playing") return;
    clearTimeout(timer);
    phase = "paused";
    updateControls();
  }

  return {
    play,
    pause,
    read: readAll,
    toggle() {
      if (phase === "playing") {
        pause();
      } else {
        play();
      }
    },
    peek() {
      pod.open = true;
      if (phase === "complete") panel.querySelector("#sample-itinerary").open = true;
    },
  };
}

document.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const panel = document.getElementById("sample");
  if (!panel) return;

  const source = event.target.closest("[data-show-record]");
  if (source && panel.contains(source)) {
    const record = document.getElementById(source.hash.slice(1));
    if (record instanceof HTMLDetailsElement) {
      player?.pause();
      panel.querySelector("#sample-pod").open = true;
      record.open = true;
    }
    return;
  }

  const action = event.target.closest("[data-conversation-action]")?.dataset.conversationAction;
  if (!action) return;
  player ??= createConversation(panel);
  if (Object.hasOwn(player, action)) player[action]();
});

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
