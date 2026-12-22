# Fabled Lands

[Play in your browser](https://sugoto.github.io/fabledlands/). To play offline, download `index.html` and open it in a browser with JavaScript enabled.

The first six gamebooks by Dave Morris and Jamie Thomson, illustrated with period engravings that follow the story, and with local adventure records. Adapted from the [JaFL archive](https://sourceforge.net/p/flapp/code/HEAD/tree/trunk/) at revision 85, including its structured passages and maps. The browser engine follows Jonathan Mann’s Java rules. Text and artwork remain the property of their respective creators. Scenery uses public-domain engravings by Gustave Doré and prints by Hokusai and Hiroshige. Icons are by Lorc and Delapouite ([game-icons.net](https://game-icons.net), CC BY 3.0). Credits and font licences are in the edition notes.

## Install on Android

Visit the site in Chrome, wait for **Ready offline**, then select **Install app** or use Chrome’s **Add to Home screen → Install**. The installed reader opens in its own window and stores all six volumes offline. It reopens at the passage where you stopped. When an update has downloaded, a dot appears on **More**: open it and tap **Update ready · Restart**. Export saves before clearing browser storage.

## Playing

Select a hero. The reader processes mandatory effects when you arrive. Tap the dice or a combat control to resolve encounters. Optional purchases, skill selections and loot are yours to choose. The journal and pack travel across volumes. On a phone, the bottom bar shows your Stamina and Shards and opens your hero, pack and map. Android Back closes a panel, then returns to the library. **More** also has the light and dark themes and the text size. Use Undo for the last action, or Saves (under More on a phone) for snapshots and JSON import/export. Progress stays in the current browser. Export before changing devices or switching between a local copy and the site.

This is an independent adaptation. Unusual encounter scripts can differ from the Java client. The editable sheet and passage index remain available for corrections. Routes to volumes beyond VI are outside this collection.

## Development

The self-contained page holds the only copy of the books and maps, so keep it when editing the source. Styles, scenery, icons and fonts live in `src/`. From the repository root, run `python3 build.py` to refresh the interface and interpreter from `src/` and `node test.cjs` to exercise the engine without a browser. No external libraries are required.
