/* Patch Garden — the game rules. This file does not depend on the browser. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PatchGarden = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const WIDTH = 12, HEIGHT = 8, MAX_ENERGY = 3;
  const COLORS = ["rose", "mint", "violet"];
  const DIRECTIONS = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };

  const LEVELS = [
    {
      name: "First Bloom", spawn: [0,7],
      walls: [[4,1],[4,2],[4,3],[7,4],[7,5],[7,6],[2,5],[3,5]],
      patches: [[1,1],[10,1],[5,6]], terminals: [[9,6],[1,6],[10,3]],
      patrols: [[[5,2],[6,2],[7,2],[8,2],[9,2],[8,2],[7,2],[6,2]]]
    },
    {
      name: "Broken Network", spawn: [0,7],
      walls: [[3,0],[3,1],[3,2],[3,4],[3,5],[3,6],[8,1],[8,2],[8,3],[8,5],[8,6],[5,4],[6,4]],
      patches: [[1,0],[6,1],[10,6]], terminals: [[10,0],[1,5],[5,7]],
      patrols: [[[4,3],[5,3],[6,3],[7,3],[6,3],[5,3]], [[9,4],[10,4],[11,4],[10,4]]]
    },
    {
      name: "The Last Glitch", spawn: [0,7],
      walls: [[2,0],[2,1],[2,2],[2,4],[2,5],[5,2],[5,3],[5,5],[5,6],[8,0],[8,1],[8,3],[8,4],[8,6],[9,6]],
      patches: [[0,0],[6,0],[11,7]], terminals: [[10,1],[3,6],[0,4]],
      patrols: [[[3,1],[4,1],[5,1],[6,1],[7,1],[6,1],[5,1],[4,1]], [[6,4],[7,4],[7,5],[6,5]], [[9,3],[10,3],[11,3],[11,4],[10,4],[9,4]]]
    }
  ];
  const eq = (a,b) => a[0] === b[0] && a[1] === b[1];
  const copy = p => [p[0],p[1]];
  function makeLevel(index, previous) {
    const map = LEVELS[index];
    return {
      level: index, status: "playing", player: copy(map.spawn), carry: null,
      energy: previous ? previous.energy : MAX_ENERGY,
      moves: previous ? previous.moves : 0,
      repairs: previous ? previous.repairs : 0,
      hits: previous ? previous.hits : 0, turn: 0,
      patches: map.patches.map((p,i) => ({color:COLORS[i], pos:copy(p), origin:copy(p), state:"available"})),
      terminals: map.terminals.map((p,i) => ({color:COLORS[i],pos:copy(p),fixed:false})),
      bugs: map.patrols.map(path => ({path:path.map(copy),index:0})),
      message: "Collect a patch, then match it to its terminal.", event: "start"
    };
  }
  const start = () => makeLevel(0);
  const bugPos = b => b.path[b.index];
  function drop(state) {
    if (state.status !== "playing" || !state.carry) return state;
    const patch = state.patches.find(p => p.color === state.carry);
    patch.state = "available";
    patch.pos = copy(patch.origin);
    state.carry = null; state.event = "drop";
    state.message = "Patch returned to its original tile.";
    return state;
  }
  function hit(state) {
    state.energy--; state.hits++;
    if (state.carry) drop(state);
    state.player = copy(LEVELS[state.level].spawn);
    state.event = "hit";
    state.message = state.energy > 0 ? "Glitch! Lost one energy. Back at the spawn." : "Out of energy. Try another run!";
    if (!state.energy) state.status = "lost";
  }
  function step(state, direction) {
    if (state.status !== "playing" || !DIRECTIONS[direction]) return state;
    const [dx,dy] = DIRECTIONS[direction];
    const next = [state.player[0]+dx, state.player[1]+dy];
    state.event = "";
    if (next[0]<0 || next[1]<0 || next[0]>=WIDTH || next[1]>=HEIGHT || LEVELS[state.level].walls.some(w => eq(w,next))) {
      state.message = "That tile is blocked."; state.event = "blocked"; return state;
    }
    state.player = next;
    state.moves++; state.turn++;
    // Moving bugs advance only after every second valid step.
    if (state.bugs.some(b => eq(next,bugPos(b)))) { hit(state); return state; }
    if (state.turn % 2 === 0) state.bugs.forEach(b => b.index = (b.index+1) % b.path.length);
    if (state.bugs.some(b => eq(next,bugPos(b)))) { hit(state); return state; }

    const patch = state.patches.find(p => p.state === "available" && eq(p.pos,next));
    if (patch && !state.carry) {
      patch.state = "carried"; state.carry = patch.color;
      state.message = "Patch collected. Find the matching terminal!";
      state.event = "collect";
    }
    const terminal = state.terminals.find(t => !t.fixed && eq(t.pos,next));
    if (terminal) {
      if (state.carry === terminal.color) {
        terminal.fixed = true; state.repairs++;
        state.patches.find(p => p.color === state.carry).state = "used";
        state.carry = null; state.event = "repair";
        state.message = "Terminal repaired!";
        if (state.terminals.every(t => t.fixed)) {
          state.status = state.level === LEVELS.length-1 ? "won" : "level-complete";
          state.message = state.status === "won" ? "The garden is restored!" : "Garden restored. Next stage unlocked!";
          state.event = "complete";
        }
      } else {
        state.message = "This terminal needs the matching patch.";
      }
    }
    return state;
  }
  function advance(state) {
    if (state.status !== "level-complete") return state;
    // Reward a stage clear with one energy, without exceeding the starting total.
    const carry = Object.assign({}, state, {energy: Math.min(MAX_ENERGY,state.energy+1)});
    return makeLevel(state.level+1,carry);
  }
  function score(state) {
    return Math.max(0, state.repairs*100 - state.moves - state.hits*25);
  }
  return {WIDTH,HEIGHT,MAX_ENERGY,COLORS,LEVELS,DIRECTIONS,start,step,drop,advance,score,bugPos};
});
