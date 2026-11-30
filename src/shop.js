
import { WEAPON_CATEGORIES } from "./config.js";

const SHOP_CONFIG = {
  pageSize: 20,
  maxWeapons: 1000,
  currency: "$"
};

export class ShopSystem {
  constructor({
    weaponSystem,
    hud = null,
    onPurchase = null,
    onEquip = null
  } = {}) {
    if (!weaponSystem) {
      throw new Error(
        "ShopSystem requires a weaponSystem."
      );
    }

    this.weaponSystem = weaponSystem;
    this.hud = hud;

    this.onPurchase = onPurchase;
    this.onEquip = onEquip;

    this.weapons = [];
    this.filteredWeapons = [];

    this.selectedWeapon = null;

    this.currentPage = 0;
    this.currentCategory = "All";
    this.searchQuery = "";

    this.isOpen = false;

    this.panel = document.getElementById("shopPanel");

    if (!this.panel) {
      this.panel = document.createElement("section");
      this.panel.id = "shopPanel";
      document.body.appendChild(this.panel);
    }

    this.createInterface();
    this.loadCatalogue();
    this.bindEvents();

    this.close();
  }

  // ------------------------------------
  // INTERFACE CREATION
  // ------------------------------------

  createInterface() {
    this.panel.innerHTML = "";

    Object.assign(this.panel.style, {
      position: "fixed",
      inset: "4%",
      zIndex: "1000",
      background: "rgba(10, 15, 22, 0.98)",
      color: "#ffffff",
      border: "1px solid rgba(255,255,255,0.16)",
      borderRadius: "14px",
      padding: "20px",
      overflow: "hidden",
      display: "none",
      flexDirection: "column",
      fontFamily: "Arial, sans-serif",
      boxSizing: "border-box"
    });

    const header = document.createElement("div");

    Object.assign(header.style, {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "12px",
      flexWrap: "wrap",
      marginBottom: "15px"
    });

    const heading = document.createElement("div");

    heading.innerHTML = `
      <div style="
        font-size:12px;
        color:#70aaff;
        letter-spacing:3px;
        font-weight:bold;
      ">KRITHIK TPS WAR</div>

      <h2 style="
        margin:5px 0;
        font-size:25px;
      ">WEAPON ARMOURY</h2>

      <div style="
        color:#9ba8b9;
        font-size:12px;
      ">Choose your weapon. Prepare for battle.</div>
    `;

    this.cashDisplay = document.createElement("div");

    Object.assign(this.cashDisplay.style, {
      fontSize: "17px",
      color: "#65e6a2",
      fontWeight: "bold"
    });

    this.closeButton = document.createElement("button");
    this.closeButton.textContent = "✕ CLOSE";

    Object.assign(this.closeButton.style, {
      background: "#8d2934",
      color: "white",
      border: "none",
      padding: "11px 16px",
      borderRadius: "6px",
      cursor: "pointer",
      fontWeight: "bold"
    });

    header.append(
      heading,
      this.cashDisplay,
      this.closeButton
    );

    this.panel.appendChild(header);

    // Search and categories

    const filters = document.createElement("div");

    Object.assign(filters.style, {
      display: "flex",
      gap: "10px",
      flexWrap: "wrap",
      marginBottom: "14px"
    });

    this.searchInput = document.createElement("input");

    this.searchInput.type = "search";
    this.searchInput.placeholder = "Search weapons...";

    Object.assign(this.searchInput.style, {
      flex: "1",
      minWidth: "160px",
      padding: "12px",
      borderRadius: "6px",
      border: "1px solid #39485a",
      background: "#182331",
      color: "white",
      fontSize: "14px"
    });

    this.categorySelect = document.createElement("select");

    const categories = [
      "All",
      ...WEAPON_CATEGORIES
    ];

    for (const category of categories) {
      const option = document.createElement("option");

      option.value = category;
      option.textContent = category;

      this.categorySelect.appendChild(option);
    }

    Object.assign(this.categorySelect.style, {
      minWidth: "180px",
      padding: "12px",
      borderRadius: "6px",
      border: "1px solid #39485a",
      background: "#182331",
      color: "white"
    });

    filters.append(
      this.searchInput,
      this.categorySelect
    );

    this.panel.appendChild(filters);

    // Main shop layout

    const content = document.createElement("div");

    Object.assign(content.style, {
      display: "grid",
      gridTemplateColumns: "minmax(0, 1.6fr) minmax(230px, 0.8fr)",
      gap: "15px",
      flex: "1",
      minHeight: "0"
    });

    this.weaponList = document.createElement("div");

    Object.assign(this.weaponList.style, {
      overflowY: "auto",
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(165px, 1fr))",
      gap: "10px",
      alignContent: "start",
      paddingRight: "5px"
    });

