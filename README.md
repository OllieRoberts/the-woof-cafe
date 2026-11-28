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

Select **Explore café** to walk between the kitchen, ordering area and seating lounge. Move with WASD, the arrow keys or the movement pad, and drag the view to look around. Approach the prep bench, cabinet or counter and press **E** or tap the station action. You can cook, stock and serve dishes, check orders and ring the counter bell while staying in the room.

Open **Decorate** to show the decorating strip. Drag an item onto a clear spot or select it and tap where it should go. With a keyboard, aim using the arrow keys and Page Up / Page Down, then choose **Place at marker**. If the marker is blocked, the game uses a clear spot nearby. To skip aiming, choose **Place nearby**. Click a placed item or choose it from **Placed items** to pick it up, then place it again or choose **Remove picked-up item**. **Undo last** removes the latest item in the list. Wall colours, bench finishes, rugs, finishing touches and placed items carry through to the service view and save in your browser.

The **Bathroom** door is on the right-hand side of the seating lounge. Walk up and press **E** or choose **Open bathroom door** to enter.

## Garden and dog play pen

Walk to the front door from the seating lounge. Use **E** or the door action to open it. Follow the path through the garden to the fenced dog play pen, open its gate, and choose **Toss ball** to play fetch with Mochi. Both the door and gate work from either side.

## Paw Coins and the café shop

Correctly served orders earn 8 Paw Coins for a regular customer, 12 for a judge and 4 in Rush Mode. Open the café shop from the coin balance, or choose **Shop for more décor** in the first-person decorating strip. Purchased items unlock permanently for placement. Your coin balance and purchases save in your browser.

## Rush Mode

Select **Start Rush** for a 60-second timed shift. Correct orders earn points and boost your streak. Serve within five seconds for bonus points, and earn three extra seconds every three correct orders in a row. Every fourth order is an Express order with a bigger speed bonus. On a keyboard, use the ingredient keys shown on the tiles and press **S** to make and serve. The shift ends when the clock runs out or you serve all 18 orders. Your best score saves in the browser, and you can return to your saved Café Day at any time.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server 8000` in this folder and visit [localhost:8000](http://localhost:8000/).

## GitHub Pages

In the repository's **Settings → Pages**, set the source to **Deploy from a branch** and select **main** and **/ (root)**. The site uses plain HTML, CSS and JavaScript.

Pip, Scout, Maple and Judge Pickles use sprites from Ollie Roberts' Bone Collector project. The other eight portraits were created for The Woof Cafe.
