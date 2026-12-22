# Om Shewale

[Portfolio](https://omshewalegit.github.io/) · [Projects](https://omshewalegit.github.io/#work) · [Ask Om](https://omshewalegit.github.io/#ask)

My Java backend and full-stack portfolio. It includes interactive project demos, a local question-answering assistant and a view of the Bandra–Worli Sea Link. The HTML, CSS and JavaScript in the root folder are the editable source. Everything runs in the browser. No build, package installation, server application or secret keys are required.

## Run locally

Clone the repository once and start a local server from its root.

```sh
git clone https://github.com/omshewalegit/omshewalegit.github.io.git
cd omshewalegit.github.io
python3 -m http.server 3000 --bind 127.0.0.1
```

On Windows, use `py -m http.server 3000 --bind 127.0.0.1`. Open [localhost:3000](http://localhost:3000/) and stop the server with Ctrl+C. Serving over HTTP lets the browser load modules such as `tide.js`.

## Where to make changes

| I want to change | Start here | Check alongside it |
| --- | --- | --- |
| Headline or bio | [index.html](index.html) · `#home`, `#about` | Page description, JSON-LD, recruiter view, [engine.js](engine.js) |
| Job title, dates or education | [index.html](index.html) · `#experience` | Search for the previous title and `final-year` across the repo. Update the CV and the assistant's answers. |
| Projects or skill examples | [index.html](index.html) · `#work`, `#lanes` | [systems.js](systems.js), [experience.js](experience.js), [labs.js](labs.js) |
| Public résumé | [Om_Shewale_Resume.pdf](Om_Shewale_Resume.pdf) | Replace the file under the same name. Check both view and download. |
| Ask Om | [engine.js](engine.js), [orbit.js](orbit.js) | [notebook.js](notebook.js), [tools/train_intent.py](tools/train_intent.py) |
| Robot and skill animations | [studio.js](studio.js), [motion.js](motion.js) | [studio.css](studio.css) and the images in [assets](assets/) |
| Bridge, traffic and water | [mumbai.js](mumbai.js), [tide.js](tide.js) | [style.css](style.css), [photo credits](assets/credits.txt) |
| Fonts, layout or colors | [style.css](style.css) | The CSS file for the section, e.g. [experience.css](experience.css) |

## Publish an update

For a small edit, open the file on GitHub, click the pencil, preview the diff and commit to `main`. For local edits, run `git pull --ff-only` before starting work. After testing, stage only the files you changed. For example, a role change that edits two files looks like this.

```sh
python3 tools/check.py
git add index.html engine.js
git diff --cached
git commit -m "Update my role and Ask Om answers"
git push origin main
```

GitHub Pages uses **Settings → Pages → Deploy from a branch → main → / (root)**. Configure this once if Pages is disabled. GitHub republishes the site after each push, and the deployment appears in the **Actions** tab. The empty `.nojekyll` file tells Pages to serve the static files directly. Changes here are independent of any older hosted copy.

Keep personal documents, credentials and local drafts out of this public repository. If the site moves to a custom domain, change the canonical link, Open Graph URL, social image and JSON-LD URL in `index.html` together.

## Check changes

Run `python3 tools/check.py` with Python 3.9+ and Node.js 20+ installed. On Windows use `py tools/check.py`. This checks scripts, local links, markup IDs, structured data, SVGs and the PDF header. It does not contact external services. Test navigation, keyboard controls, the assistant, mobile layout, reduced motion, the project demos and the résumé in a browser before publishing.

## Implementation notes

- **Resume** — publish only the redacted `Om_Shewale_Resume.pdf`. Remove any personal phone text, links and metadata before uploading a replacement. Compare the downloaded bytes and rendered layout with the intended public copy.
- **Skills** — edit the four groups inside `#lanes` in `index.html`. Each chip includes an example in `data-note` and a target in `data-project`. The name becomes a lowercase, hyphenated section ID unless the external mapping in `portfolio.js` overrides it. Edit the full technical profile in the same section. Keep each animated row wider than the visible strip.
- **Projects** — edit the articles in `#work`. The gateway, email and contract examples use `systems.js`. The ResuMint sample builder uses `resumint.js` and `resumint.css`. It splits sample sentences locally, keeps drafts in memory and prints the selected layout. Its 3D model is in `labs.js`. The timetable and retrieval examples use `experience.js`. They run in the browser on sample data. They never send employee documents or visitor input to a service.
- **3D simulators** — `labs.js` draws the five models using WebGL 2 or a software renderer. It reads each article’s `modelchange` events, so keep the simulator controls and state changes in `systems.js`, `resumint.js` and `experience.js`. `labs.css` styles the project panels and expanded dialog. Use the expand button to inspect a model, drag or press Left and Right to orbit, and press Home to reset the camera. Enter and Space activate the model. Keyboard users can choose an exact slot via Show time grid.
- **Career and education** — edit `#experience` and the matching introduction. Keep the placement marked upcoming until joining is confirmed. Each retrieval stage has a label and explanation in the HTML. With scripts disabled the two flows remain readable as lists.
- **Contact** — edit the social links, JSON-LD and visible email address together. Instagram appears in Contact. The copy control reads the displayed address.
- **Living robot** — `studio.js` builds a WebGL 2 model and uses the same renderer in the hero, header and Contact section. Its local gestures react to taps, idle time, resume download clicks, project events and successful email copy. No analytics, assistant API or camera access is involved. The pause button disables travel. Reduced motion starts in this state. The robot keeps its existing drag, arrow keys and cube link. If WebGL is unavailable, the site loads individual pre-rendered poses on demand. These use `assets/orbit-*.webp` and the original `assets/orbit.webp` poster. The hero and HTML controls share a 1000 × 880 design area in `studio.css`.
- **Interactive tours** — `labs.js` contains the architecture models, five-step explanations and camera gestures for the five projects and the employee retrieval example.
- **Mumbai view** — The original photo supplies the bridge and skyline at 1280–6240 pixels wide. Both photos and the moving lights share the same 3:2 crop in `style.css`. The road starts at row 256 of the 1536 × 1024 scene. The water starts at row 528. The browser imports `tide.js` when the section comes into view and motion is enabled. Its WebGL 2 pass combines five wave scales and projects the bridge and city lights onto the changing surface. The pass adapts to screen density and drops resolution under sustained rendering load. The two `sea-surface*.webp` images are frames of that shader at 3.24 seconds for reduced motion or unavailable WebGL. Without WebGL a small 2D canvas models changing exposure over the still using two wave scales. The light glints in `mumbai.js` also work if the water module cannot load. If reframing the photo, check the waterline, both light maps and the image source sets together.
- **Motion** — Scroll controls the cube's transfer from the hero to the toolkit. While visible, the cube and two rings of skill coins rotate on a separate clock in `motion.js`. The 31 logos come from the toolkit images. Narrow screens share the front and back of each coin between skills. WebGL 2 draws the coins, with a canvas fallback for slow or unavailable graphics. The toolkit pause button freezes the rings. The robot pause button and reduced motion hide the transition. Open `#relay` to inspect the orbits.
- **Ask Om** — Press / or open `#ask` for Orbit, a local portfolio assistant. `engine.js` combines typed questions, the last project or comparison, toolkit examples and curated answers. `intent.js` is a compact SVM trained on authored questions. Run `python tools/train_intent.py` with scikit-learn 1.8 and NumPy to retrain after editing those examples. No build is required to edit the project explanations. Keep the recruiter summary, dates and example answers synchronized with the portfolio.
- **Chat interactions** — `orbit.js` and `orbit.css` handle the launcher, project comparisons, inline request trace, job skill matching and challenge. Open `#ask/quiz/0` for a sample shared round. Shared links encode only the quiz selection. Questions stay in page memory for up to 18 turns. New chat or reload clears them. Optional read-aloud uses local speech voices. Chat can miss unusual wording and only covers the public portfolio. `studio.js` lends the existing robot rig to the welcome screen. Slower devices can display pre-rendered poses. `notebook.js` handles the dialog tabs, the recruiter summary at `#recruiter`, Ctrl or Cmd + K commands and optional sound.
- **Challenges and activity** — `notebook.js` also handles the five challenges and the optional statistics view. Opening Developer activity requests public profile data from GitHub REST, GitHub Contributions API and Alfa LeetCode API. Requests omit credentials and referrers. The services can see normal network information such as IP addresses. If a request fails, a dated snapshot stays visible. Edit the snapshot and its date together. The three permitted endpoints are scoped by host in the HTML content security policy.
- **Visuals** — `next.css` adds the overlay, dialog and tour styles. `style.css` defines the base system. `experience.css` covers toolkit refinements, the timetable, timeline and Instagram. Images, local fonts, icons and license notices are in `assets/`. Company logo sources are listed in `assets/credits.txt`.
