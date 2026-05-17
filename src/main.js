(function () {
  const body = document.body;
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = body.classList.toggle("nav-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        body.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  document.querySelectorAll("[data-location-select]").forEach((select) => {
    select.addEventListener("change", () => {
      if (select.value) window.location.href = select.value;
    });
  });

  const modal = document.querySelector("#lead-modal");
  const firstModalInput = modal ? modal.querySelector("input, select, textarea, button") : null;

  function openModal() {
    if (!modal) return;
    modal.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
    if (firstModalInput) firstModalInput.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.setAttribute("aria-hidden", "true");
    body.style.overflow = "";
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(".pop-opt, [data-open-lead]");
    if (trigger) {
      event.preventDefault();
      openModal();
      return;
    }

    if (event.target.matches("[data-close-modal]") || event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  document.querySelectorAll(".centered-countdown").forEach((node) => {
    let seconds = 600;
    const update = () => {
      const min = Math.floor(seconds / 60);
      const sec = String(seconds % 60).padStart(2, "0");
      node.textContent = `${min}:${sec}`;
      seconds = Math.max(0, seconds - 1);
    };
    update();
    window.setInterval(update, 1000);
  });

  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const message =
        form.querySelector(".mm-form-submission-message") ||
        form.querySelector(".form-message") ||
        document.createElement("div");

      if (!message.parentNode) {
        message.className = "form-message";
        form.prepend(message);
      }

      message.style.display = "block";
      message.textContent =
        "Thank you. Evolution Martial Arts will follow up with program and schedule information.";
      form.reset();
    });
  });
})();
