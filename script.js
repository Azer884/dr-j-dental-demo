// Nothing here stores or transmits what the visitor types.
// The only output is a WhatsApp link that the visitor chooses to send.
const WHATSAPP = "60192552555"; // from the clinic's Facebook page

const SERVICES = [
  ["Check-up", "A routine look at your teeth and gums."],
  ["Scaling and polishing", "Cleaning to remove tartar and stains."],
  ["Filling", "Repair for a decayed or chipped tooth."],
  ["Children's visit", "Dental care for younger patients."],
  ["Wisdom tooth removal", "Assessment and extraction."],
  ["Root canal", "Treatment inside an infected tooth."],
  ["Composite bonding", "Tooth-coloured material to reshape a tooth."],
  ["Veneers", "Thin covers for the front of teeth."]
];
// Opening hours in minutes after midnight, Sunday first. null means closed.
const WEEKDAY = [10 * 60, 19 * 60];
const HOURS = [null, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, [10 * 60, 16 * 60 + 30]];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const $ = (selector) => document.querySelector(selector);
const clock = (m) => {
  const h = Math.floor(m / 60);
  const mm = m % 60 ? ":" + String(m % 60).padStart(2, "0") : "";
  return (h % 12 || 12) + mm + (h < 12 ? "am" : "pm");
};

const chip = (name, value, label, extra = "") =>
  `<label${extra}><input type="radio" name="${name}" value="${value}"><span>${label}</span></label>`;

$("#services-pick").innerHTML = SERVICES.map(([name]) => chip("service", name, name)).join("") + chip("service", "Not sure yet", "Not sure yet");
$("#services-pick input").checked = true;

$("#service-list").innerHTML = SERVICES.map(([name, text]) =>
  `<li class="reveal"><div><h3>${name}</h3><p>${text}</p></div><span>From<br>RM [price]</span></li>`
).join("");

// Current date and time in Malaysia
const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
}).formatToParts(new Date()).map((p) => [p.type, p.value]));
const today = `${parts.year}-${parts.month}-${parts.day}`;
const now = Number(parts.hour) * 60 + Number(parts.minute);
const weekdayOf = (iso) => new Date(iso + "T00:00:00Z").getUTCDay();

const todayHours = HOURS[weekdayOf(today)];
const isOpen = Boolean(todayHours) && now >= todayHours[0] && now < todayHours[1];
const status = $("#open-status");
status.textContent = isOpen ? `Open now, until ${clock(todayHours[1])}` : "Closed now. Open Monday to Saturday from 10am";
status.classList.toggle("is-open", isOpen);

$("#hours").innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) =>
  `<div${d === weekdayOf(today) ? ' class="today"' : ""}><dt>${DAY_NAMES[d]}</dt><dd>${HOURS[d] ? clock(HOURS[d][0]) + " to " + clock(HOURS[d][1]) : "Closed"}</dd></div>`
).join("");

// Date and time picker
const date = $("#date");
date.min = today;

function showTimes() {
  $("#date-error").textContent = "";
  $("#time-error").textContent = "";
  const box = $("#times");
  const hours = date.value && HOURS[weekdayOf(date.value)];
  let slots = [];
  // Hourly request slots, ending at least 30 minutes before closing
  if (hours && date.value >= today) {
    for (let m = hours[0]; m <= hours[1] - 30; m += 60) {
      if (date.value > today || m > now) slots.push(m);
    }
  }
  if (!slots.length) {
    box.innerHTML = '<p class="hint">Choose a date to see times.</p>';
    if (date.value) $("#date-error").textContent = date.value < today ? "That date has passed. Choose another." :
      !hours ? "The clinic is closed on Sundays. Choose another day." : "No times are left today. Choose another day.";
    return;
  }
  box.innerHTML = slots.map((m, i) => chip("time", clock(m), clock(m), ` style="animation-delay:${i * 30}ms"`)).join("");
}
date.addEventListener("change", showTimes);
$("#times").addEventListener("change", () => { $("#time-error").textContent = ""; });
$("#name").addEventListener("input", () => { $("#name-error").textContent = ""; });

