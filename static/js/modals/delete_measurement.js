const DeleteMeasurementModal = {
  init(onDeleted) {
    this.onDeleted = onDeleted;
    this.overlay = document.getElementById("delete-measurement-modal");
    this.body = document.getElementById("delete-measurement-modal-body");
    this.confirmButton = document.getElementById("delete-measurement-modal-confirm");
    this.cancelButton = document.getElementById("delete-measurement-modal-cancel");

    this.cancelButton.addEventListener("click", () => this.close());
    this.confirmButton.addEventListener("click", () => this._confirm());
  },

  async open(measurement) {
    if (!State.bucket || !measurement) return;
    this.bucket = State.bucket;
    this.measurement = measurement;
    this.confirmButton.disabled = false;
    this.overlay.classList.add("open");
    this.body.textContent = "";

    const warning = document.createElement("p");
    warning.innerHTML =
      "<strong>This deletes every point and field in the entire measurement.</strong>";
    const details = document.createElement("p");
    details.textContent = `Bucket: ${this.bucket}`;
    const name = document.createElement("p");
    name.textContent = `Measurement: ${this.measurement}`;
    const question = document.createElement("p");
    question.textContent = "Sind Sie sicher?";
    this.body.append(warning, details, name, question);
  },

  close() {
    this.overlay.classList.remove("open");
  },

  async _confirm() {
    this.confirmButton.disabled = true;
    const status = document.createElement("p");
    status.textContent = "Deleting...";
    this.body.append(status);

    try {
      await Api.executeDeleteMeasurement(this.bucket, this.measurement, "");
      status.textContent = "Measurement deleted successfully.";
      await this.onDeleted(this.measurement);
      setTimeout(() => this.close(), 800);
    } catch (error) {
      status.textContent = `Delete failed: ${error.message}`;
      this.confirmButton.disabled = false;
    }
  },
};
