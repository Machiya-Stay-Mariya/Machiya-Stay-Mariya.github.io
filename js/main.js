/* =========================================================
   町家の宿 鞠屋 — main.js
   ========================================================= */

/* ---------- 設定（URLが決まったらここを書き換えてください） ---------- */
const CONFIG = {
  bookingUrl: "https://airbnb.jp/h/2026mariya", // 予約サイト（Airbnb）のURL
  analyticsId: "G-VTVQYZG8HH", // Googleアナリティクスの測定ID
};

/* ---------- 言語ページ ----------
   各言語は別ページ（/ ・ /en/ ・ /zh/ ・ /ko/）。文言は各 HTML に直接書いてある。 */
const LANG_PAGES = { ja: "./", en: "en/", zh: "zh/", ko: "ko/" };

function storageGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}

// 言語リンクを押したら、その言語を覚えておく
document.querySelectorAll(".lang-switch a[hreflang]").forEach((a) => {
  a.addEventListener("click", () => storageSet("mariya-lang", a.getAttribute("hreflang").slice(0, 2)));
});

// 日本語トップだけ：旧形式の ?lang=en のリンクと、以前に選んだ言語を各言語ページへ案内する
// （検索エンジンや初めての訪問者はそのまま日本語ページを表示する）
let isRedirecting = false;
if (document.documentElement.lang === "ja") {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  const cameFromSite = document.referrer.startsWith(location.origin);
  const target = LANG_PAGES[fromUrl] ? fromUrl : (!cameFromSite ? storageGet("mariya-lang") : null);
  if (target && target !== "ja" && LANG_PAGES[target]) {
    isRedirecting = true;
    location.replace(LANG_PAGES[target] + location.hash);
  } else if (fromUrl) {
    history.replaceState(null, "", location.pathname + location.hash);
  }
}

/* ---------- 初期化 ---------- */
document.querySelectorAll(".js-booking-link").forEach((a) => (a.href = CONFIG.bookingUrl));

/* ---------- スマホメニュー ---------- */
const toggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("global-nav");
function closeMenu() {
  nav.classList.remove("is-open");
  toggle.setAttribute("aria-expanded", "false");
}
toggle.addEventListener("click", () => {
  const open = !nav.classList.contains("is-open");
  nav.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
});
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));

/* ---------- ロゴ：クリックでページの一番上へ ---------- */
/* ヘッダーは画面上部に固定されているため、"#top" のリンクだけでは動かない。直接一番上までスクロールする */
document.querySelectorAll('a[href="#top"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    closeMenu();
  });
});

/* ---------- 平面図の拡大表示 ---------- */
/* クリックで単独表示、もう一度クリック（または Esc キー）で閉じる */
const lightbox = document.createElement("div");
lightbox.className = "lightbox";
lightbox.setAttribute("role", "dialog");
lightbox.setAttribute("aria-modal", "true");
lightbox.innerHTML = '<img alt="">';
document.body.appendChild(lightbox);
const lightboxImg = lightbox.querySelector("img");

function closeLightbox() {
  lightbox.classList.remove("is-open");
  document.body.classList.remove("is-locked");
}
document.querySelectorAll(".js-lightbox").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const img = link.querySelector("img");
    lightboxImg.src = link.getAttribute("href");
    lightboxImg.alt = img ? img.alt : "";
    lightbox.classList.add("is-open");
    document.body.classList.add("is-locked");
  });
});
lightbox.addEventListener("click", closeLightbox);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
});

/* ---------- メインビジュアルのスライドショー ---------- */
/* 端末で「視差効果を減らす」がオンでも写真は切り替える（拡大の動きは CSS 側で止める） */
const slides = document.querySelectorAll(".hero-slide");
let current = 0;
if (slides.length > 1) {
  setInterval(() => {
    slides[current].classList.remove("is-active");
    current = (current + 1) % slides.length;
    slides[current].classList.add("is-active");
  }, 6000);
}

/* ---------- 施設の紹介：写真ブロックのスライドショー ---------- */
document.querySelectorAll(".photo-slider").forEach((box, i) => {
  const imgs = box.querySelectorAll("img");
  if (imgs.length < 2) return;
  let n = 0;
  // ブロックごとに切り替えのタイミングを少しずらす
  setTimeout(() => {
    setInterval(() => {
      imgs[n].classList.remove("is-active");
      n = (n + 1) % imgs.length;
      imgs[n].classList.add("is-active");
    }, 5000);
  }, i * 1500);
});

/* ---------- スクロールでフェードイン ---------- */
const fadeTargets = document.querySelectorAll(
  ".section-head, .concept-body, .concept-images, .floorplan, .stay-item, .area-visual, .area-text p, .area-sub, .access-inner, .contact-boxes"
);
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  fadeTargets.forEach((el) => {
    el.classList.add("js-fade");
    io.observe(el);
  });
}

document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- アクセス解析（Googleアナリティクス） ----------
   ・本番サイトだけで計測する（手元での確認は数えない）
   ・広告用の機能は使わない。欧州からの訪問では Cookie を保存しない
   ・予約リンクのクリックを「booking_click」として記録する
     link_id … header：上部のボタン ／ guide：宿泊案内のリンク ／ contact：お問い合わせ欄のボタン */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }

const adsOff = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
gtag("consent", "default", { ...adsOff, analytics_storage: "granted" });
gtag("consent", "default", {
  ...adsOff,
  analytics_storage: "denied",
  region: [
    "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
    "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
  ],
});
gtag("js", new Date());
gtag("config", CONFIG.analyticsId, { allow_google_signals: false, allow_ad_personalization_signals: false });

document.querySelectorAll(".js-booking-link").forEach((a) => {
  const place = a.closest(".site-header") ? "header" : a.closest("#guide") ? "guide" : "contact";
  a.addEventListener("click", () => gtag("event", "booking_click", { link_id: place, link_url: a.href }));
});

if (location.hostname === "2026mariya.com" && !isRedirecting) {
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.analyticsId;
  document.head.appendChild(tag);
}