    // Selected weapon information

    this.detailsPanel = document.createElement("div");

    Object.assign(this.detailsPanel.style, {
      background: "#172230",
      border: "1px solid #34475b",
      borderRadius: "10px",
      padding: "17px",
      overflowY: "auto"
    });

    this.detailsPanel.innerHTML = `
      <div style="
        color:#70aaff;
        font-size:11px;
        letter-spacing:2px;
      ">SELECTED WEAPON</div>

      <h2 id="shopSelectedName" style="margin-top:12px">
        Select a weapon
      </h2>

      <p id="shopSelectedCategory" style="color:#9ba8b9">
        Choose from the catalogue.
      </p>

      <div id="shopWeaponStats" style="margin-top:20px"></div>

      <div id="shopWeaponPrice" style="
        font-size:25px;
        color:#65e6a2;
        font-weight:bold;
        margin:20px 0;
      "></div>

      <button id="shopBuyButton" style="
        width:100%;
        padding:14px;
        background:#1769c2;
        color:white;
        border:none;
        border-radius:7px;
        font-weight:bold;
        font-size:15px;
        cursor:pointer;
      ">SELECT A WEAPON</button>

      <p id="shopHint" style="
        font-size:12px;
        color:#9ba8b9;
        line-height:1.6;
        margin-top:12px;
      ">
        Select a weapon to see its specifications.
      </p>
    `;

    content.append(
      this.weaponList,
      this.detailsPanel
    );

    this.panel.appendChild(content);

    // Pagination

    const footer = document.createElement("div");

