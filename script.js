(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- letreiro ---------- */
  var words = ["Moda", "Barbearia", "Estética", "Celulares", "Pet shop", "Doceria", "Papelaria", "Loja de bairro"];
  var track = document.getElementById("tickerTrack");
  var chunk = words.map(function (w) {
    return "<span>" + w + ' <svg aria-hidden="true"><use href="#bolt"/></svg></span>';
  }).join("");
  track.innerHTML = chunk + chunk;

  /* ---------- header: some descendo, volta subindo ---------- */
  var header = document.getElementById("header");
  var lastY = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 24);
    if (y > 420 && y > lastY + 6) header.classList.add("hidden");
    else if (y < lastY - 6) header.classList.remove("hidden");
    lastY = y;
  }, { passive: true });

  /* ---------- entrada seletiva ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.14 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- celular do hero: inclinação 3D discreta seguindo o mouse ---------- */
  var phoneTilt = document.getElementById("phoneTilt");
  if (phoneTilt && !reduced && window.matchMedia("(pointer: fine)").matches) {
    var tiltFrame = null;
    phoneTilt.addEventListener("mousemove", function (e) {
      if (tiltFrame) return;
      tiltFrame = requestAnimationFrame(function () {
        tiltFrame = null;
        var r = phoneTilt.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width) * 2 - 1;   /* -1 a 1 */
        var y = ((e.clientY - r.top) / r.height) * 2 - 1;
        phoneTilt.style.setProperty("--tilt-y", (x * 6).toFixed(2) + "deg");
        phoneTilt.style.setProperty("--tilt-x", (y * -5).toFixed(2) + "deg");
      });
    });
    phoneTilt.addEventListener("mouseleave", function () {
      phoneTilt.style.setProperty("--tilt-y", "0deg");
      phoneTilt.style.setProperty("--tilt-x", "0deg");
    });
  }

  /* ---------- conversa simulada do hero (loop suave) ---------- */
  var chatScreen = document.getElementById("chatScreen");
  if (chatScreen && !reduced) {
    var msgs = Array.prototype.slice.call(chatScreen.querySelectorAll("[data-msg]"));
    var delays = [350, 950, 1750, 1500]; /* respiro entre cada mensagem */
    var timers = [];
    var running = false;

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function cycle() {
      msgs.forEach(function (m) { m.classList.remove("show"); });
      var at = 0;
      msgs.forEach(function (m, i) {
        at += delays[i];
        later(function () { m.classList.add("show"); }, at);
      });
      later(cycle, at + 4600); /* conversa completa respira, depois recomeça */
    }
    function start() {
      if (running) return;
      running = true;
      chatScreen.classList.add("anim");
      cycle();
    }
    function stop() {
      running = false;
      clearTimers();
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.isIntersecting ? start() : stop(); });
      }, { threshold: 0.25 }).observe(chatScreen);
    } else {
      start();
    }
  }


})();
