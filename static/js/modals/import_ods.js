const ImportOdsModal = {
  init(onImported) {
    this.onImported = onImported;
    this.overlay = document.getElementById("import-modal");
    this.fileInput = document.getElementById("import-file");
    this.body = document.getElementById("import-modal-body");
    this.confirmButton = document.getElementById("import-modal-confirm");
    this.cancelButton = document.getElementById("import-modal-cancel");

    this.fileInput.addEventListener("change", () => this._preview());
    this.confirmButton.addEventListener("click", () => this._confirm());
    this.cancelButton.addEventListener("click", () => this.close());
  },

  open() {
    this.file = null;
    this.preview = null;
    this.fileInput.value = "";
    this.confirmButton.disabled = true;
    this.cancelButton.textContent = "Cancel";
    this.body.replaceChildren(el("p", "", "Choose an ODS file exported from this app."));
    this.overlay.classList.add("open");
  },

  close() {
    this.overlay.classList.remove("open");
  },

  async _preview() {
    this.file = this.fileInput.files[0] ?? null;
    this.preview = null;
    this.confirmButton.disabled = true;
    if (!this.file) {
      this.body.replaceChildren(el("p", "", "Choose an ODS file exported from this app."));
      return;
    }

    this.body.replaceChildren(el("p", "", "Reading file..."));
    try {
      this.preview = await Api.importOds(this.file, true);
      this._renderPreview();
      this.confirmButton.disabled = this.preview.valid_rows === 0;
    } catch (error) {
      this.body.replaceChildren(el("p", "status-line error", `Could not read this file: ${error.message}`));
    }
  },

  _renderPreview() {
    const preview = this.preview;
    this.body.replaceChildren();

    if (State.bucket && !preview.buckets.includes(State.bucket)) {
      this.body.append(
        el(
          "p",
          "status-line error",
          `This will import into bucket(s) ${preview.buckets.join(", ") || "(none)"} - as recorded in ` +
            `the file's "bucket" column - not into the currently selected bucket "${State.bucket}". ` +
            `Edit the file's "bucket" column first if that's not what you want.`
        )
      );
    }

    const sampleRows = preview.sample.map((point) => [
      point.bucket,
      point.measurement,
      Object.entries(point.tags)
        .map(([k, v]) => `${k}=${v}`)
        .join(", "),
      point.field,
      point.value,
      point.value_type,
      point.time,
    ]);
    this.body.append(
      el(
        "p",
        "",
        el("strong", "", preview.valid_rows),
        ` of ${preview.total_rows} row(s) are valid and will be written.`
      ),
      previewTable(["Bucket", "Measurement", "Tags", "Field", "Value", "Type", "Time"], sampleRows)
    );

    if (preview.valid_rows > preview.sample.length) {
      this.body.append(
        el("p", "status-line", `Showing the first ${preview.sample.length} of ${preview.valid_rows} valid row(s).`)
      );
    }
    if (preview.errors.length > 0) {
      this.body.append(
        el("p", "status-line error", `${preview.errors.length} row(s) will be skipped:`),
        this._errorTable(preview.errors)
      );
    }
  },

  _errorTable(errors) {
    return previewTable(
      ["Row", "Reason"],
      errors.map((error) => [error.row_number, error.reason])
    );
  },

  async _confirm() {
    if (!this.file || !this.preview || this.preview.valid_rows === 0) return;
    this.confirmButton.disabled = true;
    this.body.append(el("p", "", "Importing..."));

    try {
      const result = await Api.importOds(this.file, false);
      this.onImported(result);
      if (result.errors.length > 0) {
        this._renderResult(result);
      } else {
        this.close();
      }
    } catch (error) {
      this.body.append(el("p", "status-line error", `Import failed: ${error.message}`));
      this.confirmButton.disabled = false;
    }
  },

  _renderResult(result) {
    this.cancelButton.textContent = "Close";
    this.body.replaceChildren(
      el("p", "", `${result.written_count} point(s) imported, ${result.errors.length} row(s) skipped:`),
      this._errorTable(result.errors)
    );
  },
};
