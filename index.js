const STYLE_LIMIT = 51;
const COLOR_LIMIT = 95;

const state = {
  styles: [],
  colors: [],
  styleIndex: 0,
  colorIndex: 0,
};

const refs = {
  styleCount: document.getElementById("style-count"),
  colorCount: document.getElementById("color-count"),
  comboName: document.getElementById("combo-name"),
  previewStage: document.getElementById("preview-stage"),
  previewTitle: document.getElementById("preview-title"),
  previewSubtitle: document.getElementById("preview-subtitle"),
  previewIndex: document.getElementById("preview-index"),
  previewStyleName: document.getElementById("preview-style-name"),
  previewStyleDesc: document.getElementById("preview-style-desc"),
  previewColorName: document.getElementById("preview-color-name"),
  previewColorDesc: document.getElementById("preview-color-desc"),
  previewPath: document.getElementById("preview-path"),
  previewCombo: document.getElementById("preview-combo"),
  swatchPrimary: document.getElementById("swatch-primary"),
  swatchSecondary: document.getElementById("swatch-secondary"),
  swatchCta: document.getElementById("swatch-cta"),
  styleRail: document.getElementById("style-rail"),
  colorRail: document.getElementById("color-rail"),
  styleGrid: document.getElementById("style-grid"),
  colorGrid: document.getElementById("color-grid"),
};

const styleThemeClasses = [
  "theme-minimal",
  "theme-glass",
  "theme-brutal",
  "theme-editorial",
  "theme-bento",
  "theme-soft",
];

