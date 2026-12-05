# Portfolio builder

Generates the pages in site_extra/portfolio. Edit the text in build_site3.py, never in the generated html.

Rebuild from the repo root:

    mkdir /tmp/pf && cp -r site_extra/portfolio/assets /tmp/pf/
    python3 tools/portfolio_builder/build_site3.py /tmp/pf
    cp /tmp/pf/*.html /tmp/pf/tokens.css /tmp/pf/style.css /tmp/pf/live.js /tmp/pf/home3d.js site_extra/portfolio/

Check that git diff shows only the pages you meant to change, then push to public-live. A push deploys GitHub Pages and Vercel.

## Styling

All styling lives in two files under styles/. The build copies them into the output.

- styles/tokens.css holds every colour, size, space, radius and type step, plus the light and dark theme roles. Change a value here and it changes everywhere.
- styles/site.css holds the components. It uses tokens only. It has no raw colours and no raw sizes apart from media query widths.

build_site3.py and the psky modules write no style attributes. A photo that needs a focal point gets a class from fp, and the build adds the matching rule to the end of style.css.

mk_tender_banner.py redraws the Tender Tracker banner and thumbnail from the tender run's events.csv.

Motion uses the duration, easing, distance and blur tokens in styles/tokens.css. The scale follows transitions.dev by Jakub Antalik. A case file picture travels from its tile to its page through a class from vt, and the build adds the matching rule to the end of style.css.

primary_stats.json holds the numbers on the Primary Market Monitor page. Copy them from the workbook's Stats and Secondary tabs, then rebuild. mk_primary_banner.py redraws its banner and thumbnail.

## Home page 3D

psky/home3d.js runs on the home page only. It draws a yield surface behind the hero with Three.js, loaded from jsdelivr after the page, and tilts the work tiles toward the pointer. The surface is a drawn Nelson Siegel shape, not market data. It takes its colours from the theme tokens, holds still when motion is off or reduced, pauses when the hero is off screen, and is skipped on Save Data. Under 640 px wide it draws fewer points in its own band under the hero text. Without WebGL or the download, the page is unchanged. Its sizes live in tokens.css under home page 3D.
