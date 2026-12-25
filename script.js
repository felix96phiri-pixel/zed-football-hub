/* =========================================================
   ZED FOOTBALL HUB
   MAIN JAVASCRIPT
   Version 15.3 - PERFORMANCE UPDATE

   PRESERVED:
   - Light, Dark and Black themes
   - Theme synchronisation across tabs
   - Five-page navigation
   - Profile demonstration and settings
   - Saved content
   - Recently viewed content
   - Website-wide search
   - Match and news filters
   - Business search
   - Top Story carousel
   - Business Hub widget
   - Swipe navigation

   IMPROVEMENTS:
   - Faster search indexing using a Set
   - Search index built only when search is opened
   - Reduced repeated DOM processing
   - Faster saved-content lookups
   - Improved widget timer management
   - Better cleanup when leaving a page
   ========================================================= */

(() => {
  "use strict";

  /* ---------------------------------------------------------
     1. HELPER FUNCTIONS
     --------------------------------------------------------- */

  const $ = (selector, parent = document) =>
    parent.querySelector(selector);

  const $$ = (selector, parent = document) =>
    Array.from(parent.querySelectorAll(selector));

  const read = (key) => {
    try {
      return localStorage.getItem(key) || "";
    } catch {
      return "";
    }
  };

  const save = (key, value) => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.warn("ZFH could not save data:", error);
      return false;
    }
  };

  const pageName = () =>
    location.pathname.split("/").pop() || "index.html";

  const contentSelector = [
    ".news-card",
    ".news-featured-card",
    ".match-card",
    ".match-page-card",
    ".competition-card",
    ".business-listing-card",
    ".business-card",
    ".more-card",
    ".destination-item"
  ].join(",");

  const getCardTitle = (card) => {
    const heading = $("h1,h2,h3,h4,h5,strong", card);

    if (heading && heading.textContent.trim()) {
      return heading.textContent.trim();
    }

    return card.textContent
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 90) || "ZFH content";
  };

  const getContentType = (card) => {
    if (card.matches(".news-card,.news-featured-card")) return "News";
    if (card.matches(".match-card,.match-page-card")) return "Match";
    if (card.matches(".competition-card")) return "Competition";
    if (card.matches(".business-listing-card,.business-card")) return "Business";

    return "Explore";
  };

  const makeSlug = (value) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 45) || "content";


  /* ---------------------------------------------------------
     2. THEME MANAGER
     --------------------------------------------------------- */

  function initTheme() {
    const storageKey = "zfhTheme";
    const themes = ["light", "dark", "black"];
    const root = document.documentElement;

    function validTheme(value) {
      return themes.includes(value) ? value : "light";
    }

    function applyTheme(theme, persist = false) {
      const selected = validTheme(theme);

      root.dataset.theme = selected;

      if (persist) {
        save(storageKey, selected);
      }

      document.dispatchEvent(
        new CustomEvent("zfhThemeChanged", {
          detail: { theme: selected }
        })
      );
    }

    applyTheme(validTheme(read(storageKey)));

    document.addEventListener("change", (event) => {
      if (event.target?.id === "zfhThemeSelect") {
        applyTheme(event.target.value, true);
      }
    });

    window.addEventListener("storage", (event) => {
      if (event.key === storageKey) {
        applyTheme(event.newValue);
      }
    });
  }


  /* ---------------------------------------------------------
     3. WEBSITE INITIALISATION
     --------------------------------------------------------- */

  function start() {
    const modules = [
      initTheme,
      initTabBar,
      initProfileMenu,
      initSavedContent,
      initRecentlyViewed,
      initSearch,
      initMatchTabs,
      initNewsFilter,
      initBusinessSearch,
      initTopStoryCarousel,
      initBusinessWidget
    ];

    modules.forEach((module) => {
      try {
        module();
      } catch (error) {
        console.error("ZFH module error:", module.name, error);
      }
    });

    const year = $("#currentYear");

    if (year) {
      year.textContent = new Date().getFullYear();
    }
  }


  /* ---------------------------------------------------------
     4. MAIN NAVIGATION
     --------------------------------------------------------- */

  function initTabBar() {
    const header = $(".site-header");

    if (!header) return;

    let navigationSlot = $("#zfhNavigation");

    if (!navigationSlot) {
      navigationSlot = document.createElement("div");
      navigationSlot.id = "zfhNavigation";
      navigationSlot.className = "zfh-navigation-slot";

      const headerContainer = $(".header-container", header);

      if (headerContainer) {
        headerContainer.after(navigationSlot);
      } else {
        header.append(navigationSlot);
      }
    }

    $$(".primary-navigation,.menu-toggle,.zfh-menu-toggle", header)
      .forEach((element) => element.remove());

    const page = pageName();

    const navigationItems = [
      ["Home", "index.html"],
      ["News", "news.html"],
      ["Matches", "matches.html"],
      ["Business", "business.html"],
      ["More", "more.html"]
    ];

    navigationSlot.innerHTML = `
      <nav class="zfh-tabs" aria-label="Main navigation">
        ${navigationItems.map(([name, file]) => {
          const active = page === file;

          return `
            <a
              href="${file}"
              class="zfh-tab ${active ? "on" : ""}"
              ${active ? 'aria-current="page"' : ""}
            >${name}</a>
          `;
        }).join("")}
      </nav>
    `;

    navigationSlot.classList.remove("is-open");
    navigationSlot.style.removeProperty("display");

    if (!$("#zfhNavigationStyles")) {
      const style = document.createElement("style");

      style.id = "zfhNavigationStyles";

      style.textContent = `

        .site-header {
          position: relative;
          z-index: 100;
        }

        .zfh-navigation-slot {
          display: block !important;
          visibility: visible !important;
          opacity: 1 !important;
          width: 100%;
          background: #14243A;
          position: relative;
          z-index: 100;
          overflow: visible;
        }

        .zfh-tabs {
          display: flex !important;
          justify-content: space-around;
          align-items: center;
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
          padding: 8px 12px;
          gap: 8px;
          border-top: 1px solid #30435c;
          box-sizing: border-box;
        }

        .zfh-tabs a {
          display: block;
          flex: 0 0 auto;
          text-align: center;
          text-decoration: none;
          color: #DCE5EF;
          font-size: 13px;
          font-weight: 700;
          padding: 9px 18px;
          border-radius: 22px;
          white-space: nowrap;
          transition: background .2s ease, color .2s ease;
        }

        .zfh-tabs a:hover,
        .zfh-tabs a:focus-visible {
          background: #203650;
          color: #FFFFFF;
        }

        .zfh-tabs a.on {
          background: #16845B;
          color: #FFFFFF;
        }

        .zfh-tabs a:focus-visible {
          outline: 2px solid #E6A23C;
          outline-offset: 3px;
        }

        .zfh-menu-toggle,
        .menu-toggle {
          display: none !important;
        }

        @media (max-width: 700px) {
          .zfh-navigation-slot {
            display: block !important;
            width: 100%;
            overflow: hidden;
            background: #14243A;
          }

          .zfh-tabs {
            display: flex !important;
            flex-direction: row !important;
            align-items: center;
            justify-content: flex-start;
            width: 100%;
            max-width: 100%;
            gap: 8px;
            padding: 9px 12px;
            overflow-x: auto;
            overflow-y: hidden;
            white-space: nowrap;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            box-sizing: border-box;
          }

          .zfh-tabs::-webkit-scrollbar {
            display: none;
          }

          .zfh-tabs a {
            display: inline-flex;
            flex: 0 0 auto;
            align-items: center;
            justify-content: center;
            min-height: 36px;
            padding: 9px 15px;
            font-size: 12px;
            border-radius: 20px;
            white-space: nowrap;
          }

          .header-container {
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
        }

        @media (max-width: 380px) {
          .zfh-tabs {
            gap: 5px;
            padding: 8px 9px;
          }

          .zfh-tabs a {
            padding: 8px 12px;
            font-size: 11px;
          }
        }

        @media (min-width: 701px) {
          .zfh-navigation-slot {
            display: block !important;
            overflow: visible;
          }

          .zfh-tabs {
            justify-content: space-around;
            overflow: visible;
          }

          .zfh-tabs a {
            padding: 9px 18px;
            font-size: 13px;
          }
        }

      `;

      document.head.appendChild(style);
    }
  }


  /* ---------------------------------------------------------
     5. PROFILE MENU
     DEMONSTRATION ONLY
     --------------------------------------------------------- */

  function initProfileMenu() {
    const accountButton = $(".account-button");

    if (!accountButton) return;

    accountButton.disabled = false;
    accountButton.textContent = "My Profile";

    if (!$("#menuBox")) {
      document.body.insertAdjacentHTML("beforeend", `

        <dialog id="menuBox">

          <button type="button" id="pClose">✕ Close</button>

          <h3>My Profile</h3>

          <img
            id="pPhoto"
            alt="Profile photo"
            width="80"
            height="80"
            hidden
          >

          <p id="pInfo"></p>

          <form id="pForm">

            <input
              id="pName"
              aria-label="Display name"
              placeholder="Display name"
              maxlength="60"
              required
            >

            <input
              id="pContact"
              aria-label="Email or phone"
              placeholder="Email or phone"
              maxlength="120"
              required
            >

            <label>
              Photo
              <input type="file" id="pFile" accept="image/*">
            </label>

            <button id="pSave" type="submit">Register (demo)</button>

          </form>

          <p id="pMsg" role="status" aria-live="polite"></p>

          <button type="button" id="pEdit">Edit profile</button>
          <button type="button" id="pLog">Log out</button>
          <button type="button" id="pDelete">Delete profile</button>

          <h3>Saved Content</h3>
          <p id="zfhSavedCount">You have no saved content yet.</p>
          <div id="zfhSavedList"></div>

          <h3>Recently Viewed</h3>
          <p id="zfhRecentCount">You haven't viewed any content yet.</p>
          <div id="zfhRecentList"></div>

          <button type="button" id="zfhClearRecent">
            Clear viewing history
          </button>

          <h3>Settings</h3>

          <div class="zfh-settings-group">

            <h4>Other Preferences</h4>

            <label>
              <input type="checkbox" id="pNotify">
              Notifications (coming soon)
            </label>

            <label>
              <input type="checkbox" id="pBig">
              Larger text
            </label>

            <label>
              <input type="checkbox" id="pHide">
              Hide business box
            </label>

          </div>

        </dialog>

      `);
    }

    const box = $("#menuBox");
    const form = $("#pForm");
    const photoInput = $("#pFile");

    let profile = null;
    let editing = false;
    let photo = "";
    let sure = false;
    let photoObjectUrl = "";

    try {
      profile = JSON.parse(read("zfhProfile")) || null;

      if (
        !profile ||
        typeof profile !== "object" ||
        !profile.name ||
        !profile.contact
      ) {
        profile = null;
      }
    } catch {
      profile = null;
    }

    function show() {
      const signedIn = !!profile && !profile.out;

      form.hidden = !(editing || !profile);

      $("#pPhoto").hidden = !(signedIn && profile.photo);

      if (signedIn && profile.photo) {
        $("#pPhoto").src = profile.photo;
      } else {
        $("#pPhoto").removeAttribute("src");
      }

      $("#pInfo").textContent = signedIn
        ? profile.name + " · " + profile.contact
        : "You are a guest.";

      $("#pSave").textContent = profile
        ? "Save changes"
        : "Register (demo)";

      $("#pEdit").hidden = !signedIn || editing;
      $("#pLog").hidden = !profile;

      $("#pLog").textContent = signedIn
        ? "Log out"
        : "Log in (demo)";

      $("#pDelete").hidden = !profile;

      $("#pDelete").textContent = sure
        ? "Tap again to delete"
        : "Delete profile";

      $("#pNotify").checked = read("zfhNotify") === "yes";
      $("#pBig").checked = read("zfhBig") === "yes";
      $("#pHide").checked = read("zfhHide") === "yes";

      document.body.style.zoom =
        $("#pBig").checked ? "1.1" : "1";

      const widget = $("aside.business-widget");

      if (widget) {
        widget.style.display =
          $("#pHide").checked ? "none" : "";
      }
    }

    function store() {
      const success = save(
        "zfhProfile",
        JSON.stringify(profile)
      );

      $("#pMsg").textContent = success
        ? "Profile saved on this device."
        : "This device could not save your profile.";

      sure = false;
      show();
    }

    function clearPhotoObjectUrl() {
      if (photoObjectUrl) {
        URL.revokeObjectURL(photoObjectUrl);
        photoObjectUrl = "";
      }
    }

    photoInput.addEventListener("change", (event) => {
      const file = event.target.files[0];

      if (!file) return;

      if (!file.type.startsWith("image/")) {
        $("#pMsg").textContent =
          "Please choose a valid image file.";

        photoInput.value = "";
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        $("#pMsg").textContent =
          "Please choose an image smaller than 5 MB.";

        photoInput.value = "";
        return;
      }

      clearPhotoObjectUrl();
      photoObjectUrl = URL.createObjectURL(file);

      const img = new Image();

      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");

          canvas.width = 160;
          canvas.height = 160;

          const context = canvas.getContext("2d");

          if (!context) {
            throw new Error("Image processing unavailable.");
          }

          const size = Math.min(img.width, img.height);
          const x = (img.width - size) / 2;
          const y = (img.height - size) / 2;

          context.drawImage(
            img,
            x, y, size, size,
            0, 0, 160, 160
          );

          photo = canvas.toDataURL("image/jpeg", 0.8);

          $("#pMsg").textContent =
            "Photo ready. Save your profile to keep it.";

        } catch (error) {
          $("#pMsg").textContent =
            "Could not process that image.";

          console.error("ZFH profile photo error:", error);

        } finally {
          clearPhotoObjectUrl();
        }
      };

      img.onerror = () => {
        clearPhotoObjectUrl();

        $("#pMsg").textContent =
          "Could not open that image.";
      };

      img.src = photoObjectUrl;
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = $("#pName").value.trim();
      const contact = $("#pContact").value.trim();

      if (!name || !contact) {
        $("#pMsg").textContent =
          "Please complete both profile fields.";

        return;
      }

      profile = {
        name,
        contact,
        photo: photo || (profile && profile.photo) || "",
        out: false
      };

      editing = false;
      photo = "";

      form.reset();
      store();
    });

    $("#pEdit").addEventListener("click", () => {
      if (!profile) return;

      editing = true;

      $("#pName").value = profile.name;
      $("#pContact").value = profile.contact;
      $("#pMsg").textContent = "";

      show();
    });

    $("#pLog").addEventListener("click", () => {
      if (!profile) return;

      profile.out = !profile.out;
      editing = false;
      sure = false;

      store();
    });

    $("#pDelete").addEventListener("click", () => {
      if (!profile) return;

      if (!sure) {
        sure = true;

        $("#pMsg").textContent =
          "Are you sure? Tap delete again to confirm.";

        show();
        return;
      }

      profile = null;
      editing = false;
      photo = "";
      sure = false;

      form.reset();
      store();
    });

    accountButton.addEventListener("click", () => {
      show();

      if (!box.open) {
        box.showModal();
      }
    });

    $("#pClose").addEventListener("click", () => {
      sure = false;
      box.close();
      show();
    });

    [
      ["#pNotify", "zfhNotify"],
      ["#pBig", "zfhBig"],
      ["#pHide", "zfhHide"]
    ].forEach(([id, key]) => {
      $(id).addEventListener("change", (event) => {
        save(key, event.target.checked ? "yes" : "no");
        show();
      });
    });

    if (!$("#zfhProfileSettingsStyles")) {
      const style = document.createElement("style");

      style.id = "zfhProfileSettingsStyles";

      style.textContent = `

        .zfh-settings-group {
          margin: 18px 0;
          padding: 15px;
          background: var(--surface-soft, #F4F6F8);
          border: 1px solid var(--border, #E1E7ED);
          border-radius: 9px;
        }

        .zfh-settings-group h4 {
          margin: 0 0 12px;
          color: var(--text-primary, #14243A);
        }

        .zfh-settings-group label {
          display: flex;
          align-items: center;
          gap: 9px;
          margin: 12px 0;
          color: var(--text-primary, #14243A);
          font-size: 13px;
        }

        .zfh-settings-group input[type="checkbox"] {
          accent-color: var(--emerald, #16845B);
        }

      `;

      document.head.appendChild(style);
    }

    show();
  }


  /* ---------------------------------------------------------
     6. SAVED CONTENT
     --------------------------------------------------------- */

  function initSavedContent() {
    const savedList = $("#zfhSavedList");
    const savedCount = $("#zfhSavedCount");

    if (!savedList || !savedCount) return;

    const storageKey = "zfhSavedContent";

    let savedItems = [];

    try {
      const stored = JSON.parse(read(storageKey) || "[]");

      if (Array.isArray(stored)) {
        savedItems = stored.filter((item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.url === "string"
        );
      }
    } catch {
      savedItems = [];
    }

    // Faster saved-item lookups.
    const savedIds = new Set(
      savedItems.map((item) => item.id)
    );

    function rebuildSavedIds() {
      savedIds.clear();

      savedItems.forEach((item) => {
        savedIds.add(item.id);
      });
    }

    function storeSavedItems() {
      const success = save(
        storageKey,
        JSON.stringify(savedItems)
      );

      if (!success) {
        alert(
          "ZFH could not save this item. Your browser storage may be full."
        );
      }

      return success;
    }

    function getTitle(card) {
      return getCardTitle(card);
    }

    function getDestination(card) {
      const link = card.matches("a[href]")
        ? card
        : $("a[href]", card);

      if (link) {
        try {
          const destination = new URL(
            link.getAttribute("href"),
            location.href
          );

          if (
            destination.protocol === "http:" ||
            destination.protocol === "https:"
          ) {
            return destination.href;
          }
        } catch {
          // Continue to card destination.
        }
      }

      return location.href.split("#")[0] + "#" + card.id;
    }

    function makeCardId(card, index, title) {
      if (card.id) return card.id;

      card.id =
        "zfh-" +
        pageName().replace(".html", "") +
        "-" + makeSlug(title) +
        "-" + index;

      return card.id;
    }

    function isSaved(id) {
      return savedIds.has(id);
    }

    function updateBookmarkButton(button, active, title) {
      button.textContent = active ? "★ Saved" : "☆ Save";

      button.classList.toggle("is-saved", active);

      button.setAttribute("aria-pressed", String(active));

      button.setAttribute(
        "aria-label",
        active
          ? "Remove " + title + " from saved content"
          : "Save " + title
      );
    }

    function renderSavedList() {
      savedList.replaceChildren();

      savedCount.textContent = savedItems.length
        ? savedItems.length +
          (savedItems.length === 1 ? " saved item" : " saved items")
        : "You have no saved content yet.";

      if (!savedItems.length) {
        const message = document.createElement("p");

        message.textContent =
          "Use the Save buttons on content cards to keep useful items here.";

        savedList.append(message);
        return;
      }

      savedItems
        .slice()
        .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
        .forEach((item) => {
          const entry = document.createElement("div");
          entry.className = "zfh-saved-entry";

          const details = document.createElement("div");
          details.className = "zfh-saved-details";

          const title = document.createElement("strong");
          title.textContent = item.title;

          const type = document.createElement("small");
          type.textContent = item.type || "Saved content";

          const actions = document.createElement("div");
          actions.className = "zfh-saved-actions";

          const openLink = document.createElement("a");
          openLink.href = item.url;
          openLink.textContent = "Open";
          openLink.className = "zfh-saved-open";

          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.textContent = "Remove";
          removeButton.className = "zfh-saved-remove";

          removeButton.addEventListener("click", () => {
            savedItems = savedItems.filter(
              (saved) => saved.id !== item.id
            );

            rebuildSavedIds();

            if (storeSavedItems()) {
              renderSavedList();
              updateAllBookmarkButtons();
            }
          });

          details.append(title, type);
          actions.append(openLink, removeButton);
          entry.append(details, actions);

          savedList.append(entry);
        });
    }

    function updateAllBookmarkButtons() {
      $$(".zfh-save-button").forEach((button) => {
        const id = button.dataset.savedId;

        const card =
          button.closest(contentSelector) ||
          document.getElementById(id);

        if (!card) return;

        updateBookmarkButton(
          button,
          isSaved(id),
          getTitle(card)
        );
      });
    }

    function toggleSavedItem(card, button) {
      const id = button.dataset.savedId;
      const title = getTitle(card);

      if (isSaved(id)) {
        savedItems = savedItems.filter(
          (item) => item.id !== id
        );
      } else {
        savedItems.push({
          id,
          title,
          type: getContentType(card),
          url: getDestination(card),
          savedAt: Date.now()
        });
      }

      rebuildSavedIds();

      if (!storeSavedItems()) return;

      renderSavedList();

      updateBookmarkButton(
        button,
        isSaved(id),
        title
      );
    }

    function addBookmarkButtons() {
      $$(contentSelector).forEach((card, index) => {
        if (
          card.dataset.zfhSaveReady === "true" ||
          $(".zfh-save-button", card)
        ) {
          return;
        }

        const title = getTitle(card);
        const id = makeCardId(card, index, title);

        const button = document.createElement("button");

        button.type = "button";
        button.className = "zfh-save-button";
        button.dataset.savedId = id;

        updateBookmarkButton(button, isSaved(id), title);

        button.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();

          toggleSavedItem(card, button);
        });

        if (card.matches("a[href]")) {
          const wrapper = document.createElement("div");

          wrapper.className = "zfh-save-wrapper";

          card.parentNode.insertBefore(wrapper, card);

          wrapper.appendChild(card);
          wrapper.appendChild(button);

          card.dataset.zfhSaveReady = "true";

        } else {
          card.appendChild(button);
          card.dataset.zfhSaveReady = "true";
        }
      });
    }

    addBookmarkButtons();
    renderSavedList();

    if (!$("#zfhSavedStyles")) {
      const style = document.createElement("style");

      style.id = "zfhSavedStyles";

      style.textContent = `

        .zfh-save-wrapper {
          display: flex;
          flex-direction: column;
          min-width: 0;
          height: 100%;
        }

        .zfh-save-wrapper > .more-card {
          flex: 1 1 auto;
          width: 100%;
          box-sizing: border-box;
        }

        .zfh-save-wrapper > .zfh-save-button {
          align-self: flex-start;
        }

        .zfh-save-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          margin: 10px 0 4px;
          padding: 8px 13px;
          border: 1px solid #CBD5DF;
          border-radius: 7px;
          background: #FFFFFF;
          color: #14243A;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .zfh-save-button:hover {
          background: #E9F5EF;
          border-color: #16845B;
        }

        .zfh-save-button.is-saved {
          background: #E9F5EF;
          color: #116B49;
          border-color: #16845B;
        }

        .zfh-save-button:focus-visible,
        .zfh-saved-actions button:focus-visible,
        .zfh-saved-actions a:focus-visible {
          outline: 2px solid #16845B;
          outline-offset: 3px;
        }

        #zfhSavedList {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin: 12px 0 20px;
        }

        .zfh-saved-entry {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px;
          border: 1px solid #E1E7ED;
          border-radius: 8px;
          background: #F4F6F8;
        }

        .zfh-saved-details {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
          flex: 1;
        }

        .zfh-saved-details strong {
          color: #14243A;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .zfh-saved-details small {
          color: #64748B;
          font-size: 11px;
        }

        .zfh-saved-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .zfh-saved-actions a,
        .zfh-saved-actions button {
          padding: 7px 10px;
          border: 0;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .zfh-saved-open {
          background: #16845B;
          color: #FFFFFF;
          text-decoration: none;
        }

        .zfh-saved-remove {
          background: #E6EBF0;
          color: #14243A;
        }

        #zfhSavedCount {
          color: #64748B;
          font-size: 13px;
        }

        @media (max-width: 480px) {
          .zfh-saved-entry {
            align-items: flex-start;
          }

          .zfh-saved-actions {
            width: 100%;
          }

          .zfh-saved-actions a,
          .zfh-saved-actions button {
            flex: 1;
            text-align: center;
          }
        }

      `;

      document.head.appendChild(style);
    }
  }


  /* ---------------------------------------------------------
     7. RECENTLY VIEWED
     --------------------------------------------------------- */

  function initRecentlyViewed() {
    const recentList = $("#zfhRecentList");
    const recentCount = $("#zfhRecentCount");
    const clearButton = $("#zfhClearRecent");

    if (!recentList || !recentCount || !clearButton) return;

    const storageKey = "zfhRecentlyViewed";
    const maximumItems = 20;

    let recentItems = [];

    try {
      const stored = JSON.parse(read(storageKey) || "[]");

      if (Array.isArray(stored)) {
        recentItems = stored.filter((item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.url === "string"
        ).slice(0, maximumItems);
      }
    } catch {
      recentItems = [];
    }

    function storeRecentItems() {
      return save(storageKey, JSON.stringify(recentItems));
    }

    function recordViewedItem(card, link) {
      let destination;

      try {
        destination = new URL(
          link.getAttribute("href"),
          location.href
        );
      } catch {
        return;
      }

      if (
        destination.protocol !== "http:" &&
        destination.protocol !== "https:"
      ) {
        return;
      }

      const item = {
        id: destination.href,
        title: getCardTitle(card),
        type: getContentType(card),
        url: destination.href,
        viewedAt: Date.now()
      };

      recentItems = recentItems.filter(
        (existing) => existing.url !== item.url
      );

      recentItems.unshift(item);
      recentItems = recentItems.slice(0, maximumItems);

      if (storeRecentItems()) {
        renderRecentList();
      }
    }

    function renderRecentList() {
      recentList.replaceChildren();

      recentCount.textContent = recentItems.length
        ? recentItems.length +
          (recentItems.length === 1
            ? " recently viewed item"
            : " recently viewed items")
        : "You haven't viewed any content yet.";

      clearButton.disabled = recentItems.length === 0;

      if (!recentItems.length) {
        const message = document.createElement("p");

        message.textContent =
          "News, matches and business listings you open will appear here.";

        recentList.append(message);
        return;
      }

      recentItems.forEach((item) => {
        const entry = document.createElement("div");
        entry.className = "zfh-recent-entry";

        const details = document.createElement("div");
        details.className = "zfh-recent-details";

        const title = document.createElement("strong");
        title.textContent = item.title;

        const type = document.createElement("small");
        type.textContent = item.type || "Viewed content";

        const actions = document.createElement("div");
        actions.className = "zfh-recent-actions";

        const openLink = document.createElement("a");
        openLink.href = item.url;
        openLink.textContent = "Open";
        openLink.className = "zfh-recent-open";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.className = "zfh-recent-remove";

        removeButton.addEventListener("click", () => {
          recentItems = recentItems.filter(
            (recent) => recent.id !== item.id
          );

          if (storeRecentItems()) {
            renderRecentList();
          }
        });

        details.append(title, type);
        actions.append(openLink, removeButton);
        entry.append(details, actions);

        recentList.append(entry);
      });
    }

    document.addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof Element)) return;

      if (target.closest(".zfh-save-button")) return;

      const link = target.closest("a[href]");

      if (!link) return;

      const card = link.closest(contentSelector);

      if (!card || !card.contains(link)) return;

      recordViewedItem(card, link);
    }, true);

    clearButton.addEventListener("click", () => {
      if (!recentItems.length) return;

      const confirmed = window.confirm(
        "Are you sure you want to clear your recently viewed history?"
      );

      if (!confirmed) return;

      const previousItems = recentItems.slice();

      recentItems = [];

      if (storeRecentItems()) {
        renderRecentList();
      } else {
        recentItems = previousItems;
        renderRecentList();
      }
    });

    renderRecentList();

    if (!$("#zfhRecentStyles")) {
      const style = document.createElement("style");

      style.id = "zfhRecentStyles";

      style.textContent = `

        #zfhRecentList {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin: 12px 0;
        }

        .zfh-recent-entry {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 12px;
          border: 1px solid #E1E7ED;
          border-radius: 8px;
          background: #F4F6F8;
        }

        .zfh-recent-details {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
          flex: 1;
        }

        .zfh-recent-details strong {
          color: #14243A;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .zfh-recent-details small {
          color: #64748B;
          font-size: 11px;
        }

        .zfh-recent-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .zfh-recent-actions a,
        .zfh-recent-actions button {
          padding: 7px 10px;
          border: 0;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
        }

        .zfh-recent-open {
          background: #16845B;
          color: #FFFFFF;
        }

        .zfh-recent-remove {
          background: #E6EBF0;
          color: #14243A;
        }

        #zfhRecentCount {
          color: #64748B;
          font-size: 13px;
        }

        #zfhClearRecent {
          padding: 9px 13px;
          margin: 4px 0 20px;
          border: 1px solid #CBD5DF;
          border-radius: 7px;
          background: #FFFFFF;
          color: #14243A;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        #zfhClearRecent:hover:not(:disabled) {
          background: #F4F6F8;
        }

        #zfhClearRecent:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .zfh-recent-actions button:focus-visible,
        .zfh-recent-actions a:focus-visible,
        #zfhClearRecent:focus-visible {
          outline: 2px solid #16845B;
          outline-offset: 3px;
        }

        @media (max-width: 480px) {
          .zfh-recent-entry {
            align-items: flex-start;
          }

          .zfh-recent-actions {
            width: 100%;
          }

          .zfh-recent-actions a,
          .zfh-recent-actions button {
            flex: 1;
            text-align: center;
          }
        }

      `;

      document.head.appendChild(style);
    }
  }


  /* ---------------------------------------------------------
     8. WEBSITE-WIDE SEARCH
     PERFORMANCE UPDATE

     - No search indexing during normal page loading.
     - Index is built only when the visitor opens search.
     - Set prevents expensive repeated duplicate checks.
     - Search results use preprocessed lowercase text.
     --------------------------------------------------------- */

  function initSearch() {
    const button = $(".search-button");
    const header = $(".site-header");

    if (!button || !header) return;

    const searchableSelector = [
      ".match-card",
      ".match-page-card",
      ".news-card",
      ".news-featured-card",
      ".business-card",
      ".business-listing-card",
      ".more-card",
      ".destination-item",
      ".competition-card"
    ].join(",");

    const pageFiles = [
      "index.html",
      "news.html",
      "matches.html",
      "business.html",
      "more.html"
    ];

    let panel = null;
    let searchIndex = [];
    let indexedKeys = new Set();
    let indexReady = false;
    let indexPromise = null;

    function getTitle(item) {
      const heading = $("h1,h2,h3,h4,strong", item);

      return heading
        ? heading.textContent.trim()
        : "View content";
    }

    function getPageLabel(file) {
      const labels = {
        "index.html": "Home",
        "news.html": "News",
        "matches.html": "Matches",
        "business.html": "Business",
        "more.html": "More"
      };

      return labels[file] || "ZFH";
    }

    function getSearchTarget(file, itemIndex) {
      return "zfh-search-" +
        file.replace(".html", "") +
        "-" + itemIndex;
    }

    function addPageToIndex(doc, file, isCurrentPage = false) {
      const items = $$(searchableSelector, doc);

      items.forEach((item, itemIndex) => {
        const title = getTitle(item);

        const content = item.textContent
          .replace(/\s+/g, " ")
          .trim();

        if (!content || content.length < 3) return;

        const target = getSearchTarget(file, itemIndex);
        const key = file + "|" + target;

        if (indexedKeys.has(key)) return;

        indexedKeys.add(key);

        // Only the actual current document needs scroll targets.
        if (isCurrentPage) {
          item.dataset.zfhSearchTarget = target;
        }

        searchIndex.push({
          title,
          titleLower: title.toLowerCase(),
          content,
          searchableText: (title + " " + content).toLowerCase(),
          file,
          page: getPageLabel(file),
          category: item.dataset.businessCategory || "",
          target
        });
      });
    }

    async function buildSearchIndex() {
      if (indexReady) return;

      if (indexPromise) {
        return indexPromise;
      }

      indexPromise = (async () => {
        searchIndex = [];
        indexedKeys.clear();

        const currentPage = pageName();

        addPageToIndex(document, currentPage, true);

        const otherPages = pageFiles.filter(
          (file) => file !== currentPage
        );

        await Promise.all(
          otherPages.map(async (file) => {
            try {
              const response = await fetch(file, {
                credentials: "same-origin"
              });

              if (!response.ok) {
                throw new Error("Could not load " + file);
              }

              const html = await response.text();

              const parser = new DOMParser();

              const doc = parser.parseFromString(
                html,
                "text/html"
              );

              addPageToIndex(doc, file, false);

            } catch (error) {
              console.warn(
                "ZFH search could not index:",
                file,
                error
              );
            }
          })
        );

        indexReady = true;
      })();

      try {
        await indexPromise;
      } finally {
        indexPromise = null;
      }
    }

    function showMessage(resultsBox, message) {
      resultsBox.replaceChildren();

      const paragraph = document.createElement("p");

      paragraph.className = "zfh-search-message";
      paragraph.textContent = message;

      resultsBox.append(paragraph);
    }

    function findResults(query) {
      const q = query.trim().toLowerCase();

      if (!q) return [];

      const words = q.split(/\s+/).filter(Boolean);

      return searchIndex
        .map((item) => {
          const matchedWords = words.filter((word) =>
            item.searchableText.includes(word)
          );

          const allWordsMatched =
            matchedWords.length === words.length;

          const exactPhrase =
            item.searchableText.includes(q);

          let score = matchedWords.length;

          if (allWordsMatched) score += 3;
          if (exactPhrase) score += 5;

          if (item.titleLower.includes(q)) {
            score += 5;
          }

          return { item, score };
        })
        .filter((result) => result.score > 0)
        .sort((a, b) => {
          if (a.score !== b.score) {
            return b.score - a.score;
          }

          return a.item.title.localeCompare(b.item.title);
        })
        .slice(0, 10)
        .map((result) => result.item);
    }

    function render(query, resultsBox) {
      resultsBox.replaceChildren();

      const q = query.trim().toLowerCase();

      if (!q) {
        showMessage(
          resultsBox,
          "Search for teams, matches, news, businesses or opportunities."
        );

        return;
      }

      if (!indexReady) {
        showMessage(resultsBox, "Preparing website search...");
        return;
      }

      const found = findResults(q);

      if (!found.length) {
        showMessage(
          resultsBox,
          "No matching content found. Try another search."
        );

        return;
      }

      found.forEach((item) => {
        const result = document.createElement("a");

        result.className = "zfh-search-result";

        const destination = new URL(
          item.file,
          location.href
        );

        destination.searchParams.set("zfhSearch", q);
        destination.searchParams.set("zfhTarget", item.target);

        result.href =
          destination.pathname +
          destination.search +
          destination.hash;

        const title = document.createElement("strong");
        title.textContent = item.title;

        const details = document.createElement("small");

        details.textContent =
          item.page +
          (item.category ? " · " + item.category : "");

        result.append(title, details);

        resultsBox.append(result);
      });
    }

    function close() {
      if (panel) {
        panel.remove();
      }

      panel = null;

      button.setAttribute("aria-expanded", "false");
    }

    function getPanelAnchor() {
      const navigationSlot = $("#zfhNavigation");

      if (
        navigationSlot &&
        !header.contains(navigationSlot)
      ) {
        return navigationSlot;
      }

      return header;
    }

    async function open() {
      if (panel) {
        close();
        return;
      }

      const anchor = getPanelAnchor();

      anchor.insertAdjacentHTML("afterend", `

        <section
          class="zfh-search-panel"
          aria-label="Website search"
        >

          <form class="zfh-search-form" role="search">

            <input
              type="search"
              aria-label="Search the ZFH website"
              placeholder="Search football, news, businesses..."
              autocomplete="off"
            >

            <button type="submit">Search</button>

            <button type="button" class="zfh-search-close">
              Close
            </button>

          </form>

          <div
            class="zfh-search-results"
            aria-live="polite"
          ></div>

        </section>

      `);

      panel = anchor.nextElementSibling;

      button.setAttribute("aria-expanded", "true");

      const activePanel = panel;
      const input = $("input", activePanel);
      const resultsBox = $(".zfh-search-results", activePanel);

      input.addEventListener("input", () => {
        render(input.value, resultsBox);
      });

      $("form", activePanel).addEventListener("submit", (event) => {
        event.preventDefault();
        render(input.value, resultsBox);
      });

      $(".zfh-search-close", activePanel).addEventListener(
        "click",
        close
      );

      input.focus();

      showMessage(resultsBox, "Preparing website search...");

      await buildSearchIndex();

      if (panel === activePanel && activePanel.isConnected) {
        render(input.value, resultsBox);
      }
    }

    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", open);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        close();
      }
    });

    // Search indexing is intentionally not started here.
    // It starts only when a visitor opens the search panel.

    const params = new URLSearchParams(location.search);

    const incomingSearch = params.get("zfhSearch");
    const incomingTarget = params.get("zfhTarget");

    if (incomingSearch) {
      requestAnimationFrame(() => {
        let match = null;

        if (incomingTarget) {
          match = $$("[data-zfh-search-target]").find(
            (item) =>
              item.dataset.zfhSearchTarget === incomingTarget
          ) || null;
        }

        if (!match) {
          const query = incomingSearch.toLowerCase();

          match = $$(searchableSelector).find((item) =>
            item.textContent.toLowerCase().includes(query)
          ) || null;
        }

        if (match) {
          match.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });

          match.classList.add("zfh-search-highlight");

          setTimeout(() => {
            match.classList.remove("zfh-search-highlight");
          }, 2500);
        }

        params.delete("zfhSearch");
        params.delete("zfhTarget");

        const cleanUrl =
          location.pathname +
          (params.toString() ? "?" + params.toString() : "") +
          location.hash;

        history.replaceState({}, "", cleanUrl);
      });
    }

    if (!$("#zfhSearchStyles")) {
      const style = document.createElement("style");

      style.id = "zfhSearchStyles";

      style.textContent = `

        .zfh-search-panel {
          position: relative;
          z-index: 90;
          width: 100%;
          padding: 18px 5%;
          background: #FFFFFF;
          border-bottom: 1px solid #E1E7ED;
          box-shadow: 0 5px 15px rgba(0,0,0,.07);
          box-sizing: border-box;
        }

        .zfh-search-form {
          display: flex;
          align-items: center;
          gap: 10px;
          max-width: 1000px;
          margin: 0 auto;
        }

        .zfh-search-form input {
          flex: 1;
          min-width: 0;
          padding: 12px 14px;
          border: 1px solid #CBD5DF;
          border-radius: 8px;
          font: inherit;
        }

        .zfh-search-form button {
          padding: 12px 17px;
          border: 0;
          border-radius: 8px;
          background: #16845B;
          color: #FFFFFF;
          font-weight: 700;
          cursor: pointer;
        }

        .zfh-search-form .zfh-search-close {
          background: #E9EEF2;
          color: #14243A;
        }

        .zfh-search-results {
          max-width: 1000px;
          margin: 12px auto 0;
        }

        .zfh-search-result {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 12px;
          margin-bottom: 6px;
          text-decoration: none;
          color: #14243A;
          background: #F4F6F8;
          border-radius: 8px;
        }

        .zfh-search-result:hover,
        .zfh-search-result:focus-visible {
          background: #E9F5EF;
        }

        .zfh-search-result:focus-visible {
          outline: 2px solid #16845B;
          outline-offset: 2px;
        }

        .zfh-search-result strong {
          font-size: 14px;
        }

        .zfh-search-result small {
          color: #64748B;
          font-size: 12px;
        }

        .zfh-search-message {
          color: #64748B;
          text-align: center;
          padding: 12px;
        }

        .zfh-search-highlight {
          outline: 3px solid #16845B !important;
          outline-offset: 4px;
          border-radius: 8px;
        }

        @media (max-width: 520px) {
          .zfh-search-form {
            flex-wrap: wrap;
          }

          .zfh-search-form input {
            flex-basis: 100%;
          }

          .zfh-search-form button {
            flex: 1;
          }
        }

      `;

      document.head.appendChild(style);
    }
  }


  /* ---------------------------------------------------------
     9. HOMEPAGE MATCH TABS
     --------------------------------------------------------- */

  function initMatchTabs() {
    const tabs = $$(".match-tab, .match-tabs [data-status]");
    const cards = $$(".match-card");
    const grid = $(".match-grid");

    if (!tabs.length || !grid || !cards.length) return;

    let empty = $(".match-empty");

    if (!empty) {
      empty = document.createElement("p");

      empty.className = "match-empty";
      empty.textContent =
        "There are no matches in this category yet.";

      empty.hidden = true;

      grid.after(empty);
    }

    function filterMatches(status) {
      let visibleCount = 0;

      cards.forEach((card) => {
        const visible = card.dataset.status === status;

        card.hidden = !visible;

        if (visible) visibleCount++;
      });

      empty.hidden = visibleCount > 0;
    }

    tabs.forEach((tab) => {
      tab.setAttribute("aria-pressed", "false");

      tab.addEventListener("click", () => {
        tabs.forEach((item) => {
          const active = item === tab;

          item.classList.toggle("active", active);
          item.setAttribute("aria-pressed", String(active));
        });

        filterMatches(tab.dataset.status);
      });
    });

    const activeTab = tabs.find((tab) =>
      tab.classList.contains("active")
    ) || tabs[0];

    activeTab.classList.add("active");
    activeTab.setAttribute("aria-pressed", "true");

    filterMatches(activeTab.dataset.status);
  }


  /* ---------------------------------------------------------
     10. NEWS CATEGORY FILTER
     --------------------------------------------------------- */

  function initNewsFilter() {
    const filters = $$("[data-news-filter]");
    const cards = $$("[data-news-category]");
    const emptyMessage = $("#newsFilterEmpty");

    if (!filters.length || !cards.length || !emptyMessage) return;

    function selectFilter(filter) {
      const selectedCategory = filter.dataset.newsFilter;
      let visibleCount = 0;

      filters.forEach((item) => {
        const active = item === filter;

        item.classList.toggle("active", active);

        if (active) {
          item.setAttribute("aria-current", "true");
        } else {
          item.removeAttribute("aria-current");
        }
      });

      cards.forEach((card) => {
        const matches =
          selectedCategory === "all" ||
          card.dataset.newsCategory === selectedCategory;

        card.hidden = !matches;

        if (matches) visibleCount++;
      });

      emptyMessage.hidden = visibleCount > 0;
    }

    filters.forEach((filter) => {
      filter.addEventListener("click", (event) => {
        event.preventDefault();

        selectFilter(filter);

        const newsSection = $("#news");

        if (newsSection) {
          newsSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }
      });
    });

    const activeFilter = filters.find((filter) =>
      filter.classList.contains("active")
    ) || filters[0];

    selectFilter(activeFilter);
  }


  /* ---------------------------------------------------------
     11. BUSINESS SEARCH AND CATEGORY FILTER
     --------------------------------------------------------- */

  function initBusinessSearch() {
    const searchInput = $("#businessSearch");
    const searchButton = $("#businessSearchButton");

    const categoryButtons = $$(
      "button[data-business-category]"
    );

    const businessCards = $$(".business-listing-card");

    const emptyMessage = $("#businessEmptyMessage");
    const searchMessage = $("#businessSearchMessage");

    if (
      !searchInput ||
      !businessCards.length ||
      !categoryButtons.length
    ) return;

    let selectedCategory = "all";

    function filterBusinesses() {
      const searchTerm = searchInput.value
        .trim()
        .toLowerCase();

      let visibleCount = 0;

      businessCards.forEach((card) => {
        const name = (
          card.dataset.businessName || ""
        ).toLowerCase();

        const category =
          card.dataset.businessCategory || "";

        const cardText = card.textContent.toLowerCase();

        const matchesSearch =
          !searchTerm ||
          name.includes(searchTerm) ||
          cardText.includes(searchTerm);

        const matchesCategory =
          selectedCategory === "all" ||
          category === selectedCategory;

        const isVisible = matchesSearch && matchesCategory;

        card.hidden = !isVisible;

        if (isVisible) visibleCount++;
      });

      if (emptyMessage) {
        emptyMessage.hidden = visibleCount !== 0;
      }

      if (searchMessage) {
        if (visibleCount === 0) {
          searchMessage.textContent =
            "No matching businesses found. Try another search.";
        } else if (!searchTerm && selectedCategory === "all") {
          searchMessage.textContent =
            "Browse the businesses listed below.";
        } else {
          searchMessage.textContent =
            visibleCount + " business listing(s) found.";
        }
      }
    }

    function selectCategory(button) {
      selectedCategory =
        button.dataset.businessCategory || "all";

      categoryButtons.forEach((item) => {
        const active = item === button;

        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      filterBusinesses();
    }

    const initialCategory = categoryButtons.find((button) =>
      button.classList.contains("active")
    );

    if (initialCategory) {
      selectedCategory =
        initialCategory.dataset.businessCategory || "all";
    }

    categoryButtons.forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        selectCategory(button);
      });
    });

    if (searchButton) {
      searchButton.addEventListener("click", (event) => {
        event.preventDefault();
        filterBusinesses();
      });
    }

    searchInput.addEventListener("input", filterBusinesses);

    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        filterBusinesses();
      }
    });

    categoryButtons.forEach((button) => {
      const active =
        (button.dataset.businessCategory || "all") ===
        selectedCategory;

      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    filterBusinesses();
  }


  /* ---------------------------------------------------------
     12. TOP STORY CAROUSEL
     --------------------------------------------------------- */

  function initTopStoryCarousel() {
    const carousel = $("#zfhTopCarousel");

    if (!carousel) return;

    const slides = $$("[data-top-slide]", carousel);
    const dots = $$("[data-top-dot]", carousel);

    const previousButton = $(".zfh-top-previous", carousel);
    const nextButton = $(".zfh-top-next", carousel);
    const pauseButton = $(".zfh-top-pause", carousel);

    if (!slides.length) return;

    let currentIndex = Math.max(
      0,
      slides.findIndex((slide) =>
        slide.classList.contains("active")
      )
    );

    let paused = false;
    let hovering = false;
    let focused = false;
    let rotation = null;

    const rotationDelay = 6000;

    function showSlide(index) {
      currentIndex =
        (index + slides.length) % slides.length;

      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === currentIndex;

        slide.classList.toggle("active", active);

        slide.setAttribute("aria-hidden", String(!active));

        if (active) {
          slide.removeAttribute("inert");
        } else {
          slide.setAttribute("inert", "");
        }
      });

      dots.forEach((dot) => {
        const active =
          Number(dot.dataset.topDot) === currentIndex;

        dot.classList.toggle("active", active);

        dot.setAttribute("aria-current", String(active));
      });
    }

    function stopRotation() {
      if (rotation !== null) {
        clearInterval(rotation);
        rotation = null;
      }
    }

    function startRotation() {
      stopRotation();

      if (
        paused ||
        hovering ||
        focused ||
        document.hidden ||
        slides.length < 2
      ) {
        return;
      }

      rotation = setInterval(() => {
        showSlide(currentIndex + 1);
      }, rotationDelay);
    }

    function resetRotation() {
      stopRotation();
      startRotation();
    }

    function updatePauseButton() {
      if (!pauseButton) return;

      pauseButton.setAttribute("aria-pressed", String(paused));

      pauseButton.setAttribute(
        "aria-label",
        paused
          ? "Resume automatic story rotation"
          : "Pause automatic story rotation"
      );

      const icon = $("span", pauseButton);

      if (icon) {
        icon.textContent = paused ? "▶" : "Ⅱ";
      }
    }

    if (previousButton) {
      previousButton.addEventListener("click", () => {
        showSlide(currentIndex - 1);
        resetRotation();
      });
    }

    if (nextButton) {
      nextButton.addEventListener("click", () => {
        showSlide(currentIndex + 1);
        resetRotation();
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const index = Number(dot.dataset.topDot);

        if (
          !Number.isInteger(index) ||
          index < 0 ||
          index >= slides.length
        ) {
          return;
        }

        showSlide(index);
        resetRotation();
      });
    });

    if (pauseButton) {
      pauseButton.addEventListener("click", () => {
        paused = !paused;

        updatePauseButton();

        if (paused) {
          stopRotation();
        } else {
          startRotation();
        }
      });
    }

    carousel.addEventListener("mouseenter", () => {
      hovering = true;
      stopRotation();
    });

    carousel.addEventListener("mouseleave", () => {
      hovering = false;
      startRotation();
    });

    carousel.addEventListener("focusin", () => {
      focused = true;
      stopRotation();
    });

    carousel.addEventListener("focusout", (event) => {
      if (!carousel.contains(event.relatedTarget)) {
        focused = false;
        startRotation();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopRotation();
      } else {
        startRotation();
      }
    });

    window.addEventListener("pagehide", stopRotation, {
      once: true
    });

    showSlide(currentIndex);
    updatePauseButton();
    startRotation();
  }


  /* ---------------------------------------------------------
     13. BUSINESS HUB WIDGET
     --------------------------------------------------------- */

  function initBusinessWidget() {
    const widget = $("aside.business-widget");

    if (!widget) return;

    const isBusinessProfile =
      document.body.classList.contains("business-profile-page") ||
      document.body.hasAttribute("data-business-profile") ||
      !!widget.closest("[data-business-profile]");

    if (isBusinessProfile) {
      widget.remove();
      return;
    }

    const title = $("strong", widget);
    const description = $("small", widget);
    const link = $("a", widget);

    if (!title || !description || !link) return;

    const slides = [
      {
        type: "football",
        title: "Latest Football News",
        description: "Keep up with the latest football stories.",
        url: "news.html",
        action: "Read News"
      },
      {
        type: "business",
        title: "Discover Local Businesses",
        description: "Explore businesses featured on ZFH.",
        url: "business.html",
        action: "Explore"
      },
      {
        type: "football",
        title: "Football Match Centre",
        description: "Explore fixtures and match information.",
        url: "matches.html",
        action: "View Matches"
      },
      {
        type: "business",
        title: "Marketplace & Opportunities",
        description: "Discover products, services and opportunities.",
        url: "more.html#marketplace",
        action: "Discover"
      }
    ];

    let currentIndex = 0;
    let rotation = null;

    let controls = $(".widget-controls", widget);

    if (!controls) {
      controls = document.createElement("div");

      controls.className = "widget-controls";

      controls.setAttribute(
        "aria-label",
        "Promotion controls"
      );

      controls.innerHTML = `
        <button
          type="button"
          class="widget-control widget-previous"
          aria-label="Previous promotion"
          title="Previous promotion"
        >‹</button>

        <button
          type="button"
          class="widget-control widget-next"
          aria-label="Next promotion"
          title="Next promotion"
        >›</button>
      `;

      link.before(controls);
    }

    const previousButton = $(".widget-previous", controls);
    const nextButton = $(".widget-next", controls);

    if (!previousButton || !nextButton) return;

    if (!$("#zfhWidgetV13Styles")) {
      const style = document.createElement("style");

      style.id = "zfhWidgetV13Styles";

      style.textContent = `

        aside.business-widget {
          box-sizing: border-box;
        }

        aside.business-widget .business-widget-copy {
          min-width: 0;
          flex: 1 1 auto;
        }

        aside.business-widget .business-widget-copy strong {
          display: block;
          line-height: 1.35;
        }

        aside.business-widget .business-widget-copy small {
          display: block;
          line-height: 1.4;
        }

        aside.business-widget .widget-controls {
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          justify-content: center;
          gap: 5px;
          margin: 0 8px;
        }

        aside.business-widget .widget-control {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 27px;
          height: 27px;
          padding: 0;
          border: 1px solid rgba(255,255,255,.35);
          border-radius: 50%;
          background: rgba(255,255,255,.12);
          color: #FFFFFF;
          font-family: inherit;
          font-size: 19px;
          line-height: 1;
          cursor: pointer;
          transition:
            background .2s ease,
            border-color .2s ease;
        }

        aside.business-widget .widget-control:hover {
          background: rgba(255,255,255,.25);
          border-color: rgba(255,255,255,.7);
        }

        aside.business-widget .widget-control:focus-visible {
          outline: 2px solid #FFFFFF;
          outline-offset: 3px;
        }

        aside.business-widget[data-widget-type="football"] {
          border-left: 4px solid #E6A23C;
        }

        aside.business-widget[data-widget-type="business"] {
          border-left: 4px solid #16845B;
        }

        @media (max-width: 480px) {
          aside.business-widget {
            min-width: 0;
            max-width: calc(100vw - 24px);
            right: 12px;
            bottom: 12px;
            gap: 5px;
            padding: 9px 10px;
          }

          aside.business-widget .business-widget-copy strong {
            font-size: 11px;
          }

          aside.business-widget .business-widget-copy small {
            font-size: 9px;
          }

          aside.business-widget .widget-controls {
            gap: 3px;
            margin: 0 4px;
          }

          aside.business-widget .widget-control {
            width: 24px;
            height: 24px;
            font-size: 17px;
          }

          aside.business-widget > a {
            flex: 0 0 auto;
            font-size: 10px;
            white-space: nowrap;
          }
        }

      `;

      document.head.appendChild(style);
    }

    function showSlide() {
      const slide = slides[currentIndex];

      title.textContent = slide.title;
      description.textContent = slide.description;

      link.href = slide.url;
      link.textContent = slide.action + " →";

      widget.dataset.widgetType = slide.type;

      widget.setAttribute(
        "aria-label",
        slide.type === "football"
          ? "Football discovery widget"
          : "Business promotion widget"
      );
    }

    function nextSlide() {
      currentIndex =
        (currentIndex + 1) % slides.length;

      showSlide();
    }

    function previousSlide() {
      currentIndex =
        (currentIndex - 1 + slides.length) % slides.length;

      showSlide();
    }

    function stopRotation() {
      if (rotation !== null) {
        clearInterval(rotation);
        rotation = null;
      }
    }

    function startRotation() {
      stopRotation();

      if (document.hidden) return;

      rotation = setInterval(nextSlide, 20000);
    }

    previousButton.addEventListener("click", () => {
      previousSlide();
      startRotation();
    });

    nextButton.addEventListener("click", () => {
      nextSlide();
      startRotation();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopRotation();
      } else {
        startRotation();
      }
    });

    window.addEventListener("pagehide", stopRotation, {
      once: true
    });

    showSlide();
    startRotation();
  }


  /* ---------------------------------------------------------
     14. START APPLICATION
     --------------------------------------------------------- */

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {
      once: true
    });
  } else {
    start();
  }

})();


