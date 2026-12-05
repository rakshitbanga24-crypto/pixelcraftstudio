/* PixelCraft Web Studio  |  shared script for index, faq and pricing pages.
   Every block checks that its elements exist, so one file serves all pages. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); }

  var header = $("#siteHeader");
  var themeBtn = $("#themeBtn");
  var menuBtn = $("#menuBtn");
  var navMenu = $("#navMenu");
  var topBtn = $("#topBtn");
  var progress = $("#progress");
  var headerH = parseFloat(getComputedStyle(root).getPropertyValue("--header-height")) || 72;

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (theme === "dark") {
      themeBtn.innerHTML = "&#9728;";
      themeBtn.setAttribute("aria-label", "Switch to light mode");
    } else {
      themeBtn.innerHTML = "&#9790;";
      themeBtn.setAttribute("aria-label", "Switch to dark mode");
    }
  }

  applyTheme(root.getAttribute("data-theme"));

  themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  function openMenu() {
    navMenu.classList.add("open");
    root.classList.add("menu-open");
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "Close menu");
    menuBtn.innerHTML = "&#10005;";
  }

  function closeMenu() {
    navMenu.classList.remove("open");
    root.classList.remove("menu-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    menuBtn.innerHTML = "&#9776;";
  }

  menuBtn.addEventListener("click", function () {
    if (navMenu.classList.contains("open")) { closeMenu(); } else { openMenu(); }
  });

  $$("a", navMenu).forEach(function (link) { link.addEventListener("click", closeMenu); });

  document.addEventListener("click", function (event) {
    if (navMenu.classList.contains("open") && !header.contains(event.target)) { closeMenu(); }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && navMenu.classList.contains("open")) {
      closeMenu();
      menuBtn.focus();
    }
  });

  window.matchMedia("(min-width: 960px)").addEventListener("change", function (event) {
    if (event.matches) { closeMenu(); }
  });

  topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- One scroll loop for every scroll effect ---------- */
  var hooks = [];
  var ticking = false;
  var lastY = window.scrollY;
  var velocity = 0;

  function frame() {
    var y = window.scrollY;
    velocity = y - lastY;
    lastY = y;
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    header.classList.toggle("scrolled", y > 10);
    topBtn.classList.toggle("show", y > 400);
    progress.style.transform = "scaleX(" + (maxScroll > 0 ? y / maxScroll : 0) + ")";

    hooks.forEach(function (fn) { fn(y); });
    ticking = false;
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(frame);
    }
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);

  /* ---------- Reveal on scroll + split headings ---------- */
  function splitWords(el) {
    var index = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) { return; }
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            var outer = document.createElement("span");
            var inner = document.createElement("span");
            outer.className = "w";
            inner.textContent = part;
            inner.style.setProperty("--w", index++);
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(el);
    el.classList.add("split");
  }

  $$("[data-split]").forEach(function (el) {
    el.setAttribute("aria-label", el.textContent.trim());
    splitWords(el);
    $$(".w", el).forEach(function (w) { w.setAttribute("aria-hidden", "true"); });
  });

  $$("[data-stagger]").forEach(function (group) {
    $$(".reveal", group).forEach(function (item, i) {
      item.style.setProperty("--i", i % 3);
    });
  });

  var revealTargets = $$(".reveal, .split");

  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible", "in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealTargets.forEach(function (item) { revealObserver.observe(item); });
  } else {
    revealTargets.forEach(function (item) { item.classList.add("visible", "in"); });
  }

  /* ---------- Hero: 3D scene, parallax blobs, rotating word ---------- */
  var hero = $("#home");
  if (hero) {
    var scene = $("#scene");
    var bgWord = $("#bgWord");
    var heroVisual = $("#heroVisual");
    var blobs = $$(".blob, .spark", hero);
    var pointerX = 0;
    var pointerY = 0;

    hooks.push(function (y) {
      if (reduceMotion) { return; }
      var p = clamp(y / hero.offsetHeight);
      scene.style.transform =
        "rotateX(" + (8 - p * 20 + pointerY * -10) + "deg) rotateY(" + (-12 + p * 26 + pointerX * 14) + "deg)";
      bgWord.style.setProperty("--bgx", (-p * 180) + "px");
      blobs.forEach(function (b, i) {
        b.style.setProperty("--py", (y * (0.08 + (i % 4) * 0.05)) + "px");
      });
    });

    hero.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse") { return; }
      var box = heroVisual.getBoundingClientRect();
      pointerX = clamp((event.clientX - (box.left + box.width / 2)) / window.innerWidth * 2, -1, 1);
      pointerY = clamp((event.clientY - (box.top + box.height / 2)) / window.innerHeight * 2, -1, 1);
      requestUpdate();
    });

    hero.addEventListener("pointerleave", function () {
      pointerX = 0;
      pointerY = 0;
      requestUpdate();
    });

    var rotator = $("#rotator");
    if (rotator && !reduceMotion) {
      var words = ["bakeries", "gyms", "clinics", "cafes", "boutiques", "coaching classes", "local shops"];
      var w = 0;
      setInterval(function () {
        rotator.classList.add("out");
        setTimeout(function () {
          w = (w + 1) % words.length;
          rotator.textContent = words[w];
          rotator.classList.remove("out");
        }, 260);
      }, 2400);
    }
  }

  /* ---------- Marquee: drifts on its own, speeds up as you scroll ---------- */
  var marqueeRows = $$("[data-marquee]").map(function (row) {
    return { el: row, dir: Number(row.getAttribute("data-dir")) || -1, x: 0, loop: 0 };
  });

  if (marqueeRows.length) {
    var marqueeBox = $(".marquee");
    var marqueeOn = true;
    var boost = 0;

    var measure = function () {
      marqueeRows.forEach(function (m) {
        m.loop = $(".marquee-track", m.el).offsetWidth;
        if (m.dir > 0) { m.x = -m.loop; }
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        marqueeOn = entries[0].isIntersecting;
      }).observe(marqueeBox);
    }

    if (!reduceMotion) {
      (function loop() {
        if (marqueeOn) {
          boost += (Math.min(Math.abs(velocity), 60) * 0.25 - boost) * 0.08;
          marqueeRows.forEach(function (m) {
            var speed = (0.7 + boost) * m.dir;
            if (velocity < 0) { speed = (0.7 + boost) * m.dir * -1; }
            m.x += speed;
            if (m.x <= -m.loop) { m.x += m.loop; }
            if (m.x > 0) { m.x -= m.loop; }
            m.el.style.transform = "translate3d(" + m.x + "px,0,0)";
          });
        }
        window.requestAnimationFrame(loop);
      })();
    }
  }

  /* ---------- Count-up stats ---------- */
  var counters = $$(".num");
  var statsBox = $("#stats");
  var counted = false;

  function countUp(counter) {
    var target = Number(counter.getAttribute("data-target"));
    var step = Math.max(1, Math.ceil(target / 50));
    var current = 0;
    var timer = setInterval(function () {
      current += step;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      counter.textContent = current;
    }, 30);
  }

  function startCounting() {
    if (counted) { return; }
    counted = true;
    counters.forEach(countUp);
  }

  if (statsBox) {
    if ("IntersectionObserver" in window) {
      var statsObserver = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          startCounting();
          statsObserver.disconnect();
        }
      }, { threshold: 0.5 });
      statsObserver.observe(statsBox);
    } else {
      startCounting();
    }
  }

  /* ---------- Tilt + spotlight on cards ---------- */
  $$("[data-tilt]").forEach(function (item) {
    item.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse") { return; }
      var box = item.getBoundingClientRect();
      var x = (event.clientX - box.left) / box.width - 0.5;
      var y = (event.clientY - box.top) / box.height - 0.5;
      item.style.setProperty("--mx", (x + 0.5) * 100 + "%");
      item.style.setProperty("--my", (y + 0.5) * 100 + "%");
      if (reduceMotion) { return; }
      item.classList.add("tilting");
      item.style.setProperty("--ry", x * 10 + "deg");
      item.style.setProperty("--rx", y * -10 + "deg");
      item.style.setProperty("--sc", "1.02");
    });

    item.addEventListener("pointerleave", function () {
      item.classList.remove("tilting");
      item.style.setProperty("--ry", "0deg");
      item.style.setProperty("--rx", "0deg");
      item.style.setProperty("--sc", "1");
    });
  });

  /* ---------- Process: steps light up and the path fills while you scroll ---------- */
  var procSteps = $("#procSteps");
  if (procSteps) {
    var steps = $$(".pstep", procSteps);
    var procNum = $("#procNum");
    var ringBar = $("#ringBar");
    var lastActive = -1;

    hooks.push(function () {
      var vh = window.innerHeight;
      var rect = procSteps.getBoundingClientRect();
      var line = vh * 0.55;
      var p = clamp((line - rect.top) / rect.height);
      procSteps.style.setProperty("--p", p);
      ringBar.style.setProperty("--rp", p);

      var active = 0;
      steps.forEach(function (s, i) {
        if (s.getBoundingClientRect().top < line) { active = i; }
      });
      if (rect.top > line) { active = 0; }

      if (active !== lastActive) {
        lastActive = active;
        steps.forEach(function (s, i) {
          s.classList.toggle("active", i === active);
          s.classList.toggle("done", i < active);
        });
        procNum.textContent = "0" + (active + 1);
      }
    });
  }

  /* ---------- Work: pinned horizontal scroll on desktop ---------- */
  var workPin = $("#workPin");
  if (workPin) {
    var workSticky = $("#workSticky");
    var workTrack = $("#workTrack");
    var workViewport = $("#workViewport");
    var workNum = $("#workNum");
    var workBar = $("#workBar");
    var projCount = $$(".proj", workTrack).length;
    var workDist = 0;
    var pinned = false;
    var desktop = window.matchMedia("(min-width: 960px)");

    var setupWork = function () {
      pinned = desktop.matches && !reduceMotion;
      workPin.classList.toggle("is-pinned", pinned);
      if (!pinned) {
        workPin.style.height = "";
        workTrack.style.transform = "";
        return;
      }
      workDist = Math.max(0, workTrack.scrollWidth - workViewport.clientWidth);
      workPin.style.height = (workSticky.offsetHeight + workDist) + "px";
    };

    setupWork();
    window.addEventListener("resize", setupWork);
    window.addEventListener("load", setupWork);
    desktop.addEventListener("change", setupWork);

    hooks.push(function () {
      if (!pinned) { return; }
      var rect = workPin.getBoundingClientRect();
      var span = workPin.offsetHeight - workSticky.offsetHeight;
      var p = span > 0 ? clamp((headerH - rect.top) / span) : 0;
      workTrack.style.transform = "translate3d(" + (-p * workDist) + "px,0,0)";
      workBar.style.setProperty("--wp", p);
      var n = Math.min(projCount, Math.floor(p * projCount * 0.999) + 1);
      workNum.textContent = "0" + n;
    });
  }

  /* ---------- Statement: words light up with scroll ---------- */
  var statement = $("#statementText");
  if (statement) {
    var raw = statement.textContent.trim().split(/\s+/);
    statement.textContent = "";
    var hotWords = ["pixel", "phone.", "loyal", "customer."];
    raw.forEach(function (word, i) {
      var span = document.createElement("span");
      span.className = "fw" + (hotWords.indexOf(word.toLowerCase()) > -1 ? " hot" : "");
      span.textContent = word;
      statement.appendChild(span);
      if (i < raw.length - 1) { statement.appendChild(document.createTextNode(" ")); }
    });
    var fwords = $$(".fw", statement);

    hooks.push(function () {
      var rect = statement.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = reduceMotion ? 1 : clamp((vh * 0.88 - rect.top) / (vh * 0.55));
      var lit = Math.round(p * fwords.length);
      fwords.forEach(function (fw, i) { fw.classList.toggle("lit", i < lit); });
    });
  }

  /* ---------- Active link in the menu (home page sections) ---------- */
  var spyLinks = $$("[data-nav]", navMenu).filter(function (a) {
    return /^#/.test(a.getAttribute("href"));
  });

  if (spyLinks.length) {
    var spySections = spyLinks.map(function (a) {
      return document.getElementById(a.getAttribute("href").slice(1));
    });
    var spyLast = null;

    hooks.push(function () {
      var line = headerH + window.innerHeight * 0.3;
      var current = null;
      spySections.forEach(function (sec, i) {
        if (sec && sec.getBoundingClientRect().top <= line) { current = spyLinks[i]; }
      });
      var near = $("#process");
      if (near && near.getBoundingClientRect().top <= line && near.getBoundingClientRect().bottom > line) {
        current = $('[data-nav="services"]', navMenu);
      }
      if (current !== spyLast) {
        spyLast = current;
        spyLinks.forEach(function (a) {
          if (a === current) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); }
        });
      }
    });
  }

  /* ---------- Testimonials slider ---------- */
  var track = $("#reviewTrack");
  if (track) {
    var reviews = $$(".review", track);
    var dragging = false;
    var startX = 0;
    var startLeft = 0;

    var markCenterReview = function () {
      var middle = track.scrollLeft + track.clientWidth / 2;
      var closest = null;
      var smallest = Infinity;
      reviews.forEach(function (review) {
        var distance = Math.abs(review.offsetLeft + review.offsetWidth / 2 - middle);
        if (distance < smallest) { smallest = distance; closest = review; }
      });
      reviews.forEach(function (review) { review.classList.toggle("is-center", review === closest); });
    };

    var slideReviews = function (direction) {
      track.scrollBy({ left: direction * (reviews[0].offsetWidth + 24), behavior: "smooth" });
    };

    $("#prevBtn").addEventListener("click", function () { slideReviews(-1); });
    $("#nextBtn").addEventListener("click", function () { slideReviews(1); });

    track.addEventListener("scroll", function () {
      window.requestAnimationFrame(markCenterReview);
    }, { passive: true });

    track.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "mouse") { return; }
      dragging = true;
      startX = event.clientX;
      startLeft = track.scrollLeft;
      track.classList.add("dragging");
      track.setPointerCapture(event.pointerId);
    });

    track.addEventListener("pointermove", function (event) {
      if (dragging) { track.scrollLeft = startLeft - (event.clientX - startX); }
    });

    ["pointerup", "pointercancel"].forEach(function (name) {
      track.addEventListener(name, function () {
        dragging = false;
        track.classList.remove("dragging");
      });
    });

    window.addEventListener("resize", markCenterReview);
    markCenterReview();
  }

  /* ---------- Contact form (+ prefill from the price estimator) ---------- */
  var form = $("#contactForm");
  if (form) {
    var submitBtn = $("#submitBtn");
    var formStatus = $("#formStatus");
    var fields = ["name", "email", "message"];

    var setError = function (id, text) {
      var input = document.getElementById(id);
      document.getElementById(id + "Error").textContent = text;
      if (text) { input.setAttribute("aria-invalid", "true"); } else { input.removeAttribute("aria-invalid"); }
    };

    var validateField = function (id) {
      var value = document.getElementById(id).value.trim();
      var text = "";

      if (id === "name") {
        if (value === "") { text = "Please enter your name."; }
        else if (value.length < 2) { text = "Name must be at least 2 letters."; }
      }

      if (id === "email") {
        if (value === "") { text = "Please enter your email."; }
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { text = "Please enter a valid email address."; }
      }

      if (id === "message") {
        if (value === "") { text = "Please write a message."; }
        else if (value.length < 10) { text = "Message must be at least 10 characters."; }
      }

      setError(id, text);
      return text === "";
    };

    fields.forEach(function (id) {
      var input = document.getElementById(id);
      input.addEventListener("blur", function () { validateField(id); });
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") { validateField(id); }
        formStatus.textContent = "";
        formStatus.className = "form-status";
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var allValid = true;
      fields.forEach(function (id) { if (!validateField(id)) { allValid = false; } });

      if (!allValid) {
        formStatus.textContent = "Please fix the errors above.";
        formStatus.className = "form-status error";
        return;
      }

      var name = document.getElementById("name").value.trim();
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
      formStatus.textContent = "";
      formStatus.className = "form-status";

      /* Demo only: connect this to a form service (Formspree, Web3Forms, your own server) to receive real messages. */
      setTimeout(function () {
        form.reset();
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Message";
        formStatus.textContent = "Thank you " + name + "! We will contact you soon.";
        formStatus.className = "form-status success";
      }, 800);
    });

    var estimate = null;
    try { estimate = new URLSearchParams(window.location.search).get("estimate"); } catch (e) {}
    if (estimate) {
      document.getElementById("message").value = estimate;
      formStatus.textContent = "Your estimate is filled in below. Add your name and email, then send.";
      formStatus.className = "form-status success";
    }
  }

  /* ---------- FAQ: accordion, topic filter and search ---------- */
  var faqList = $("#faqList");
  if (faqList) {
    var faqItems = $$(".faq-item", faqList);
    var catButtons = $$(".cat");
    var faqSearch = $("#faqSearch");
    var faqCount = $("#faqCount");
    var faqEmpty = $("#faqEmpty");
    var activeCat = "all";

    faqItems.forEach(function (item) {
      var btn = $(".faq-q", item);
      btn.addEventListener("click", function () {
        var open = !item.classList.contains("open");
        item.classList.toggle("open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });

    var applyFaq = function () {
      var q = faqSearch.value.trim().toLowerCase();
      var shown = 0;
      faqItems.forEach(function (item) {
        var okCat = activeCat === "all" || item.getAttribute("data-cat") === activeCat;
        var okText = !q || item.textContent.toLowerCase().indexOf(q) > -1;
        item.hidden = !(okCat && okText);
        if (!item.hidden) { shown++; }
      });
      faqCount.textContent = shown === faqItems.length
        ? "Showing all " + shown + " questions"
        : "Showing " + shown + " of " + faqItems.length + " questions";
      faqEmpty.hidden = shown !== 0;
    };

    catButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCat = btn.getAttribute("data-cat");
        catButtons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        applyFaq();
      });
    });

    faqSearch.addEventListener("input", applyFaq);
    applyFaq();

    /* open a question directly from a link such as faq.html#faq-a5 */
    if (/^#faq-a\d+$/.test(window.location.hash)) {
      var target = $(window.location.hash);
      if (target) {
        var parent = target.closest(".faq-item");
        parent.classList.add("open");
        $(".faq-q", parent).setAttribute("aria-expanded", "true");
        setTimeout(function () { parent.scrollIntoView({ block: "center" }); }, 100);
      }
    }
  }

  /* ---------- Price estimator ----------
     All prices come from data-price / data-mult attributes in pricing.html,
     so change a number there and the maths follows. */
  var estimator = $("#estimator");
  if (estimator) {
    var typeInputs = $$('input[name="type"]');
    var designInputs = $$('input[name="design"]');
    var addonInputs = $$('input[name="addon"]');
    var pagesInput = $("#pages");
    var rushInput = $("#rush");
    var shown = { low: 0, high: 0 };
    var tweenId = 0;
    var latest = null;
    var money = function (n) { return "₹" + new Intl.NumberFormat("en-IN").format(Math.round(n)); };

    var checked = function (list) {
      return list.filter(function (i) { return i.checked; })[0];
    };

    var daysText = function (days) {
      var lo = Math.ceil(days);
      var hi = Math.ceil(days * 1.3);
      if (hi < 14) { return lo + " to " + hi + " days"; }
      var wl = Math.ceil(lo / 7);
      var wh = Math.ceil(hi / 7);
      return wl === wh ? "about " + wl + " weeks" : wl + " to " + wh + " weeks";
    };

    var calculate = function () {
      var type = checked(typeInputs);
      var design = checked(designInputs);
      var extra = Number(pagesInput.value);
      var perPage = Number(pagesInput.getAttribute("data-per"));
      var chosen = addonInputs.filter(function (a) { return a.checked; });
      var once = chosen.filter(function (a) { return !a.hasAttribute("data-monthly"); });
      var monthly = chosen.filter(function (a) { return a.hasAttribute("data-monthly"); });

      var base = Number(type.getAttribute("data-price"));
      var pagesCost = extra * perPage;
      var mult = Number(design.getAttribute("data-mult"));
      var designCost = (base + pagesCost) * (mult - 1);
      var addonCost = once.reduce(function (s, a) { return s + Number(a.getAttribute("data-price")); }, 0);
      var subtotal = base + pagesCost + designCost + addonCost;
      var rushCost = rushInput.checked ? subtotal * (Number(rushInput.getAttribute("data-mult")) - 1) : 0;
      var total = subtotal + rushCost;
      var monthlyCost = monthly.reduce(function (s, a) { return s + Number(a.getAttribute("data-price")); }, 0);

      var days = Number(type.getAttribute("data-days")) + extra +
        once.reduce(function (s, a) { return s + Number(a.getAttribute("data-days")); }, 0);
      days = days * Number(design.getAttribute("data-dmult"));
      if (rushInput.checked) { days = days * 0.55; }

      return {
        type: type, design: design, extra: extra, once: once, monthly: monthly,
        base: base, pagesCost: pagesCost, designCost: designCost, addonCost: addonCost, rushCost: rushCost,
        total: total, monthlyCost: monthlyCost, days: days,
        low: Math.round(total * 0.92 / 100) * 100,
        high: Math.round(total * 1.12 / 100) * 100,
        rush: rushInput.checked
      };
    };

    var paint = function () {
      $("#estLow").textContent = money(shown.low);
      $("#estHigh").textContent = money(shown.high);
      $("#dockPrice").textContent = money(shown.low) + " - " + money(shown.high);
    };

    var tween = function (toLow, toHigh) {
      window.cancelAnimationFrame(tweenId);
      if (reduceMotion) {
        shown.low = toLow;
        shown.high = toHigh;
        paint();
        return;
      }
      var fromLow = shown.low;
      var fromHigh = shown.high;
      var t0 = performance.now();
      (function step(t) {
        var p = clamp((t - t0) / 450);
        var e = 1 - Math.pow(1 - p, 3);
        shown.low = fromLow + (toLow - fromLow) * e;
        shown.high = fromHigh + (toHigh - fromHigh) * e;
        paint();
        if (p < 1) { tweenId = window.requestAnimationFrame(step); }
      })(t0);
    };

    var lineItem = function (list, label, amount, color) {
      var li = document.createElement("li");
      li.style.setProperty("--dot", color);
      var a = document.createElement("span");
      var b = document.createElement("b");
      a.textContent = label;
      b.textContent = amount;
      li.appendChild(a);
      li.appendChild(b);
      list.appendChild(li);
    };

    var summaryText = function (r) {
      var lines = ["Hi PixelCraft, I would like a quote for my website.", ""];
      lines.push("Project: " + r.type.getAttribute("data-label") + (r.extra ? " (+" + r.extra + " extra page" + (r.extra > 1 ? "s" : "") + ")" : ""));
      lines.push("Design: " + r.design.getAttribute("data-label"));
      lines.push("Add-ons: " + (r.once.concat(r.monthly).map(function (a) { return a.getAttribute("data-label"); }).join(", ") || "none"));
      lines.push("Timeline: " + (r.rush ? "Rush" : "Standard") + " (" + daysText(r.days) + ")");
      lines.push("Estimate: " + money(r.low) + " to " + money(r.high) + (r.monthlyCost ? " + " + money(r.monthlyCost) + "/month maintenance" : ""));
      return lines.join("\n");
    };

    var render = function () {
      var r = calculate();
      latest = r;

      var max = Number(pagesInput.max);
      pagesInput.style.setProperty("--fill", (Number(pagesInput.value) / max * 100) + "%");
      $("#pagesOut").textContent = r.extra === 1 ? "1 extra page" : r.extra + " extra pages";

      tween(r.low, r.high);
      $("#estMid").textContent = "Most projects like this land around " + money(Math.round(r.total / 100) * 100) + ".";

      var list = $("#estLines");
      list.innerHTML = "";
      lineItem(list, r.type.getAttribute("data-label"), money(r.base), "#ff4f2b");
      if (r.pagesCost) { lineItem(list, r.extra + " extra page" + (r.extra > 1 ? "s" : ""), money(r.pagesCost), "#8a6cff"); }
      if (r.designCost) { lineItem(list, r.design.getAttribute("data-label"), "+" + money(r.designCost), "#0fbf9f"); }
      if (r.addonCost) { lineItem(list, r.once.length + " add-on" + (r.once.length > 1 ? "s" : ""), "+" + money(r.addonCost), "#ffb020"); }
      if (r.rushCost) { lineItem(list, "Rush delivery", "+" + money(r.rushCost), "#ff3d7f"); }

      var total = r.total;
      var parts = { base: r.base, pages: r.pagesCost, design: r.designCost, addons: r.addonCost, rush: r.rushCost };
      $$("#estSplit i").forEach(function (seg) {
        seg.style.width = (parts[seg.getAttribute("data-k")] / total * 100) + "%";
      });

      $("#estTime").textContent = daysText(r.days);
      $("#estMonthlyRow").hidden = !r.monthlyCost;
      $("#estMonthly").textContent = money(r.monthlyCost) + " / month";

      $("#estSend").setAttribute("href", "index.html?estimate=" + encodeURIComponent(summaryText(r)) + "#contact");
    };

    $$("input", estimator).forEach(function (input) {
      input.addEventListener("input", render);
      input.addEventListener("change", render);
    });

    var copyBtn = $("#estCopy");
    copyBtn.addEventListener("click", function () {
      var label = $("span", copyBtn);
      var text = summaryText(latest);
      var done = function (msg) {
        label.textContent = msg;
        setTimeout(function () { label.textContent = "Copy summary"; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done("Copied!"); }, function () { done("Copy not allowed"); });
      } else {
        done("Copy not supported");
      }
    });

    render();
  }

  var year = $("#year");
  if (year) { year.textContent = new Date().getFullYear(); }

  frame();
})();
