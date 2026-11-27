# Third-party assets

Status: maintained (2026-11-15). Every third-party asset bundled into the
client is listed here (app/AGENTS.md, "Assets"). The original world art is
painted in `src/game/gfx/` (ADR-0006 / ADR-0011). The separately approved dev-worktree
art trial also paints indexed data through `Pix`; its provenance is recorded below.
This local trial does not change ADR-0011 or authorize classroom deployment.

| Asset | Used for | Source | Author | Licence | Attribution |
|---|---|---|---|---|---|
| Pixelify Sans 5.3.0 (latin, latin-ext; weights 400, 500, 700) via the npm package `@fontsource/pixelify-sans@5.3.0` | The pixel font of the user interface (dialogue, panels, HUD, title). Bundled by Vite into the build; never loaded from a CDN. | https://github.com/eifetx/Pixelify-Sans (packaged by https://fontsource.org/fonts/pixelify-sans) | Stefie Justprince and the Pixelify Sans Project Authors | SIL Open Font License 1.1 (OFL-1.1) | "Pixelify Sans, Copyright 2021 The Pixelify Sans Project Authors (https://github.com/eifetx/Pixelify-Sans), SIL Open Font License 1.1." The licence text ships with the package (`node_modules/@fontsource/pixelify-sans/LICENSE`). |
| Art pilot (November 2026) | Trainee sprite layers, seven keeper sprites, lab and Conduit objects, Docking Bay cryo shipper and lounge sofa for local playtesting | Project's local art pilot; [PixelLab](https://pixellab.ai/) generation and manual edits | Project art pilot contributors | Generated portions subject to [PixelLab's Terms of Service](https://pixellab.ai/termsofservice) | PixelLab-assisted pixel art, adapted by the project. No PixelLab runtime or CDN. |