const styleAccents = [
  "linear-gradient(135deg, rgba(37,99,235,0.15), rgba(56,189,248,0.15))",
  "linear-gradient(135deg, rgba(16,185,129,0.15), rgba(34,197,94,0.15))",
  "linear-gradient(135deg, rgba(168,85,247,0.15), rgba(236,72,153,0.15))",
  "linear-gradient(135deg, rgba(249,115,22,0.16), rgba(251,191,36,0.16))",
  "linear-gradient(135deg, rgba(14,165,233,0.15), rgba(99,102,241,0.15))",
  "linear-gradient(135deg, rgba(20,184,166,0.15), rgba(45,212,191,0.15))",
  "linear-gradient(135deg, rgba(244,63,94,0.15), rgba(251,146,60,0.15))",
  "linear-gradient(135deg, rgba(168,162,158,0.18), rgba(255,255,255,0.08))",
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function shorten(text, maxLength = 120) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1)}…`;
}

function splitKeywords(text, limit = 3) {
  return String(text || "")
    .replace(/"/g, "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, limit);
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  return rows
    .map((entry) => entry.map((item) => item.trim()))
    .filter((entry) => entry.some((item) => item.length > 0));
}

function rowsToObjects(rows) {
  const [headerRow, ...dataRows] = rows;
  const headers = headerRow.map((header) => header.replace(/^\uFEFF/, "").trim());

  return dataRows.map((dataRow) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = dataRow[index] ?? "";
    });
    return record;
  });
}

function hexToRgb(hex) {
  const normalized = String(hex).replace("#", "").trim();
  if (normalized.length !== 6) return [255, 255, 255];
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function luminance(hex) {
  const [red, green, blue] = hexToRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function isDark(hex) {
  return luminance(hex) < 0.42;
}

function classifyStyle(styleName) {
  const value = String(styleName).toLowerCase();
  if (value.includes("glass")) return "theme-glass";
  if (value.includes("brutal")) return "theme-brutal";
  if (value.includes("editorial") || value.includes("magazine")) return "theme-editorial";
  if (value.includes("bento")) return "theme-bento";
  if (value.includes("dark")) return "theme-dark";
  if (value.includes("soft") || value.includes("neumorphism")) return "theme-soft";
  return "theme-minimal";
}

function fetchText(path) {
  return fetch(path).then((response) => {
    if (!response.ok) {
      throw new Error(`無法載入 ${path} (${response.status})`);
    }
    return response.text();
  });
}

function styleShortName(style, index) {
  const category = String(style["Style Category"] || "").split("&")[0].trim();
  return `${pad(index + 1)} ${category}`;
}

function colorShortName(color, index) {
  return `${pad(index + 1)} ${String(color["Product Type"] || "").split("(")[0].trim()}`;
}

function renderStyleRail() {
  refs.styleRail.innerHTML = state.styles
    .map((style, index) => {
      const label = styleShortName(style, index);
      return `<button class="rail-btn" data-style-jump="${index}">${label}</button>`;
    })
    .join("");
}

function renderColorRail() {
  refs.colorRail.innerHTML = state.colors
    .map((color, index) => {
      const label = colorShortName(color, index);
      return `<button class="rail-btn" data-color-jump="${index}">${label}</button>`;
    })
    .join("");
}

function renderStyleGrid() {
  refs.styleGrid.innerHTML = state.styles
    .map((style, index) => {
      const keywords = splitKeywords(style.Keywords, 3).join(" · ");
      const tagOne = shorten(style["Best For"], 44);
      const tagTwo = shorten(style["Performance"], 18);
      const tagThree = shorten(style["Accessibility"], 18);
      return `
        <button
          class="style-card"
          id="style-card-${index}"
          data-style-card="${index}"
          style="--card-accent:${styleAccents[index % styleAccents.length]}"
        >
          <div class="card-inner">
            <div class="card-index">Style ${pad(index + 1)}</div>
            <h3 class="card-title">${style["Style Category"]}</h3>
            <div class="card-meta">${shorten(style.Keywords, 118)}</div>
            <div class="tag-row">
              <span class="tag">${tagOne}</span>
              <span class="tag">${tagTwo}</span>
              <span class="tag">${tagThree}</span>
            </div>
            <div class="card-meta">${keywords}</div>
          </div>
        </button>
      `;
    })
    .join("");
}

function renderColorGrid() {
  refs.colorGrid.innerHTML = state.colors
    .map((color, index) => {
      const cta = color["CTA (Hex)"] || "#f97316";
      const primary = color["Primary (Hex)"] || "#2563eb";
      const secondary = color["Secondary (Hex)"] || "#38bdf8";
      const background = color["Background (Hex)"] || "#f8fafc";
      const text = color["Text (Hex)"] || "#0f172a";
      const border = color["Border (Hex)"] || "#e2e8f0";

      return `
        <button class="color-card" id="color-card-${index}" data-color-card="${index}">
          <div class="card-inner">
            <div class="card-index">Palette ${pad(index + 1)}</div>
            <h3 class="card-title">${color["Product Type"]}</h3>
            <div class="card-meta">${color.Notes}</div>
            <div class="swatch-stack" aria-hidden="true">
              <div class="swatch-box" style="background:${primary};"></div>
              <div class="swatch-box" style="background:${secondary};"></div>
              <div class="swatch-box" style="background:${cta};"></div>
            </div>
            <div class="tag-row">
              <span class="tag">${background}</span>
              <span class="tag">${text}</span>
              <span class="tag">${border}</span>
            </div>
          </div>
        </button>
      `;
    })
    .join("");
}

function setThemeFromColor(color) {
  const root = document.documentElement.style;
  const background = color["Background (Hex)"] || "#f8fafc";
  const text = color["Text (Hex)"] || "#0f172a";
  const border = color["Border (Hex)"] || "#e2e8f0";
  const primary = color["Primary (Hex)"] || "#2563eb";
  const secondary = color["Secondary (Hex)"] || "#38bdf8";
  const cta = color["CTA (Hex)"] || "#f97316";

  root.setProperty("--bg", background);
  root.setProperty("--text", text);
  root.setProperty("--line", border);
  root.setProperty("--primary", primary);
  root.setProperty("--secondary", secondary);
  root.setProperty("--cta", cta);
  root.setProperty("--surface", isDark(background) ? "rgba(15, 23, 42, 0.72)" : "rgba(255, 255, 255, 0.84)");
  root.setProperty("--surface-strong", isDark(background) ? "rgba(15, 23, 42, 0.92)" : "rgba(255, 255, 255, 0.96)");
  root.setProperty("--muted", isDark(background) ? "#cbd5e1" : "#475569");
  root.setProperty("--muted-2", isDark(background) ? "#94a3b8" : "#64748b");
  root.setProperty("--shadow", isDark(background) ? "0 24px 70px rgba(2, 6, 23, 0.38)" : "0 24px 70px rgba(15, 23, 42, 0.10)");
  root.setProperty("--shadow-soft", isDark(background) ? "0 14px 34px rgba(2, 6, 23, 0.26)" : "0 14px 34px rgba(15, 23, 42, 0.08)");

  document.body.classList.toggle("theme-dark", isDark(background));
}

function setPreviewTheme(style) {
  document.body.classList.remove(...styleThemeClasses);
  document.body.classList.add(classifyStyle(style["Style Category"]));
}

function updateActiveState() {
  document.querySelectorAll("[data-style-card]").forEach((card) => {
    card.classList.toggle("active", Number(card.dataset.styleCard) === state.styleIndex);
  });
  document.querySelectorAll("[data-color-card]").forEach((card) => {
    card.classList.toggle("active", Number(card.dataset.colorCard) === state.colorIndex);
  });
  document.querySelectorAll("[data-style-jump]").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.styleJump) === state.styleIndex);
  });
  document.querySelectorAll("[data-color-jump]").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.colorJump) === state.colorIndex);
  });
}

function updatePreview() {
  const style = state.styles[state.styleIndex];
  const color = state.colors[state.colorIndex];
  if (!style || !color) return;

  const title = `${style["Style Category"]} × ${color["Product Type"]}`;
  const subtitle = shorten(
    `${style["Best For"]}。${style["Effects & Animation"]}`,
    180,
  );
  const styleDesc = shorten(`${style["Keywords"]}。${style["Do Not Use For"]}`, 160);
  const colorDesc = shorten(`${color.Notes}。背景 ${color["Background (Hex)"]}，文字 ${color["Text (Hex)"]}`, 160);

  refs.styleCount.textContent = state.styles.length;
  refs.colorCount.textContent = state.colors.length;
  refs.comboName.textContent = `${pad(state.styleIndex + 1)}×${pad(state.colorIndex + 1)}`;
  refs.previewTitle.textContent = title;
  refs.previewSubtitle.textContent = subtitle;
  refs.previewIndex.textContent = `${pad(state.styleIndex + 1)} / ${pad(state.colorIndex + 1)}`;
  refs.previewStyleName.textContent = style["Style Category"];
  refs.previewStyleDesc.textContent = styleDesc;
  refs.previewColorName.textContent = color["Product Type"];
  refs.previewColorDesc.textContent = colorDesc;
  refs.previewPath.textContent = `${style.Type} / ${color["Product Type"]}`;
  refs.previewCombo.textContent = `${style["Style Category"]} + ${color["Product Type"]}`;
  refs.swatchPrimary.style.background = color["Primary (Hex)"];
  refs.swatchSecondary.style.background = color["Secondary (Hex)"];
  refs.swatchCta.style.background = color["CTA (Hex)"];
  document.title = `Porter AI Studio | ${title}`;

  setThemeFromColor(color);
  setPreviewTheme(style);
  updateActiveState();
}

function selectStyle(index, options = {}) {
  if (index < 0 || index >= state.styles.length) return;
  state.styleIndex = index;
  updatePreview();
  if (options.scroll !== false) {
    document.getElementById(`style-card-${index}`)?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }
}

function selectColor(index, options = {}) {
  if (index < 0 || index >= state.colors.length) return;
  state.colorIndex = index;
  updatePreview();
  if (options.scroll !== false) {
    document.getElementById(`color-card-${index}`)?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }
}

function jumpToSection(sectionId) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function wireInteractions() {
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target) return;

    if (target.dataset.jump) {
      jumpToSection(target.dataset.jump);
      return;
    }

    if (target.dataset.action === "random") {
      const randomStyle = Math.floor(Math.random() * state.styles.length);
      const randomColor = Math.floor(Math.random() * state.colors.length);
      state.styleIndex = randomStyle;
      state.colorIndex = randomColor;
      updatePreview();
      jumpToSection("overview");
      return;
    }

    if (target.dataset.action === "prev-style") {
      selectStyle((state.styleIndex - 1 + state.styles.length) % state.styles.length);
      return;
    }

    if (target.dataset.action === "next-style") {
      selectStyle((state.styleIndex + 1) % state.styles.length);
      return;
    }

    if (target.dataset.action === "prev-color") {
      selectColor((state.colorIndex - 1 + state.colors.length) % state.colors.length);
      return;
    }

    if (target.dataset.action === "next-color") {
      selectColor((state.colorIndex + 1) % state.colors.length);
      return;
    }

    if (target.dataset.action === "scroll-top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (target.dataset.styleJump !== undefined) {
      selectStyle(Number(target.dataset.styleJump));
      return;
    }

    if (target.dataset.colorJump !== undefined) {
      selectColor(Number(target.dataset.colorJump));
      return;
    }

    if (target.dataset.styleCard !== undefined) {
      selectStyle(Number(target.dataset.styleCard), { scroll: false });
      return;
    }

    if (target.dataset.colorCard !== undefined) {
      selectColor(Number(target.dataset.colorCard), { scroll: false });
    }
  });
}

function showError(message) {
  refs.previewTitle.textContent = "資料載入失敗";
  refs.previewSubtitle.textContent = String(message);
  refs.previewCombo.textContent = "請確認相對路徑是否可讀";
}

async function bootstrap() {
  try {
    const [styleText, colorText] = await Promise.all([
      fetchText("../ui-ux-pro-max/data/styles.csv"),
      fetchText("../ui-ux-pro-max/data/colors.csv"),
    ]);

    state.styles = rowsToObjects(parseCSV(styleText)).slice(0, STYLE_LIMIT);
    state.colors = rowsToObjects(parseCSV(colorText)).slice(0, COLOR_LIMIT);

    renderStyleRail();
    renderColorRail();
    renderStyleGrid();
    renderColorGrid();
    wireInteractions();
    updatePreview();
  } catch (error) {
    console.error(error);
    showError(error.message || error);
  }
}

bootstrap();
