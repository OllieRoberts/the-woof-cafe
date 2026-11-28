# The Woof Cafe

Take dog orders, make treats and stock the display cabinet in a browser game inspired by [Bone Collector](https://github.com/OllieRoberts/bone-collector).

1. Read the dog's order at the counter.
2. The kitchen selects the current order’s recipe. Add its two ingredients and select **Make & serve** for quick service. Use **Make & stock** to fill the cabinet.
3. Select a treat in the display cabinet and choose **Serve treat**.
4. Earn three stars to unlock judging. You can keep serving up to six customers before starting the final. Serve all three judges to win the Gold Paw Award.
5. Use **Design café** to name your shop and choose one of three styles.

There are 18 cookable dishes and nine regulars. Orders are unique within a day, and the next day draws from a different order menu.

Your current day, cabinet stock and café design save in your browser. After judging, **Open for a new day** resets the orders and stock and keeps your café design.

## First-person café

Select **Explore café** to step into the kitchen. Move with WASD or the arrow keys, and drag the view to look around. On touch screens, use the movement pad. Approach the prep bench, cabinet or counter and press **E** or tap its action to jump straight to that station in service mode. The 3D cabinet shows dishes you’ve stocked, and **Decorate** lets you change the walls, benches, rug and finishing touches. Decorations save in your browser.

## Rush Mode

Select **Start Rush** for a 60-second timed shift. Correct orders earn points and boost your streak. Serve within five seconds for bonus points, and earn three extra seconds every three correct orders in a row. Every fourth order is an Express order with a bigger speed bonus. On a keyboard, use the ingredient keys shown on the tiles and press **S** to make and serve. The shift ends when the clock runs out or you serve all 18 orders. Your best score saves in the browser, and you can return to your saved Café Day at any time.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server 8000` in this folder and visit [localhost:8000](http://localhost:8000/).

## GitHub Pages

In the repository's **Settings → Pages**, set the source to **Deploy from a branch** and select **main** and **/ (root)**. The site uses plain HTML, CSS and JavaScript.

Pip, Scout, Maple and Judge Pickles use sprites from Ollie Roberts' Bone Collector project. The other eight portraits were created for The Woof Cafe.
