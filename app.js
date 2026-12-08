(function () {
  "use strict";

  const STORAGE_KEY = "callie_overcast_rain_log_v1";

  const form = document.getElementById("slip-form");
  const dateLabel = document.getElementById("current-date-label");
  const airWeightInput = document.getElementById("air-weight");
  const airWeightOut = document.getElementById("air-weight-out");
  const rainInput = document.getElementById("rain-steadiness");
  const rainOut = document.getElementById("rain-steadiness-out");
  const windInput = document.getElementById("wind-draft");
  const windOut = document.getElementById("wind-draft-out");

  const previewSummary = document.getElementById("sky-weight-preview") || document.querySelector(".preview-readout");
  const notesInput = document.getElementById("sensory-notes") || (form ? form.querySelector("textarea") : null);
  const logList = document.getElementById("log-list");
  const logCount = document.getElementById("log-count") || document.querySelector(".log-count");
  const exportBtn = document.getElementById("export-btn") || document.getElementById("export-slips-btn");
  const clearBtn = document.getElementById("clear-log-btn");

  let slips = loadSlips();

  function loadSlips() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveSlips() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slips));
    } catch (err) {
      // Ignore storage quota errors quietly
    }
  }

  function formatStamp(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${d} ${hh}:${mm}`;
  }

  function getSelectedLayer() {
    if (!form) return "Stratus";
    const checked = form.querySelector('input[name="cloudLayer"]:checked');
    return checked ? checked.value : "Stratus";
  }

  function describeSkyWeight(layer, air, rain, wind) {
    const airDesc = air >= 8 ? "heavy, pressing" : air >= 5 ? "steady, damp" : "light, crisp";
    const rainDesc = rain >= 7 ? "steady pour" : rain >= 3 ? "soft rain" : rain >= 1 ? "fine mist" : "dry";
    const windDesc = wind >= 7 ? "brisk draft" : wind >= 3 ? "light drift" : "still air";
    const indexScore = ((air * 1.1 + rain * 1.2 + wind * 0.5) / 2.8).toFixed(1);
    return `${layer} — ${airDesc}, ${rainDesc}, ${windDesc} (weight ${indexScore}/10)`;
  }

  function updatePreview() {
    const air = airWeightInput ? Number(airWeightInput.value) : 5;
    const rain = rainInput ? Number(rainInput.value) : 3;
    const wind = windInput ? Number(windInput.value) : 2;
    const layer = getSelectedLayer();

    if (airWeightOut) airWeightOut.textContent = `${air} / 10`;
    if (rainOut) rainOut.textContent = `${rain} / 10`;
    if (windOut) windOut.textContent = `${wind} / 10`;

    if (previewSummary) {
      previewSummary.textContent = describeSkyWeight(layer, air, rain, wind);
    }
  }

  function renderLogs() {
    if (logCount) {
      logCount.textContent = `${slips.length} ${slips.length === 1 ? "slip" : "slips"}`;
    }
    if (!logList) return;

    logList.innerHTML = "";

    if (slips.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No observation slips recorded yet.";
      logList.appendChild(empty);
      return;
    }

    slips.forEach((slip) => {
      const item = document.createElement("article");
      item.className = "log-entry";

      const header = document.createElement("div");
      header.className = "log-entry-header";

      const title = document.createElement("strong");
      title.textContent = slip.cloudLayer;

      const meta = document.createElement("span");
      meta.className = "log-entry-time";
      meta.textContent = slip.timestamp;

      header.appendChild(title);
      header.appendChild(meta);

      const metrics = document.createElement("p");
      metrics.className = "log-entry-metrics";
      metrics.textContent = `Air ${slip.airWeight}/10 · Rain ${slip.rainSteadiness}/10 · Wind ${slip.windDraft}/10`;

      item.appendChild(header);
      item.appendChild(metrics);

      if (slip.notes) {
        const note = document.createElement("p");
        note.className = "log-entry-notes";
        note.textContent = slip.notes;
        item.appendChild(note);
      }

      const actions = document.createElement("div");
      actions.className = "log-entry-actions";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-text";
      delBtn.textContent = "Remove";
      delBtn.addEventListener("click", () => {
        slips = slips.filter((s) => s.id !== slip.id);
        saveSlips();
        renderLogs();
      });

      actions.appendChild(delBtn);
      item.appendChild(actions);
      logList.appendChild(item);
    });
  }

  function exportPlainText() {
    const lines = ["OVERCAST SKY & RAIN-WEIGHT LOG", "==============================", ""];

    if (slips.length === 0) {
      const air = airWeightInput ? Number(airWeightInput.value) : 5;
      const rain = rainInput ? Number(rainInput.value) : 3;
      const wind = windInput ? Number(windInput.value) : 2;
      const layer = getSelectedLayer();
      lines.push(`[Draft Slip] ${formatStamp(new Date())}`);
      lines.push(describeSkyWeight(layer, air, rain, wind));
      if (notesInput && notesInput.value.trim()) {
        lines.push(`Notes: ${notesInput.value.trim()}`);
      }
    } else {
      slips.forEach((slip) => {
        lines.push(`[${slip.timestamp}] ${slip.cloudLayer}`);
        lines.push(`  Air: ${slip.airWeight}/10 | Rain: ${slip.rainSteadiness}/10 | Wind: ${slip.windDraft}/10`);
        if (slip.notes) {
          lines.push(`  Notes: ${slip.notes}`);
        }
        lines.push("");
      });
    }

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `overcast-sky-log-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (dateLabel) {
    dateLabel.textContent = formatStamp(new Date());
  }

  if (form) {
    form.addEventListener("input", updatePreview);
    form.addEventListener("change", updatePreview);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatStamp(new Date()),
        cloudLayer: getSelectedLayer(),
        airWeight: airWeightInput ? Number(airWeightInput.value) : 5,
        rainSteadiness: rainInput ? Number(rainInput.value) : 3,
        windDraft: windInput ? Number(windInput.value) : 2,
        notes: notesInput ? notesInput.value.trim() : ""
      };

      slips.unshift(entry);
      saveSlips();
      renderLogs();

      if (notesInput) notesInput.value = "";
      if (dateLabel) dateLabel.textContent = formatStamp(new Date());
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", exportPlainText);
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (slips.length === 0) return;
      slips = [];
      saveSlips();
      renderLogs();
    });
  }

  updatePreview();
  renderLogs();
})();
