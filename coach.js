// Runs the coach off the main thread, so the game never stutters.
importScripts('engine.js');
onmessage = e => postMessage({ id: e.data.id, tip: Engine.coach(e.data.tiles, e.data.pair) });
