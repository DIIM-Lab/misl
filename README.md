# Manufacturing and Intelligent Systems Lab Website

Official website for the Manufacturing and Intelligent Systems (MIS) Lab at the University of Guelph, led by Prof. Sheng Yang.

The site presents the lab's research, people, publications, teaching activities, news, and available positions. It is a static website built with HTML, CSS, and vanilla JavaScript and is designed for deployment through GitHub Pages.

## Site sections

- **Home** — lab overview, statistics, news, events, research highlights, and contact information
- **Research** — overview and pages for smart manufacturing, personalized design, precision agriculture, and green energy
- **Technologies** — overview of digital twins, robotics, and additive manufacturing; links to the separate research hubs
- **Tools** — interactive research tools, starting with Product Lens for product customization
- **Team** — principal investigator, current members, collaborators, and alumni
- **Publications** — selected journal and conference publications
- **Openings** — available positions and application guidance
- **Teaching** — courses taught by the lab's principal investigator
- **Admin** — browser-based editor for Home, Team, and Openings data

## Project structure

```text
MISL/
├── index.html                         # Home page
├── team/index.html                    # Team directory
├── technologies/index.html            # Technologies overview
├── tools/index.html                   # Research tools directory
├── tools/product-lens/index.html      # Automatically published app
├── research/
│   ├── index.html                     # Research overview
│   ├── smart-manufacturing/
│   ├── personalized-design/
│   ├── precision-agriculture/
│   └── green-energy/
├── publications/index.html
├── opening/index.html
├── sitemap.xml, robots.txt            # Search-engine discovery
├── teaching/index.html
├── admin/index.html                   # Browser-based content editor
├── data/
│   ├── home.json                      # Home statistics, news, and events
│   ├── team.json                      # PI, members, and alumni
│   └── opening.json                   # Open positions and application contact
├── css/
│   ├── styles.css                     # Shared styles
│   └── variables.css                  # Shared design tokens
└── images/
    ├── MISL_Logo.svg                  # Site logo and favicon
    ├── banner-optimized.jpg           # Home-page banner image
    ├── research-overview-v2.png       # Research overview diagram
    ├── opening/                       # Openings-page campus and community photos
    │   └── lab-life/                  # Lab gatherings, conferences, and graduations
    ├── team/                          # Team profile photos
    └── sponsors/                      # Sponsor and partner logos
```

## Development metadata

The following folders support local development and version control but are not part of the deployed website:

- `.claude/` contains local AI-tool settings.
- `.idea/` contains local PyCharm project settings.
- `.git/` contains Git history and repository metadata; it is required for version control but is not deployed as site content.

## Local preview

The Home, Team, and Openings pages load JSON with `fetch()`, so opening the HTML files directly may leave dynamic content blank. Run a local web server from the repository root instead.

On Windows with the Python launcher:

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:8000/
```

Stop the server with `Ctrl+C`.

## Updating content

### Research tools

Edit [the Tools page](tools/index.html) and its preview image in this repository. The Product Lens publisher updates only `tools/product-lens/index.html` after the app passes its tests. Make app changes in the private source repository. A later deployment will replace manual edits to the generated file.

### Edit JSON directly

- Update `data/home.json` for home-page statistics, news, events, and banner content.
- Update `data/team.json` for the PI profile, members, collaborators, and alumni.
- Update `data/opening.json` for advertised positions and the single application/contact section. Add another object to the `positions` array to publish an additional opening.
- Store team photos under `images/team/` and use paths relative to the Team page (for example, `../images/team/name.jpg`) in `team.json`.
- Edit research project descriptions, publications, and video links directly in the relevant `research/<area>/index.html` file. Portrait-specific crop rules are in `team/index.html`.

Keep the existing JSON structure and validate the files before committing.

The Digital Twin and Robotics hubs and their project pages are maintained separately in the [MISLResearch-sites repository](https://github.com/DIIM-Lab/MISLResearch-sites) at `research.mislab.ca`. Update those pages in that repository; changes do not sync between repositories. The research subdomain root redirects visitors to the Technologies page.

### Use the admin editor

1. Start the local preview server.
2. Open `http://127.0.0.1:8000/admin/`.
3. Edit the Home, Team, or Openings content. Draft changes are stored in the current browser's `localStorage` and appear in the local preview. In PyCharm on port 63342, the normal Openings page shows the current file; use the saved Openings draft link in the editor to preview the draft.
4. Open **Export / Deploy** and download the corresponding `home.json`, `team.json`, and/or `opening.json` file.
5. Replace the corresponding files in `data/`, review the site, and commit the changes.
6. After saving any drafts you need, use **Clear Local Changes** in the editor to remove browser overrides and load the latest JSON files. This clears all three local drafts; export them first if needed.

The admin editor does not publish changes by itself. Exported JSON must be added to the repository and deployed. Local drafts are specific to the browser and site origin and can mask newer repository data until cleared. The sign-in check is client-side and is not security: anyone with access to the page can inspect its code. Do not store sensitive information in the editor or repository.

## Design conventions

- Primary headings use the dark navy text color `#0f172a`.
- Secondary body text on internal pages uses `#334155` for strong contrast.
- The Home page uses the slightly softer secondary color `#3f4f63` to suit its layout.
- Shared design tokens are defined in `css/variables.css`; several pages also define local variables in their inline styles.
- Preserve responsive layouts and check desktop and mobile widths after visual changes.

## Deployment

The repository can be hosted directly with GitHub Pages:

1. Push the site to the repository's default branch.
2. In GitHub, open **Settings → Pages**.
3. Select **Deploy from a branch**.
4. Choose the default branch and the repository root (`/`).
5. Save and wait for the deployment to complete.

Keep `sitemap.xml` current when public pages are added or removed. `robots.txt` points crawlers to the sitemap.

The repository includes a `CNAME` file configuring the custom domain:

```text
https://mislab.ca/
```

## Browser support

The site uses standard HTML, CSS Grid/Flexbox, and modern JavaScript. Test changes in a current version of Chrome, Edge, Firefox, or Safari.

## License and attribution

Website content and media belong to the Manufacturing and Intelligent Systems Lab and their respective owners unless otherwise stated.