function buildMessage() {
  const form = $("#booking");
  const service = form.querySelector('[name="service"]:checked').value;
  const time = form.querySelector('[name="time"]:checked');
  const name = $("#name").value.trim();
  const errors = [
    [date, "#date-error", !date.value ? "Choose a date." : $("#date-error").textContent],
    [$("#times input") || date, "#time-error", time ? "" : "Choose a time."],
    [$("#name"), "#name-error", name ? "" : "Enter your name."]
  ];
  errors.forEach(([, id, text]) => { $(id).textContent = text; });
  const first = errors.find(([, , text]) => text);
  if (first) { first[0].focus(); return null; }
  const [y, m, d] = date.value.split("-");
  return `Hello, I would like to request an appointment.\nName: ${name}\nService: ${service}\nDate: ${DAY_NAMES[weekdayOf(date.value)]} ${d}/${m}/${y}\nTime: ${time.value}`;
}

$("#booking").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = buildMessage();
  if (message) window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
});

// Mobile menu and top bar
const burger = $("#burger");
const nav = $("#nav");
const bar = $("#bar");
function setMenu(open) {
  burger.setAttribute("aria-expanded", open);
  nav.classList.toggle("shown", open);
}
burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (event) => { if (event.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });
document.addEventListener("click", (event) => { if (!event.target.closest("#bar")) setMenu(false); });

const links = [...nav.querySelectorAll("a")];
function onScroll() {
  bar.classList.toggle("scrolled", scrollY > 8);
  const current = links.filter((a) => $(a.getAttribute("href")).getBoundingClientRect().top < innerHeight * 0.4).pop();
  links.forEach((a) => a === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const observer = new IntersectionObserver((entries) => {
  entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
    entry.target.style.transitionDelay = i * 60 + "ms";
    entry.target.classList.add("seen");
    observer.unobserve(entry.target);
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// Tooth repair follows the scroll position, so scrolling back up reverses it.
const repair = $("#repair");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const wide = matchMedia("(min-width: 940px)");
// Progress of one step, from 0 to 1, between two points of the whole animation
const step = (p, from, to) => Math.min(Math.max((p - from) / (to - from), 0), 1);

function drawRepair() {
  // Wide screens keep the tooth in view; on phones finish as it nears the top
  const end = wide.matches ? 380 : Math.max(300, repair.getBoundingClientRect().top + scrollY - innerHeight * 0.2);
  const p = still.matches ? 1 : step(scrollY, 0, end);
  const join = step(p, 0, 0.4);      // 1. broken corner returns
  const seal = step(p, 0.4, 0.65);   // 2. crack closes
  const fill = step(p, 0.6, 0.85);   // 3. cavity is filled
  const shine = step(p, 0.82, 1);    // 4. polish and sparkle
  const away = 1 - (1 - Math.pow(1 - join, 3));
  repair.querySelector(".piece").setAttribute("transform", `translate(${42 * away} ${-30 * away}) rotate(${24 * away} 170 60)`);
  repair.querySelectorAll(".seam").forEach((el) => { el.style.opacity = 1 - step(p, 0.34, 0.5); });
  const crack = repair.querySelector(".crack");
  crack.style.opacity = seal < 1 ? 1 : 0;
  crack.style.strokeDashoffset = seal;
  repair.querySelector(".cavity").style.opacity = fill < 1 ? 1 : 0;
  const filling = repair.querySelector(".filling");
  filling.style.opacity = fill && 1 - shine;
  filling.style.transform = `scale(${fill})`;
  repair.querySelector(".gloss").style.opacity = shine;
  repair.querySelectorAll(".sparkles path").forEach((el, i) => {
    const s = step(shine, i * 0.2, 0.6 + i * 0.2);
    el.style.opacity = s;
    el.style.transform = `scale(${s}) rotate(${(1 - s) * 90}deg)`;
  });
}
addEventListener("scroll", drawRepair, { passive: true });
addEventListener("resize", drawRepair);
still.addEventListener("change", drawRepair);
drawRepair();
