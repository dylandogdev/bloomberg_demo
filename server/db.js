import fs from "fs";
import path from "path";

const dataFilePath = path.join(process.cwd(), "data", "playlists.json");

// Loaded once, at process startup, and mutated in place from then on.
// This is the piece that makes the reference-sharing bugs survive across
// separate HTTP requests: if we re-read playlists.json on every request,
// JSON.parse would hand back brand new objects every time, and the
// "same object reference" bugs would be invisible after the very first
// write. The JSON file below is still the on-disk copy you can open and
// inspect, but it is not what a running server reads from.
let cachedPlaylists = JSON.parse(fs.readFileSync(dataFilePath, "utf-8"));

export function readPlaylists() {
  return cachedPlaylists;
}

export function writePlaylists(playlists) {
  cachedPlaylists = playlists;
  const fileContents = JSON.stringify(playlists, null, 2);
  fs.writeFileSync(dataFilePath, fileContents, "utf-8");
}
