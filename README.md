# NITMUN XV · Faces Event Desk

[Open the NITMUN preview](https://krit22.github.io/nitmun-faces-event-desk/). The red poster leads to the conference desk, four committee briefs, study guides, gallery and a registration demo. Registrations stay in the visitor’s browser tab.

The `site/` directory contains a standalone HTML, CSS and JavaScript release. The project uses locally served fonts and illustrations. Open `site/index.html` or serve `site/` with any static server.

## Publish a requested update

Export a fresh snapshot with `prototypes/nitmun-faces-event-desk/export_pages.py` in the local Literary Circle checkout. Copy that export into `site/` in this repository, review the diff and commit the chosen version to `main`. Under **Actions → Publish NITMUN preview**, choose **Run workflow** on `main`. The equivalent command is `gh workflow run pages.yml --repo krit22/nitmun-faces-event-desk --ref main`. Only this manual workflow publishes the site.
