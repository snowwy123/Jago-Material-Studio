# Building Jago Material

Use Windows x64 and Microsoft Edge WebView2 Runtime. Install Node.js for the browser build and the .NET Framework C# compiler for the Windows host.

From this repository, run **Build.ps1** in PowerShell. The wrapper uses the included WebView2 SDK. Edit the files under **Source**, then rebuild; generated HTML is build output.

Keep licence notices with redistributed code and binaries.

## Print finish checks

With Playwright and Edge available, run `node Source/Tests/press-browser.cjs`. `MATERIAL_TEST_OUTPUT` chooses an evidence folder. It checks artistic and technical channels, comparison/Undo, project restoration, raised metals, and a bundled open font imported under a unique family and reopened in a fresh page. Test font files remain outside redistributable examples.

For Windows, copy Source/Native-probes/press-finish.js into a new test folder as probe.js, set JAGO_SUITE_ROOT to a private test location, then launch the built app with --suite-test and that folder. The existing release-probe.js covers navigation, generation and examples. Never use a personal app profile for test runs.

## Interface (0.19)

`index.html` in `Source/Web` holds the bar, rail, canvas tools and panel. Feature scripts still rebuild the inspector after each edit; `shell.js` runs last and sorts that inspector into cards, sliders and layer actions, then handles the rail, Find and Send. `material.css` holds this studio's colours and parts.

`look.css`, `look.js` and `fonts` are copies of the look shared by every studio. Edit them in `Jago-Suite/Suite/Look` and run `sync.cjs` there. Run `node Source/Tests/shell-browser.cjs` after interface changes.

## On a shape (0.20)

`shape-view.js` draws the current colour, height, roughness and metallic maps on a WebGL 2 mesh over the canvas and refreshes after every edit. View settings are never saved in a project. `MaterialShape` (meshes and the GLB writer) has no page parts, so `Source/Tests/shape.test.cjs` runs it in Node. Page check: `Source/Tests/shape-browser.cjs`.

New surface options in `surface-core.js` default to 0 so saved projects render exactly as before; `Tests/cloth-browser.cjs` checks that against an older engine. Branching veins, bark plates, pebbled grain and hand-hammered dimples work this way, and the built-in presets switch them on.

## Surfaces, finishes and saved work

`surface-natural.js` holds the redrawn surfaces and the weather pass; `surface-more.js` holds the ten newer materials with their colours and controls. `natural-finish.js` holds the redrawn finishes, the light sweep, the ready-made weathered materials and their controls. A saved layer without `source.make: 2`, or a finish without `make: 2`, always uses its original drawing, so change an old drawing only behind a new `make` number. Each surface returns height, tone, roughness and metallic, plus `accent` for the third colour and `shade` or `bleach` to light it.

Weather lives in `source.weather`. `weather.paint` holds one mask per kind with a base of .5: lighter adds to the slider, darker takes away. The surface under the weather is kept between draws, so painting redraws only the weather.

`node Source/Tests/natural-browser.cjs` compares saved layers with 0.26, then checks tile joins, sliders, loops, painting and Undo.
