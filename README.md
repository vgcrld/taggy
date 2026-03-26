# Taggy

Tagged JSON document app: edit pages as freeform key/value fields, add **key=value** tags, filter pages in faceted columns, and browse pages in a **React Flow** graph.

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run preview` — preview production build

## Usage

- **Editor / Graph** — toggle in the header (keyboard: **E** / **G**).
- **New page** — sidebar button or **N** (when not typing in a field).
- **Tag filters** — right panel; each tag key is a column; values are toggles. OR within a column, AND across columns.
- **Graph** — pages as nodes (no edges).

Data persists in **localStorage** under `taggy-storage`.
