// Project page: cards marked data-wip are still in progress.
// Clicking (or Enter / Space) pauses the cover clip and shows
// "Still in the works." over it for a moment, then hides the text
// and plays the clip again.
document.addEventListener("DOMContentLoaded", () => {
  const SHOW_MS = 2200;
  const cards = document.querySelectorAll(".project-card[data-wip]");

  cards.forEach((card) => {
    const video = card.querySelector(".project-cover video");
    let hideTimer;

    const showNote = () => {
      if (video) video.pause();
      card.classList.add("is-showing-note");
      card.classList.remove("is-nudged");
      void card.offsetWidth; // restart the nudge animation
      card.classList.add("is-nudged");

      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        card.classList.remove("is-showing-note");
        if (video) {
          const playing = video.play();
          if (playing && playing.catch) playing.catch(() => {});
        }
      }, SHOW_MS);
    };

    card.addEventListener("click", showNote);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showNote();
      }
    });
    card.addEventListener("animationend", () => {
      card.classList.remove("is-nudged");
    });
  });
});
