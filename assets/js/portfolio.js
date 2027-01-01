(function () {
  var buttons = document.querySelectorAll("[data-filter]");
  var cards = document.querySelectorAll("[data-kind]");
  if (!buttons.length || !cards.length) return;

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var filter = button.getAttribute("data-filter");
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b === button ? "true" : "false");
      });
      cards.forEach(function (card) {
        var kinds = (card.getAttribute("data-kind") || "").split(/\s+/);
        card.hidden = filter !== "all" && kinds.indexOf(filter) === -1;
      });
    });
  });
})();
