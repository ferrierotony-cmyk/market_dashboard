# Portfolio builder

Generates the pages in site_extra/portfolio. Edit the text in build_site3.py, never in the generated html.

Rebuild from the repo root:

    mkdir /tmp/pf && cp -r site_extra/portfolio/assets /tmp/pf/
    python3 tools/portfolio_builder/build_site3.py /tmp/pf
    cp /tmp/pf/*.html /tmp/pf/tokens.css /tmp/pf/style.css /tmp/pf/live.js /tmp/pf/scene3d.js site_extra/portfolio/

Check that git diff shows only the pages you meant to change, then push to public-live. A push deploys GitHub Pages and Vercel.

## Styling

All styling lives in two files under styles/. The build copies them into the output.

- styles/tokens.css holds every colour, size, space, radius and type step, plus the light and dark theme roles. Change a value here and it changes everywhere.
- styles/site.css holds the components. It uses tokens only. It has no raw colours and no raw sizes apart from media query widths.

build_site3.py and the psky modules write no style attributes. A photo that needs a focal point gets a class from fp, and the build adds the matching rule to the end of style.css.

mk_tender_banner.py redraws the Tender Tracker banner and thumbnail from the tender run's events.csv.

Motion uses the duration, easing, distance and blur tokens in styles/tokens.css. The scale follows transitions.dev by Jakub Antalik. A case file picture travels from its tile to its page through a class from vt, and the build adds the matching rule to the end of style.css.

primary_stats.json holds the numbers on the Primary Market Monitor page. Copy them from the workbook's Stats and Secondary tabs, then rebuild. mk_primary_banner.py redraws its banner and thumbnail.

## 3D background

psky/scene3d.js runs on every page. It puts one fixed Three.js canvas behind the page, loaded from jsdelivr after the page, with three scenes the visitor switches from the cube button in the top bar: Cyber Mesh, Orbital Rings and Particle Wave. The choice is kept in localStorage as af-scene. Particle Wave is a drawn Nelson Siegel surface, not market data. Pointer movement turns the scene and scrolling moves the camera. Colours come from the theme tokens. It holds one still frame when motion is off or reduced, stops when the tab is hidden, releases the GPU on pagehide, draws fewer points under 640 px and is skipped on Save Data. The same file tilts work tiles on fine pointers. Reading surfaces are glass panels; their fill, blur and spacing are the glass tokens in tokens.css. New visitors get the dark theme; the switch still works.