    Object.assign(footer.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "18px",
      paddingTop: "14px"
    });

    this.previousButton = document.createElement("button");
    this.previousButton.textContent = "← PREVIOUS";

    this.pageLabel = document.createElement("span");

    this.nextButton = document.createElement("button");
    this.nextButton.textContent = "NEXT →";

    for (const button of [
      this.previousButton,
      this.nextButton
    ]) {
      Object.assign(button.style, {
        padding: "10px 15px",
        border: "1px solid #46576b",
        borderRadius: "5px",
        background: "#202f40",
        color: "white",
        cursor: "pointer"
      });
    }

    footer.append(
      this.previousButton,
      this.pageLabel,
      this.nextButton
    );

    this.panel.appendChild(footer);

    this.selectedName =
      this.detailsPanel.querySelector("#shopSelectedName");

    this.selectedCategory =
      this.detailsPanel.querySelector("#shopSelectedCategory");

    this.weaponStats =
      this.detailsPanel.querySelector("#shopWeaponStats");

    this.weaponPrice =
      this.detailsPanel.querySelector("#shopWeaponPrice");

    this.buyButton =
      this.detailsPanel.querySelector("#shopBuyButton");

    this.shopHint =
      this.detailsPanel.querySelector("#shopHint");

    this.addResponsiveStyles();
  }

  // ------------------------------------
  // RESPONSIVE STYLES
  // ------------------------------------

  addResponsiveStyles() {
    if (document.getElementById("shopSystemStyles")) {
      return;
    }

    const style = document.createElement("style");

    style.id = "shopSystemStyles";

    style.textContent = `
      @media(max-width:700px) {
        #shopPanel {
          inset: 2% !important;
          padding: 12px !important;
        }

        #shopPanel > div:nth-of-type(2) {
          grid-template-columns: 1fr !important;
          overflow-y: auto;
        }

        #shopPanel > div:nth-of-type(2) > div:last-child {
          max-height: 240px;
        }
      }

      #shopPanel button:disabled {
        opacity: 0.45;
        cursor: not-allowed !important;
      }

      #shopPanel button:hover:not(:disabled) {
        filter: brightness(1.2);
      }

      .shop-weapon-card {
        background: #192635;
        border: 1px solid #34475b;
        border-radius: 8px;
        padding: 13px;
        color: white;
        cursor: pointer;
        text-align: left;
        min-height: 105px;
      }

      .shop-weapon-card.selected {
        border: 2px solid #4a9fff;
        background: #203a57;
      }
    `;

    document.head.appendChild(style);
  }

  // ------------------------------------
  // LOAD WEAPON CATALOGUE
  // ------------------------------------

  loadCatalogue() {
    let catalogue = [];

    try {
      catalogue = this.weaponSystem.getShopWeapons();
    } catch (error) {
      console.error(
        "Could not retrieve weapon catalogue:",
        error
      );
    }

    if (!Array.isArray(catalogue)) {
      catalogue = [];
    }

    this.weapons = catalogue
      .slice(0, SHOP_CONFIG.maxWeapons)
      .sort((a, b) => {
        return (a.price || 0) - (b.price || 0);
      });

    this.applyFilters();
  }

  // ------------------------------------
  // EVENT LISTENERS
  // ------------------------------------

  bindEvents() {
    this.closeButton.addEventListener(
      "click",
      () => this.close()
    );

    this.buyButton.addEventListener(
      "click",
      () => this.purchaseSelectedWeapon()
    );

    this.searchInput.addEventListener(
      "input",
      () => {
        this.searchQuery =
          this.searchInput.value.trim().toLowerCase();

        this.currentPage = 0;

        this.applyFilters();
      }
    );

    this.categorySelect.addEventListener(
      "change",
      () => {
        this.currentCategory =
          this.categorySelect.value;

        this.currentPage = 0;

        this.applyFilters();
      }
    );

    this.previousButton.addEventListener(
      "click",
      () => this.changePage(-1)
    );

    this.nextButton.addEventListener(
      "click",
      () => this.changePage(1)
    );

    this.weaponList.addEventListener(
      "click",
      event => {
        const card = event.target.closest(
          "[data-weapon-index]"
        );

        if (!card) return;

        const index = Number(
          card.dataset.weaponIndex
        );

        const weapon = this.filteredWeapons[index];

        if (weapon) {
          this.selectWeapon(weapon);
        }
      }
    );
  }

  // ------------------------------------
  // OPEN SHOP
  // ------------------------------------

  open() {
    this.isOpen = true;

    this.panel.style.display = "flex";

    this.loadCatalogue();

    this.updateCash();

    if (this.selectedWeapon) {
      this.renderDetails();
    }

    return true;
  }

  // ------------------------------------
  // CLOSE SHOP
  // ------------------------------------

  close() {
    this.isOpen = false;

    this.panel.style.display = "none";

    return true;
  }

  // ------------------------------------
  // FILTER CATALOGUE
  // ------------------------------------

  applyFilters() {
    this.filteredWeapons = this.weapons.filter(
      weapon => {
        const categoryMatches =
          this.currentCategory === "All" ||
          weapon.category === this.currentCategory;

        const name = String(
          weapon.name || weapon.title || ""
        ).toLowerCase();

        const searchMatches =
          !this.searchQuery ||
          name.includes(this.searchQuery) ||
          String(weapon.category || "")
            .toLowerCase()
            .includes(this.searchQuery);

        return categoryMatches && searchMatches;
      }
    );

    const maximumPage = Math.max(
      0,
      Math.ceil(
        this.filteredWeapons.length /
        SHOP_CONFIG.pageSize
      ) - 1
    );

    this.currentPage = Math.min(
      this.currentPage,
      maximumPage
    );

    this.renderWeapons();
    this.updatePagination();
  }

  // ------------------------------------
  // DISPLAY WEAPONS
  // ------------------------------------

  renderWeapons() {
    this.weaponList.innerHTML = "";

    const start =
      this.currentPage * SHOP_CONFIG.pageSize;

    const weapons = this.filteredWeapons.slice(
      start,
      start + SHOP_CONFIG.pageSize
    );

    if (weapons.length === 0) {
      const empty = document.createElement("p");

      empty.textContent = "No weapons found.";

      empty.style.color = "#9ba8b9";

      this.weaponList.appendChild(empty);

      return;
    }

    weapons.forEach((weapon, localIndex) => {
      const globalIndex = start + localIndex;

      const card = document.createElement("button");

      card.type = "button";

      card.className = "shop-weapon-card";

      card.dataset.weaponIndex = globalIndex;

      const name =
        weapon.name || weapon.title || "Unnamed Weapon";

      const price = Number(weapon.price) || 0;

      const damage = Number(weapon.damage) || 0;

      if (
        this.selectedWeapon &&
        this.selectedWeapon.id === weapon.id
      ) {
        card.classList.add("selected");
      }

      const nameElement = document.createElement("div");

      nameElement.textContent = name;

      nameElement.style.fontWeight = "bold";
      nameElement.style.marginBottom = "9px";

      const categoryElement = document.createElement("div");

      categoryElement.textContent =
        weapon.category || "Weapon";

      categoryElement.style.fontSize = "11px";
      categoryElement.style.color = "#9ba8b9";

      const damageElement = document.createElement("div");

      damageElement.textContent =
        `Damage: ${damage}`;

      damageElement.style.marginTop = "9px";
      damageElement.style.fontSize = "12px";

      const priceElement = document.createElement("div");

      priceElement.textContent =
        `${SHOP_CONFIG.currency}${price.toLocaleString("en-US")}`;

      priceElement.style.color = "#65e6a2";
      priceElement.style.marginTop = "5px";
      priceElement.style.fontWeight = "bold";

      card.append(
        nameElement,
        categoryElement,
        damageElement,
        priceElement
      );

      this.weaponList.appendChild(card);
    });
  }

  // ------------------------------------
  // SELECT WEAPON
  // ------------------------------------

  selectWeapon(weapon) {
    this.selectedWeapon = weapon;

    this.renderWeapons();
    this.renderDetails();
  }

  // ------------------------------------
  // WEAPON DETAILS
  // ------------------------------------

  renderDetails() {
    const weapon = this.selectedWeapon;

    if (!weapon) return;

    const name =
      weapon.name || weapon.title || "Weapon";

    const damage = Number(weapon.damage) || 0;
    const price = Number(weapon.price) || 0;

    this.selectedName.textContent = name;

    this.selectedCategory.textContent =
      weapon.category || "Weapon";

    this.weaponStats.innerHTML = "";

    const stats = [
      ["Damage", damage],
      ["Category", weapon.category || "Unknown"],
      ["Weapon ID", weapon.id ?? "Unknown"]
    ];

    for (const [label, value] of stats) {
      const row = document.createElement("div");

      Object.assign(row.style, {
        display: "flex",
        justifyContent: "space-between",
        borderBottom: "1px solid #34475b",
        padding: "10px 0",
        fontSize: "13px"
      });

      const left = document.createElement("span");
      left.textContent = label;

      const right = document.createElement("strong");
      right.textContent = String(value);

      row.append(left, right);

      this.weaponStats.appendChild(row);
    }

    this.weaponPrice.textContent =
      `${SHOP_CONFIG.currency}${price.toLocaleString("en-US")}`;

    this.updateBuyButton();

    this.shopHint.textContent =
      "Check the weapon's price and damage before purchasing.";
  }

  // ------------------------------------
  // PURCHASE WEAPON
  // ------------------------------------

  purchaseSelectedWeapon() {
    const weapon = this.selectedWeapon;

    if (!weapon) {
      this.notify("Select a weapon first.");
      return false;
    }

    const cash = this.getCash();

    const price = Number(weapon.price) || 0;

    if (cash < price) {
      this.notify("Not enough money to purchase this weapon!");
      return false;
    }

    let result;

    try {
      result = this.weaponSystem.purchaseWeapon(
        weapon.id
      );
    } catch (error) {
      console.error("Weapon purchase failed:", error);

      this.notify("Purchase failed. Please try again.");

      return false;
    }

    const successful =
      result === true ||
      result?.success === true;

    if (!successful) {
      this.notify(
        result?.message || "Weapon purchase was unsuccessful."
      );

      return false;
    }

    this.notify(
      `${weapon.name || weapon.title} purchased successfully!`
    );

    this.updateCash();
    this.updateBuyButton();

    if (typeof this.onPurchase === "function") {
      this.onPurchase(weapon, result);
    }

    if (weapon.owned === true) {
      this.equipSelectedWeapon();
    }

    return true;
  }

  // ------------------------------------
  // EQUIP WEAPON
  // ------------------------------------

  equipSelectedWeapon() {
    const weapon = this.selectedWeapon;

    if (!weapon) return false;

    let result = false;

    try {
      result = this.weaponSystem.equipWeapon(
        weapon.id
      );
    } catch (error) {
      console.error("Could not equip weapon:", error);
    }

    if (
      result === true ||
      result?.success === true
    ) {
      this.notify(
        `${weapon.name || weapon.title} equipped!`
      );

      if (typeof this.onEquip === "function") {
        this.onEquip(weapon, result);
      }

      this.updateBuyButton();

      return true;
    }

    this.notify(
      result?.message || "You must own this weapon first."
    );

    return false;
  }

  // ------------------------------------
  // CASH
  // ------------------------------------

  getCash() {
    return Number(
      this.weaponSystem.cash ??
      this.hud?.playerCash ??
      0
    );
  }

  updateCash() {
    this.cashDisplay.textContent =
      `BALANCE: ${SHOP_CONFIG.currency}` +
      this.getCash().toLocaleString("en-US");
  }

  // ------------------------------------
  // BUTTON STATE
  // ------------------------------------

  updateBuyButton() {
    const weapon = this.selectedWeapon;

    if (!weapon) {
      this.buyButton.textContent = "SELECT A WEAPON";
      this.buyButton.disabled = true;
      return;
    }

    const owned =
      weapon.owned === true ||
      weapon.purchased === true ||
      this.weaponSystem.ownedWeapons?.has?.(weapon.id) ||
      this.weaponSystem.unlockedWeapons?.has?.(weapon.id);

    if (owned) {
      this.buyButton.textContent = "EQUIP WEAPON";
      this.buyButton.disabled = false;
      this.buyButton.onclick = () => {
        this.equipSelectedWeapon();
      };

      return;
    }

    this.buyButton.onclick = () => {
      this.purchaseSelectedWeapon();
    };

    const affordable =
      this.getCash() >= Number(weapon.price);

    this.buyButton.textContent =
      affordable ? "BUY WEAPON" : "INSUFFICIENT CASH";

    this.buyButton.disabled = !affordable;
  }

  // ------------------------------------
  // PAGINATION
  // ------------------------------------

  changePage(direction) {
    const totalPages = Math.max(
      1,
      Math.ceil(
        this.filteredWeapons.length /
        SHOP_CONFIG.pageSize
      )
    );

    this.currentPage = Math.max(
      0,
      Math.min(
        totalPages - 1,
        this.currentPage + direction
      )
    );

    this.renderWeapons();
    this.updatePagination();
  }

  updatePagination() {
    const totalPages = Math.max(
      1,
      Math.ceil(
        this.filteredWeapons.length /
        SHOP_CONFIG.pageSize
      )
    );

    this.pageLabel.textContent =
      `Page ${this.currentPage + 1} / ${totalPages}`;

    this.previousButton.disabled =
      this.currentPage <= 0;

    this.nextButton.disabled =
      this.currentPage >= totalPages - 1;
  }

  // ------------------------------------
  // NOTIFICATIONS
  // ------------------------------------

  notify(message) {
    if (this.hud?.showToast) {
      this.hud.showToast(message);
    } else {
      console.info("[WEAPON SHOP]", message);
    }
  }

  // ------------------------------------
  // REFRESH
  // ------------------------------------

  refresh() {
    this.loadCatalogue();

    this.updateCash();

    if (this.selectedWeapon) {
      this.updateBuyButton();
    }
  }

  // ------------------------------------
  // CLEANUP
  // ------------------------------------

  dispose() {
    this.close();

    this.closeButton.replaceWith(
      this.closeButton.cloneNode(true)
    );

    this.panel.remove();
  }
}

export default ShopSystem;