/* ---------------------------------------------------------
   15. MOVE THEME SELECTOR INTO SETTINGS
   --------------------------------------------------------- */

(() => {
  function moveTheme() {
    const group = document.querySelector(".zfh-settings-group");

    if (!group) return;

    let select = document.getElementById("zfhThemeSelect");

    if (!select) {
      select = document.createElement("select");
      select.id = "zfhThemeSelect";

      select.innerHTML = `
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="black">Black</option>
      `;
    }

    document
      .querySelectorAll('label[for="zfhThemeSelect"]')
      .forEach((label) => label.remove());

    // Avoid creating duplicate theme rows.
    let row = document.getElementById("zfhThemeRow");

    if (!row) {
      row = document.createElement("label");
      row.id = "zfhThemeRow";
      row.append("Theme ");
      row.append(select);
      group.prepend(row);
    } else if (!row.contains(select)) {
      row.append(select);
    }

    select.style.cssText =
      "padding:6px 10px; color:#14243A; background:#fff;";

    select.value =
      document.documentElement.dataset.theme || "light";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", moveTheme, {
      once: true
    });
  } else {
    moveTheme();
  }
})();


/* ---------------------------------------------------------
   16. KEEP NAVIGATION BELOW THE HEADER ROW
   --------------------------------------------------------- */

