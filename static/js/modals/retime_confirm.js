// RFC3339 timestamps from this app always carry 6 fractional digits
// (microseconds) when not exactly on the second, but JS's toISOString-style
// formatting (and Python's isoformat()) omits the fractional part entirely
// when it's zero - so "no match" means "000000", not "unknown".
function subMillisecondDigits(time) {
  const match = time.match(/\.(\d+)Z$/);
  const fraction = (match ? match[1] : "").padEnd(6, "0");
  return fraction.slice(3, 6);
}

// ioBroker (and most smarthome sources) write millisecond-precision
// timestamps, so the microsecond digits below that are normally "000" - a
// hand-edited Time cell going from all-zero to non-zero there is far more
// likely to be an accidental stray keystroke (e.g. while only meaning to
// change the hour) than an intentional sub-millisecond retime.
function hasSuspiciousSubMillisecondChange(oldTime, newTime) {
  const oldDigits = subMillisecondDigits(oldTime);
  const newDigits = subMillisecondDigits(newTime);
  return oldDigits === "000" && newDigits !== "000";
}

const RetimeConfirmModal = {
  init(onRetimed) {
    this.onRetimed = onRetimed;
    this.overlay = document.getElementById("retime-confirm-modal");
    this.body = document.getElementById("retime-confirm-modal-body");
    this.confirmButton = document.getElementById("retime-confirm-modal-confirm");
    this.cancelButton = document.getElementById("retime-confirm-modal-cancel");

    this.cancelButton.addEventListener("click", () => this._cancel());
    this.confirmButton.addEventListener("click", () => this._confirm());
  },

  // points: RetimePoint[] - bucket/measurement/tags/old_time/new_time/fields,
  // already resolved (either typed directly for a single inline Time edit, or
  // computed server-side for a bulk offset/normalize operation).
  // onCancelled: optional callback run if the user cancels or the write
  // fails - used by the inline-edit path to revert the cell's displayed value.
  async open(points, onCancelled) {
    this.points = points;
    this.onCancelled = onCancelled;
    this.preview = null;
    this.confirmButton.disabled = true;
    this.overlay.classList.add("open");
    this.body.replaceChildren(el("p", "", "Loading preview..."));

    try {
      this.preview = await Api.previewRetime(points);
      this._renderPreview();
      this.confirmButton.disabled = this.preview.matched_count === 0;
    } catch (error) {
      this.body.replaceChildren(el("p", "status-line error", `Preview failed: ${error.message}`));
    }
  },

  _renderPreview() {
    if (this.preview.matched_count === 0) {
      this.body.replaceChildren(el("p", "", "Nothing to retime."));
      return;
    }

    const rows = this.points.map((point) => [
      point.measurement,
      Object.entries(point.tags)
        .map(([k, v]) => `${k}=${v}`)
        .join(", "),
      Object.entries(point.fields)
        .map(([k, entry]) => `${k}=${entry.value}`)
        .join(", "),
      `${point.old_time} \u2192 ${point.new_time}`,
    ]);

    this.body.replaceChildren();
    if (this.points.some((point) => hasSuspiciousSubMillisecondChange(point.old_time, point.new_time))) {
      this.body.append(
        el(
          "p",
          "status-line truncated",
          "One or more new times add sub-millisecond precision that wasn't there before - " +
            "double-check this wasn't an accidental edit of the trailing digits."
        )
      );
    }
    this.body.append(
      el("p", "", el("strong", "", this.preview.matched_count), " point(s) will be retimed."),
      previewTable(["Measurement", "Tags", "Fields", "Old time \u2192 New time"], rows)
    );
  },

  _cancel() {
    this.onCancelled?.();
    this.close();
  },

  close() {
    this.overlay.classList.remove("open");
  },

  async _confirm() {
    if (!this.preview || this.preview.matched_count === 0) return;
    this.confirmButton.disabled = true;
    this.body.append(el("p", "", "Retiming..."));

    try {
      await Api.executeRetime(this.points, this.preview.confirm_token);
      this.close();
      this.onRetimed(this.preview.matched_count);
    } catch (error) {
      this.onCancelled?.();
      this.body.append(el("p", "status-line error", `Retime failed: ${error.message}`));
      this.confirmButton.disabled = false;
    }
  },
};
