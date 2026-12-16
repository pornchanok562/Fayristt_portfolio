// Project page: cards marked data-wip are still in progress.
// Clicking (or Enter / Space) shows a short "coming soon" note
// instead of opening a page. The note hides again after a few seconds.
document.addEventListener("DOMContentLoaded", () => {
  const cards = document.querySelectorAll(".project-card[data-wip]");
  cards.forEach((card) => {
    let hideTimer;

    const showNote = () => {
      card.classList.add("is-showing-note");
      card.classList.remove("is-nudged");
      void card.offsetWidth; // restart the nudge animation
      card.classList.add("is-nudged");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        card.classList.remove("is-showing-note");
      }, 4500);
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