(() => {
  function placeNav() {
    const header = document.querySelector(".site-header");
    const nav = document.getElementById("zfhNavigation");

    if (header && nav && nav.parentElement !== header) {
      header.append(nav);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", placeNav, {
      once: true
    });
  } else {
    placeNav();
  }
})();


/* ---------------------------------------------------------
   17. SWIPE LEFT OR RIGHT TO CHANGE PAGES
   --------------------------------------------------------- */

(() => {
  const pages = [
    "index.html",
    "news.html",
    "matches.html",
    "business.html",
    "more.html"
  ];

  let start = null;

  window.addEventListener("pageshow", () => {
    try {
      const theme = localStorage.getItem("zfhTheme") || "light";

      if (["light", "dark", "black"].includes(theme)) {
        document.documentElement.dataset.theme = theme;
      }

      const select = document.getElementById("zfhThemeSelect");

      if (select) {
        select.value =
          document.documentElement.dataset.theme || "light";
      }
    } catch {
      // Theme remains at its default if storage is unavailable.
    }
  });

  document.addEventListener("touchstart", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      start = null;
      return;
    }

    const skip = target.closest(
      ".zfh-tabs, #zfhTopCarousel, dialog, input, textarea, select, aside.business-widget"
    );

    const touch = event.touches[0];

    start = skip || event.touches.length > 1
      ? null
      : {
          x: touch.clientX,
          y: touch.clientY,
          time: Date.now()
        };
  }, { passive: true });

  document.addEventListener("touchend", (event) => {
    if (!start) return;

    const touch = event.changedTouches[0];

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    const quick = Date.now() - start.time < 600;

    start = null;

    if (
      !quick ||
      Math.abs(dx) < 80 ||
      Math.abs(dx) < Math.abs(dy) * 2
    ) {
      return;
    }

    const current =
      location.pathname.split("/").pop() || "index.html";

    const index = pages.indexOf(current);

    if (index === -1) return;

    const next = pages[index + (dx < 0 ? 1 : -1)];

    if (next) {
      location.href = next;
    }
  }, { passive: true });
})();