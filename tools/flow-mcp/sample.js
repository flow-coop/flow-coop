const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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

  function openFragment() {
    const id = window.location.hash.slice(1);
    const target = document.getElementById(id);
    const story = target?.closest("[data-example-story]");
    if (!story) return;
    const choice = document.getElementById("example-" + story.dataset.exampleStory);
    choice.checked = true;
    story.open = true;
    target.scrollIntoView();
  }

  openFragment();
  window.addEventListener("hashchange", openFragment);
  return true;
}

if (!initialise()) {
  const layout = new MutationObserver(() => {
    if (initialise()) layout.disconnect();
  });
  layout.observe(document.body, { childList: true, subtree: true });
}
