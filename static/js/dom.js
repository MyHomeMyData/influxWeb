// Small helpers for building modal content without innerHTML. Strings passed
// as children become text nodes, so HTML inside a measurement name, tag, value,
// imported file or error message is shown literally instead of interpreted.
function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function previewTable(headers, rows) {
  const headerRow = el("tr", "", ...headers.map((text) => el("th", "", text)));
  const bodyRows = rows.map((cells) => el("tr", "", ...cells.map((text) => el("td", "", text))));
  return el("table", "preview-table", el("thead", "", headerRow), el("tbody", "", ...bodyRows));
}
