// The Minute Thief • generated from src/ by npm run build
"use strict";
(() => {
  // src/common.ts
  var STEP = 1 / 120;
  var TAU = 2 * Math.PI;
  var clamp = (v, min, max) => v < min ? min : v > max ? max : v;
  var mix = (a, b, f) => a + (b - a) * f;
  var approach = (a, b, step) => a + clamp(b - a, -step, step);
  var pad = (val) => String(val).padStart(2, "0");
  var roman = ["I", "II", "III", "IV", "V"];
  function stopwatch(seconds, decimals = false) {
    return Math.floor(seconds / 60) + ":" + pad(Math.floor(seconds % 60)) + (decimals ? "." + pad(Math.floor(seconds * 100) % 100) : "");
  }
  function random(seed) {
    let a = Math.floor(seed) | 0;
    return () => {
      a = Math.imul(a, 1664525) + 1013904223 >>> 0;
      return a / 4294967296;
    };
  }
  var neutral = () => ({
    move: 0,
    jump: false,
    jumpDown: false,
    dash: false,
    echo: false,
    echoDown: false,
    swap: false
  });
  var emptySlot = () => ({
    checkpoint: 0,
    seconds: 0,
    tries: 0,
    coins: [],
    birds: [],
    helped: false
  });
  var travel = (m, t) => m ? Math.sin(t * TAU / m.period + m.offset) : 0;

  // src/heist.ts
  var attractions = {
    0: "Return Post",
    1: "Second Shift",
    2: "The Signal Box",
    3: "The Secret Knock",
    5: "The Last Hand"
  };
  var chaptersWithActs = [0, 1, 2, 3, 5];
  var isAttraction = (id2) => id2 in attractions;
  var EncounterBase = class {
    constructor() {
      this.time = 0;
      this.faults = 0;
      this.done = 0;
      this.assist = false;
      this.helped = false;
      this.signals = [];
    }
    advance() {
      if (this.assist) this.helped = true;
      this.time += STEP;
      if (this.done > 0) {
        this.done += STEP;
        return false;
      }
      return true;
    }
    complete() {
      this.signals.push("complete");
      this.done = STEP;
    }
  };

  // src/shift.ts
  var dies = ["dash", "echo", "jump", "swap"];
  var keycaps = ["D", "F", "J", "K"];
  var padcaps = ["X", "Y", "A", "B"];
  var short = [4, 7, 10, 12, 14, 15, 17, 19];
  var long = [
    3,
    6,
    8,
    11,
    13,
    15,
    16,
    18,
    21,
    23,
    25,
    26,
    28,
    30,
    32,
    33,
    35,
    37,
    39,
    41,
    43,
    44,
    46,
    48,
    49,
    51,
    53,
    54,
    56,
    59
  ];
  var pins = [
    14,
    23,
    13,
    24,
    12,
    34,
    23,
    14,
    13,
    24,
    34,
    12,
    14,
    23,
    13,
    24,
    12,
    13,
    24,
    23,
    34,
    12,
    14,
    13,
    24,
    34,
    23,
    14,
    12,
    34
  ];
  var SecondShift = class extends EncounterBase {
    constructor(encore = false) {
      super();
      this.encore = encore;
      this.id = 1;
      this.tape = [];
      this.pressed = [0, 0, 0, 0];
      this.copy = [0, 0, 0, 0];
      this.wrong = [0, 0, 0, 0];
      this.pass = 0;
      this.score = 0;
      this.duets = 0;
      this.count = 0;
      this.change = 0;
      this.cursor = 0;
      this.end = 0;
      this.half = this.end = (encore ? 30 : 10) * 120;
      const chart = encore ? long : short;
      this.total = chart.length * 2;
      this.rows = this.original = chart.map((beat, i) => {
        const pin = pins[i];
        return {
          at: beat * 60,
          pair: [Math.floor(pin / 10) - 1, pin % 10 - 1],
          first: -1,
          firstAt: 0,
          replyAt: 0,
          clean: true,
          stamps: 0,
          played: false,
          closed: false,
          early: chart[i - 1] === beat - 1 ? 30 : 55,
          late: chart[i + 1] === beat + 1 ? 29 : 43
        };
      });
    }
    // A two-part story checkpoint stores the actual keys, not a list of
    // awarded points. Replaying them rebuilds the live tickets and the echo.
    save() {
      return this.tape.map((p) => 4 * p.tick + p.key);
    }
    resume(tape) {
      if (this.count || this.pass || this.encore) return;
      const entries = new Set(tape);
      for (let t = 1; t <= this.half; t++) {
        const k = neutral();
        for (let i = 0; i < 4; i++) if (entries.has(t * 4 + i)) k[dies[i]] = true;
        this.tick(k);
      }
      this.signals.length = 0;
    }
    get remaining() {
      return Math.max(0, this.end - this.count + (this.pass ? 0 : this.half)) * STEP;
    }
    get focus() {
      return this.rows.find((r) => !r.closed && this.count >= r.at - r.early && this.count <= r.at + r.late);
    }
    get next() {
      return this.rows.find((r) => !r.closed);
    }
    get repair() {
      return this.pass >= 2;
    }
    get recording() {
      return this.pass === 0;
    }
    isLive(row, lane) {
      return row.pair.includes(lane) && !(row.stamps & 1 << lane) && (!this.recording || row.first < 0);
    }
    // Both punches must have happened. An early answer waits for the echo,
    // and a late one rings immediately. The target is the player's own timing.
    duet(r) {
      if (!this.encore || !r.played || !r.replyAt || !r.clean || this.assist) return;
      if (Math.abs(r.replyAt - r.firstAt) > 12) return;
      ++this.duets;
      this.link = { pair: r.pair, echo: r.first, time: this.time };
      this.signals.push("unison");
    }
    stamp(lane) {
      const r = this.focus;
      if (r && (r.stamps === (1 << r.pair[0] | 1 << r.pair[1]) || this.recording && r.first >= 0)) return;
      const ok = r && this.isLive(r, lane);
      if (this.recording) this.tape.push({ tick: this.count, key: lane, row: ok ? r : null });
      if (!r || !ok) {
        if (r) r.clean = false;
        this.signals.push("clink");
        this.wrong[lane] = 0.18;
        ++this.faults;
        return;
      }
      if (this.recording) {
        r.first = lane;
        r.firstAt = this.count;
      } else if (this.pass === 1 && r.first >= 0) {
        r.replyAt = this.count;
        this.duet(r);
      }
      this.pressed[lane] = 0.28;
      r.stamps |= 1 << lane;
      ++this.score;
      this.signals.push("punch");
    }
    turn() {
      if (this.pass && (this.encore || this.score === this.total)) {
        this.complete();
        return;
      }
      this.count = 0;
      this.pass++;
      this.change = 0.83;
      this.pressed.fill(0);
      this.copy.fill(0);
      this.wrong.fill(0);
      this.signals.push(this.pass === 1 ? "back" : "gear");
      if (this.repair) {
        this.rows = this.rows.filter((r) => r.pair.some((i) => this.isLive(r, i)));
        this.end = 240 * this.rows.length + 120;
      }
      for (const [i, row] of this.rows.entries()) {
        row.closed = false;
        if (this.repair) {
          row.at = 240 * (i + 1);
          row.early = 107;
          row.late = 92;
        }
      }
    }
    tick(keys2) {
      if (!this.advance()) return;
      this.count++;
      this.change = Math.max(0, this.change - STEP);
      for (let j = 0; j < 4; j++) {
        this.copy[j] = Math.max(0, this.copy[j] - STEP);
        this.pressed[j] = Math.max(0, this.pressed[j] - STEP);
        this.wrong[j] = Math.max(0, this.wrong[j] - STEP);
      }
      if (this.pass === 1) {
        while (this.cursor < this.tape.length && this.tape[this.cursor].tick <= this.count) {
          const p = this.tape[this.cursor++];
          this.copy[p.key] = p.row ? 0.29 : 0.1;
          if (p.row) {
            p.row.played = true;
            this.signals.push("copy");
            this.duet(p.row);
          }
        }
      }
      if (this.encore && dies.reduce((n, key2) => n + Number(keys2[key2]), 0) > 1) {
        const r2 = this.focus;
        if (r2) r2.clean = false;
      }
      for (let i = 0; i < 4; i++) if (keys2[dies[i]]) this.stamp(i);
      const r = this.focus;
      if (this.assist && r && this.count === r.at + 9) {
        for (const i of r.pair) if (this.isLive(r, i)) this.stamp(i);
      }
      const next = this.next;
      if (next && this.count > next.at + next.late) {
        if (next.pair.some((i) => this.isLive(next, i))) {
          this.signals.push("clink");
          ++this.faults;
        }
        next.closed = true;
      }
      if (this.count >= this.end) this.turn();
    }
  };

  // src/icons.ts
  var shapes = {
    play: '<path fill="currentColor" stroke-width="1" d="M6 3l15 9-15 9z"/>',
    prev: '<path d="M20 12H4m8-8-8 8 8 8"/>',
    arrow: '<path d="M3 12h17m-8-8 8 8-8 8"/>',
    pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
    sound: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-12q7.5 8 0 16"/>',
    mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
    full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
    shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
    book: '<path d="M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14"/><path d="M6 9h2m-2 4h2m8-4h2m-2 4h2" stroke-width="1.3"/>',
    gear: '<path d="M10 2h4l.6 2.5 2.1.9 2.2-1.3 2.9 3-1.3 2.1.9 2.2 2.4.7v4l-2.4.7-.9 2.2 1.3 2.2-2.9 2.9-2.2-1.3-2.1.9-.7 2.4h-4l-.6-2.4-2.1-.9-2.2 1.3-2.9-2.9L3.3 19l-.9-2.2L0 16v-4l2.4-.7.9-2.2L2 7l3-3 2.2 1.3 2.2-.9z" transform="translate(2 0) scale(.84)"/><circle cx="12" cy="12" r="3.5"/>',
    chapters: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3V6ZM9 3v15m6-12v15"/>',
    letter: '<path d="M2 5h20v14H2zM3 6l9 7 9-7m-18 12 6-6m12 6-6-6"/>',
    close: '<path d="M5 5l14 14M19 5 5 19"/>',
    back: '<path d="M4 4v6h6m-6 0a8.5 8.5 0 1 1 1 7"/>',
    home: '<path d="M2 11 12 2l10 9m-18-1v11h6v-7h4v7h6V10"/>',
    check: '<path d="m3 12 6 6L21 5"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    jump: '<path d="M4 12l8-8 8 8m-8-8v16" stroke-width="3"/>',
    left: '<path fill="currentColor" d="M17 4v16L5 12z"/>',
    right: '<path fill="currentColor" d="M7 4v16l12-8z"/>',
    dash: '<path d="M6 5l7 7-7 7m8-14 7 7-7 7M1 9h3m-3 6h3" stroke-width="2.6"/>',
    swap: '<path d="M3 8h17l-5-5m6 13H4l5 5" stroke-width="2.6"/>',
    echo: '<path d="M3 9a9 9 0 1 1 0 6M3 3v6h6m3-2v5l4 2"/>',
    timer: '<circle cx="12" cy="14" r="8"/><path d="M9 2h6m-3 0v4m0 4v4l3 1m3-7 2-2"/>',
    key: '<path d="M14 12.5a5 5 0 1 0-2-2L2 20v2h4l2-2v-2h2v-2z"/><circle cx="17" cy="7" r="1"/>',
    bird: '<path d="m2 10 4-3 5 5 9-10-2 9 4 7-10-1-4 3-3-10H2Zm5 0 2 9 9-8m-7 1-2 7 11-16"/>',
    star: '<path fill="currentColor" d="M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>'
  };
  function icon(name) {
    return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9">' + shapes[name] + "</svg>";
  }
  function button(action2, text, pic, kind = "menu-link", attrs = "") {
    const star2 = kind.includes("ticket") ? icon("star") : "";
    return '<button type="button" class="' + kind + '" data-do="' + action2 + '" ' + attrs + ">" + star2 + (pic ? icon(pic) : "") + "<span>" + text + "</span>" + star2 + "</button>";
  }
  function tool(action2, label2, pic, caption = "") {
    return '<button type="button" class="tool" data-do="' + action2 + '" aria-label="' + label2 + '" title="' + label2 + '">' + icon(pic) + (caption ? "<span>" + caption + "</span>" : "") + "</button>";
  }

  // src/input.ts
  var commands = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    Space: "jump",
    ArrowUp: "jump",
    KeyW: "jump",
    KeyZ: "jump",
    ShiftLeft: "dash",
    ShiftRight: "dash",
    KeyX: "dash",
    KeyJ: "dash",
    KeyQ: "swap",
    ArrowDown: "swap",
    KeyS: "swap",
    KeyE: "echo",
    KeyC: "echo",
    KeyK: "echo"
  };
  var nav = {
    KeyW: "up",
    KeyS: "down",
    KeyA: "left",
    KeyD: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    Space: "next",
    Enter: "next",
    NumpadEnter: "next",
    Escape: "back",
    KeyP: "pause",
    KeyR: "retry",
    KeyM: "mute",
    KeyF: "full",
    KeyL: "journal"
  };
  var padFunction = {
    0: "next",
    1: "back",
    3: "journal",
    8: "retry",
    9: "pause",
    12: "up",
    13: "down",
    14: "left",
    15: "right"
  };
  var padKey = {
    0: "jump",
    1: "swap",
    13: "swap",
    2: "dash",
    3: "echo",
    4: "echo",
    5: "dash",
    14: "left",
    15: "right"
  };
  var Controls = class {
    constructor(action2, unlock) {
      this.action = action2;
      this.unlock = unlock;
      this.active = /* @__PURE__ */ new Map();
      this.pressed = /* @__PURE__ */ new Set();
      this.pad = /* @__PURE__ */ new Set();
      this.pointers = /* @__PURE__ */ new Set();
      this.panel = document.querySelector("#touch");
      this.playing = false;
      this.pressOpen = false;
      this.sequence = false;
      this.wasTouch = false;
      this.hadPad = false;
      this.scheme = "keys";
      if (matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0) this.useTouch();
      const key2 = (op, name, pic) => '<button aria-label="' + name + '" data-hold="' + op + '">' + icon(pic) + "<span>" + name + "</span></button>";
      this.panel.innerHTML = '<div class="directions">' + key2("left", "Left", "left") + key2("right", "Right", "right") + '</div><div class="skills">' + key2("swap", "Swap", "swap") + key2("echo", "Echo", "echo") + key2("dash", "Dash", "dash") + key2("jump", "Jump", "jump") + "</div>";
      window.addEventListener("keydown", (e) => this.keyDown(e));
      window.addEventListener("keyup", (e) => this.active.delete(e.code));
      window.addEventListener("blur", () => this.clear());
      window.addEventListener(
        "pointerdown",
        (e) => {
          this.unlock();
          if (e.pointerType === "touch" || e.pointerType === "pen") this.useTouch();
          else if (this.scheme === "pad") this.scheme = "keys";
        },
        { capture: true }
      );
      window.addEventListener(
        "pointerup",
        (e) => {
          if (e.pointerType !== "mouse") this.unlock();
        },
        { capture: true }
      );
      this.panel.addEventListener("pointerdown", (e) => {
        if (!this.playing) return;
        e.preventDefault();
        this.pointers.add(e.pointerId);
        this.panel.setPointerCapture(e.pointerId);
        this.pointer(e);
      });
      this.panel.addEventListener("pointermove", (e) => {
        if (this.pointers.has(e.pointerId)) this.pointer(e);
      });
      const release = (e) => {
        this.pointers.delete(e.pointerId);
        this.active.delete("touch" + e.pointerId);
        this.styleTouch();
      };
      this.panel.addEventListener("pointerup", release);
      this.panel.addEventListener("pointercancel", release);
      this.panel.addEventListener("lostpointercapture", release);
      this.panel.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    get touch() {
      return this.scheme === "touch";
    }
    useTouch() {
      this.wasTouch = true;
      this.scheme = "touch";
      this.panel.hidden = !this.playing || this.sequence;
    }
    styleTouch() {
      for (const el2 of this.panel.querySelectorAll("[data-hold]")) {
        el2.classList.toggle("held", this.down(el2.dataset.hold));
      }
    }
    pointer(e) {
      const el2 = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-hold]");
      const id2 = "touch" + e.pointerId, k = el2?.dataset.hold;
      if (k) {
        if (this.active.get(id2) !== k) this.press(id2, k);
      } else this.active.delete(id2);
      this.styleTouch();
    }
    keyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!e.repeat) this.unlock();
      const typing = e.target instanceof HTMLInputElement;
      if (typing && e.code !== "Escape" && e.code !== "KeyP") return;
      if (this.pressOpen && this.playing && this.sequence) {
        const lane = keycaps.findIndex(
          (letter, i) => e.code === "Key" + letter || e.code === "Digit" + (i + 1)
        );
        if (lane >= 0) {
          e.preventDefault();
          if (!e.repeat) {
            this.scheme = "keys";
            this.press(e.code, dies[lane]);
          }
          return;
        }
      }
      if (!commands[e.code] && !nav[e.code]) return;
      e.preventDefault();
      if (e.repeat) {
        const op = commands[e.code];
        if (this.playing && (op === "left" || op === "right")) this.active.set(e.code, op);
        return;
      }
      this.scheme = "keys";
      this.panel.hidden = true;
      if (this.playing && commands[e.code]) this.press(e.code, commands[e.code]);
      else if (nav[e.code]) this.action(nav[e.code]);
    }
    press(id2, op) {
      if (!this.down(op)) this.pressed.add(op);
      this.active.set(id2, op);
    }
    down(op) {
      for (const k of this.active.values()) if (k === op) return true;
      return false;
    }
    bindSequence(el2, tapBoard) {
      let dial = -1;
      el2.addEventListener("pointerdown", (e) => {
        if (!this.sequence || !this.playing || e.button > 0) return;
        const button2 = e.target.closest("button");
        const key2 = button2 ? button2.dataset.hold : tapBoard(e.clientX, e.clientY);
        if (!key2) return;
        e.preventDefault();
        el2.setPointerCapture(e.pointerId);
        if (!button2 && (key2 === "rim" || key2 === "echo")) dial = e.pointerId;
        if (key2 !== "rim") this.press("screen" + e.pointerId, key2);
        button2?.classList.add("held");
      });
      el2.addEventListener("pointermove", (e) => {
        if (this.sequence && this.playing && e.pointerId === dial && e.buttons)
          tapBoard(e.clientX, e.clientY, true);
      });
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
        el2.addEventListener(name, (e) => {
          if (dial === e.pointerId) dial = -1;
          this.active.delete("screen" + e.pointerId);
          for (const b of el2.querySelectorAll(".held")) {
            if (!this.down(b.dataset.hold)) b.classList.remove("held");
          }
        });
      }
      el2.addEventListener("click", (e) => {
        if (e.detail !== 0 || !this.sequence) return;
        const key2 = e.target.closest("button")?.dataset.hold;
        if (key2) this.pressed.add(key2);
      });
    }
    confirm() {
      this.pressed.add("echo");
    }
    setPlaying(playing, sequence = false) {
      this.clear(this.playing && playing);
      this.playing = playing;
      this.sequence = sequence;
      this.panel.hidden = !this.touch || !playing || sequence;
    }
    clear(keepDirection = false) {
      if (!keepDirection) this.active.clear();
      else
        for (const [key2, action2] of this.active) {
          if (action2 !== "left" && action2 !== "right" || key2.startsWith("touch") || key2.startsWith("screen"))
            this.active.delete(key2);
        }
      this.pointers.clear();
      this.pressed.clear();
      this.styleTouch();
    }
    gamepad() {
      let g = null;
      try {
        if (navigator.getGamepads)
          for (const pad2 of navigator.getGamepads()) {
            if (pad2?.connected && pad2.mapping === "standard") {
              g = pad2;
              break;
            }
          }
      } catch {
        return;
      }
      if (!g) {
        if (this.hadPad) {
          this.pad.clear();
          this.clear();
          this.hadPad = false;
          this.scheme = this.wasTouch ? "touch" : "keys";
          if (this.playing) this.action("pause");
        }
        return;
      }
      this.hadPad = true;
      const set = /* @__PURE__ */ new Set();
      for (let i = 0; i < g.buttons.length; i++) {
        const stick = i === 14 && g.axes[0] < -0.43 || i === 15 && g.axes[0] > 0.43 || i === 12 && g.axes[1] < -0.54 || i === 13 && g.axes[1] > 0.54;
        if (!g.buttons[i].pressed && !stick) continue;
        set.add(i);
        if (this.pad.has(i)) {
          if (this.playing && (i === 14 || i === 15)) this.active.set("pad" + i, padKey[i]);
          continue;
        }
        this.scheme = "pad";
        this.panel.hidden = true;
        this.unlock();
        if (this.playing && padKey[i]) this.press("pad" + i, padKey[i]);
        else if (padFunction[i]) this.action(padFunction[i]);
      }
      for (const i of this.pad) if (!set.has(i)) this.active.delete("pad" + i);
      this.pad = set;
    }
    sample() {
      const keys2 = {
        move: Number(this.down("right")) - Number(this.down("left")),
        jump: this.pressed.has("jump"),
        jumpDown: this.down("jump"),
        dash: this.pressed.has("dash"),
        dashDown: this.down("dash"),
        echo: this.pressed.has("echo"),
        echoDown: this.down("echo"),
        swap: this.pressed.has("swap"),
        turn: Number(this.pressed.has("right")) - Number(this.pressed.has("left"))
      };
      this.pressed.clear();
      return keys2;
    }
  };

  // src/images.ts
  var library = /* @__PURE__ */ new Map();
  function art(name) {
    const node = document.getElementById("art-" + name);
    if (!node) return "assets/art/" + name + ".webp";
    const source = node.textContent;
    node.remove();
    return source;
  }
  function picture(name, el2) {
    const existing = library.get(name);
    if (existing) return existing;
    const image = el2 || new Image();
    image.src = art(name);
    library.set(name, image);
    return image;
  }
  function loaded(image) {
    return image.complete && image.naturalWidth > 0;
  }
  function ensureArt(name) {
    const image = picture(name);
    return loaded(image) ? Promise.resolve() : image.decode().catch(() => {
    });
  }

  // src/maps.ts
  var at = (x, y) => ({ x, y });
  var motion = (dx, dy, period, offset = -Math.PI / 2) => ({
    dx,
    dy,
    period,
    offset
  });
  var Route = class {
    constructor(id2, name, art2) {
      this.letters = 0;
      this.d = {
        id: id2,
        name,
        art: art2,
        width: 0,
        floors: [],
        things: [],
        springs: [],
        locks: [],
        arrivals: [],
        hints: [],
        traps: [],
        pickups: [],
        checkpoints: [],
        count: 0,
        goal: at(0, 0)
      };
    }
    floor(x, y, w, kind = "roof", travel2, lock) {
      this.d.floors.push({ x, y, w, kind, travel: travel2, lock });
      return this;
    }
    beam(x, y, w) {
      return this.floor(x, y, w, "beam");
    }
    lift(x, y, w, dx, dy, period, phase) {
      return this.floor(x, y, w, "lift", motion(dx, dy, period, phase));
    }
    carriage(x, y, w, dx = 0, dy = 0, period = 4, phase) {
      return this.floor(x, y, w, "train", motion(dx, dy, period, phase));
    }
    fall(x, y, w = 138) {
      return this.floor(x, y, w, "drop");
    }
    early(from, until, x, y) {
      this.d.arrivals.push({ from, until, x, y });
      return this;
    }
    cp(x, y) {
      this.d.checkpoints.push(at(x, y));
      return this;
    }
    prop(type, x, y, value) {
      this.d.things.push({ x, y, type, value });
      return this;
    }
    lamp(x, y) {
      return this.prop("lamp", x, y);
    }
    sign(x, y) {
      return this.prop("sign", x, y);
    }
    poster(x, y, words) {
      return this.prop("poster", x, y, words);
    }
    trap(kind, x, y, size, travel2, cycle, phase, span) {
      this.d.traps.push({ x, y, kind, size, travel: travel2, cycle, phase, span });
      return this;
    }
    saw(x, y, r = 32, dx = 0, dy = 0, period = 3, phase) {
      return this.trap("saw", x, y, r, motion(dx, dy, period, phase));
    }
    beamRay(x, y, height = 260, cycle = 0, phase = 0) {
      return this.trap("ray", x, y, height, void 0, cycle, phase);
    }
    swing(x, y, len, period, phase = 0, span = 0.64) {
      return this.trap("swing", x, y, len, void 0, period, phase, span);
    }
    inspector(x, y, dx = 85, dy = 0, period = 3.2, phase) {
      return this.trap("sentry", x, y, 26, motion(dx, dy, period, phase));
    }
    seal(x, y, h = 240) {
      return this.trap("seal", x, y, h);
    }
    spring(x, y) {
      this.d.springs.push(at(x, y));
      return this;
    }
    gate(x, y, ...plates) {
      this.d.locks.push({ plates, gate: at(x, y), finishX: x + 18 });
      return this;
    }
    bridge(x, y, w, ...plates) {
      this.d.locks.push({ plates, finishX: x + w });
      return this.floor(x, y, w, "bridge", void 0, this.d.locks.length - 1);
    }
    trail(x, y, end, endY = y, arc2 = 0, count = 5) {
      for (let i = 0; i < count; i++) {
        const f = count === 1 ? 0 : i / (count - 1);
        this.d.pickups.push({
          x: mix(x, end, f),
          y: mix(y, endY, f) - Math.sin(f * Math.PI) * arc2,
          feather: false,
          index: this.d.count++
        });
      }
      return this;
    }
    bird(x, y) {
      this.d.pickups.push({ x, y, feather: true, index: this.letters++ });
      return this;
    }
    hint(x, end, message, touch, pad2) {
      this.d.hints.push({ x, end, message, touch, pad: pad2 });
      return this;
    }
    finish(x, y) {
      this.d.width = x + 245;
      this.d.goal = at(x, y);
      if (this.letters !== 3 || this.d.count !== 60) throw new Error("Unbalanced route " + this.d.name);
      return this.d;
    }
  };
  function quay() {
    const map = new Route(0, "The Bell Ward", "quay");
    map.floor(-300, 520, 900).cp(188, 520).lamp(28, 520).prop("bench", 105, 520).prop("reader", 270, 520).sign(518, 520).floor(738, 460, 410).early(140, 738, 770, 460).prop("vent", 1058, 460).floor(1285, 520, 535).poster(1570, 520, "LATE IS|A CRIME").lamp(1750, 520).beam(1010, 335, 170).beam(1304, 270, 154).bird(1380, 218).trail(346, 472, 520).trail(571, 444, 777, 390, 86).trail(864, 406, 1100, 288, 74).hint(-200, 400, "[A] [D] or [←] [→]  Move right", "Use the arrows to move right", "[L]  Move right").hint(
      400,
      1350,
      "[Space]  Jump  ·  Hold for height",
      "Hold [Jump] for a higher leap",
      "[A]  Jump  ·  Hold for height"
    ).hint(1350, 1755, "Follow the gold seconds to the bell");
    map.floor(1945, 495, 750).cp(2044, 495).prop("folk", 2130, 495).beamRay(2460, 495, 288).sign(2624, 495).floor(2990, 495, 440).lamp(3135, 495).beam(3340, 375, 175).beam(3150, 258, 134).early(2950, 3445, 3220, 258).bird(3220, 212).trail(1784, 449, 2002, 394, 123).trail(2280, 449, 2520).trail(2690, 385, 2990, 328, 43).hint(
      1755,
      2510,
      "[Shift]  Dash through red beams",
      "[Dash] through red beams",
      "[X]  Dash through red beams"
    ).hint(
      2510,
      3120,
      "[Space] then [Shift]  Dash in the air",
      "[Jump] then [Dash] in the air",
      "[A] then [X]  Dash in the air"
    );
    map.floor(3565, 545, 1310).cp(3680, 545).lamp(3830, 545).gate(4440, 545, at(4075, 545)).prop("pole", 4630, 545).sign(4784, 545).trail(3187, 430, 3450, 326, 84).trail(4150, 500, 4385).hint(3400, 3950, "Stand on the blue switch").hint(
      3950,
      4465,
      "Tap [E] on the switch to leave an echo",
      "Tap [Echo] on the switch to leave an echo",
      "Tap [Y] on the switch to leave an echo"
    ).hint(
      4465,
      4940,
      "Hold [E] to rewind a bad jump",
      "Hold [Echo] to rewind a bad jump",
      "Hold [Y] to rewind a bad jump"
    );
    map.floor(5055, 486, 360).prop("vent", 5300, 486).floor(5570, 530, 770).cp(5680, 530).saw(6e3, 510, 35).spring(6250, 530).floor(6400, 315, 388).prop("vase", 6645, 315).beam(6040, 255, 142).early(5660, 6040, 6100, 255).bird(6100, 210).trail(4842, 461, 5093, 411, 94).trail(5845, 466, 6140, 466, 112).trail(6260, 447, 6478, 254, 90).hint(5540, 6120, "Jump or dash past the red teeth").hint(6120, 6440, "Run onto the brass spring");
    map.floor(7e3, 468, 1010).lamp(7110, 468).prop("folk", 7240, 468).prop("banner", 7690, 468).trail(6760, 258, 7056, 315, 151).hint(6740, 7800, "Touch the bell to open the next district");
    return map.finish(7530, 468);
  }
  function foundry() {
    const map = new Route(1, "The Minute Foundry", "foundry");
    map.floor(-300, 498, 802).cp(170, 498).lamp(40, 498).prop("vent", 327, 498).sign(441, 498).lift(624, 434, 188, 0, 72, 3.8).floor(942, 390, 405).early(403, 937, 998, 390).poster(1200, 390, "WORK|FASTER").lift(1510, 465, 178, 82, 0, 3.5).floor(1874, 525, 830).cp(1964, 525).saw(1650, 622, 40, 90, 0, 3.5, 1.57).beam(1390, 270, 154).bird(1472, 216).trail(446, 424, 676, 358, 77).trail(865, 306, 1125, 340, 52).trail(1225, 333, 1430, 193, 73).hint(0, 780, "Ride the freight lifts").hint(875, 1415, "Paper birds carry lost letters  ·  Read them in Pause");
    map.prop("vent", 2160, 525).seal(2390, 525, 240).lamp(2630, 525).floor(2850, 510, 926).cp(2950, 510).beam(3250, 390, 160).bridge(3776, 510, 635, at(3330, 390)).saw(4070, 495, 32, 95, 0, 3.1).floor(4411, 510, 450).lamp(4790, 510).trail(2225, 479, 2485).trail(2670, 441, 2870, 436, 92).trail(3815, 463, 4035, 331, 25).hint(
      1800,
      2440,
      "[Shift]  Dash to smash red glass",
      "[Dash] to smash red glass",
      "[X]  Dash to smash red glass"
    ).hint(2820, 3800, "Leave an echo on the high switch to hold the bridge");
    map.floor(5010, 534, 660).cp(5130, 534).saw(5405, 512, 38, 65, 0).lift(5815, 423, 160, 0, 115, 3.4).beam(5580, 230, 152).early(5230, 5770, 5658, 230).bird(5658, 177).floor(6112, 363, 640).prop("vent", 6200, 363).beamRay(6455, 363, 235, 2.45).trail(4840, 415, 5056, 451, 75).trail(5230, 455, 5540, 359, 72).trail(5665, 460, 5908, 331, 41).hint(5620, 6200, "Ride up  ·  Look back for a letter").hint(6200, 6650, "Time the beam or dash straight through");
    map.floor(6920, 498, 980).cp(7020, 498).prop("folk", 7120, 498).beam(7510, 377, 172).early(7228, 7322, 7590, 377).beam(7790, 278, 148).bird(7864, 233).gate(7770, 498, at(7275, 498), at(7590, 377)).lift(8060, 470, 154, 52, 0, 3.5).floor(8420, 440, 920).saw(8632, 418, 35).lamp(8790, 440).trail(6700, 299, 6995, 383, 125).trail(8138, 413, 8446, 394, 141).trail(8450, 377, 8746, 377, 106).hint(6760, 7780, "Light both switches together  ·  You and your echo").hint(8440, 9060, "Ring the foundry bell");
    return map.finish(9010, 440);
  }
  function line() {
    const map = new Route(2, "The Night Line", "line");
    map.floor(-300, 550, 1250).cp(174, 550).prop("bench", 340, 550).sign(550, 550).beam(868, 310, 472).carriage(1494, 418, 526).beam(1810, 188, 150).early(1500, 1970, 1880, 188).bird(1880, 134).prop("pole", 1198, 310).trail(575, 474, 934, 265, 51).trail(1270, 253, 1560, 276, 137).hint(
      -50,
      770,
      "Jump high, then tap [E] in midair to make a step",
      "Jump high, then tap [Echo] to make a step",
      "Jump high, then tap [Y] to make a step"
    ).hint(770, 1100, "Jump again from your blue step").hint(1100, 1940, "Land on a roof to recharge your step");
    map.floor(2185, 494, 1082).cp(2300, 494).poster(2450, 494, "RIGHT ON|TIME").inspector(2710, 450, 118).inspector(3100, 420, 70, 52, 4.3).carriage(3440, 438, 310, 84).carriage(3938, 350, 265, -62, 0, 3.35).beam(3680, 216, 140).bird(3745, 169).trail(1635, 356, 1800, 210, 36).trail(2585, 450, 2835).trail(3214, 439, 3488, 366, 94).trail(3535, 305, 3720, 138, 84).hint(2040, 3250, "Dash into the inspectors to knock them out");
    map.floor(4386, 503, 834).cp(4490, 503).lamp(4660, 503).seal(4890, 503, 205).sign(5140, 503).carriage(5775, 425, 650).early(5160, 5750, 5850, 425).beamRay(6100, 425, 255, 2.75).trail(4250, 174, 4540, 418, 72).trail(4712, 455, 5018).trail(5240, 335, 5490, 302, 18).hint(4830, 5350, "Long gap  ·  Dash, make a step, then jump again").hint(5350, 5850, "Your step also restores your dash");
    map.floor(6580, 470, 928).cp(6695, 470).prop("reader", 6870, 470).gate(7390, 470, at(7035, 470), at(7206, 245)).beam(7124, 245, 165).beam(6820, 165, 155).bird(6896, 124).carriage(7690, 398, 375, 54, 0, 3.2).inspector(7920, 360, 75).carriage(8305, 395, 290, 54, 52, 4.3).floor(8810, 535, 912).prop("folk", 9060, 535).lamp(9560, 535).trail(6387, 355, 6616, 388, 104).trail(7492, 401, 7710, 328, 83).trail(8535, 354, 8885, 247, 56).hint(6410, 7420, "Make a step first  ·  Leave your echo on the upper switch").hint(8870, 9530, "Last stop  ·  The Glass Archive");
    return map.finish(9320, 535);
  }
  function archive() {
    const map = new Route(3, "The Glass Archive", "archive");
    map.floor(-300, 302, 1025).cp(210, 302).prop("vase", 116, 302).sign(641, 302).floor(725, 650, 435).gate(1363, 302, at(941, 650)).floor(725, 302, 435, "bridge", void 0, 0).floor(1160, 302, 568).lamp(1610, 302).prop("vase", 1530, 302).trail(414, 255, 654).trail(835, 409, 932, 598, 0).hint(-50, 720, "Drop down to the blue switch below").hint(
      720,
      1370,
      "Hold [E] on the switch to rewind to the high ledge",
      "Hold [Echo] on the switch to rewind to the ledge",
      "Hold [Y] on the switch to rewind to the ledge"
    );
    map.floor(1948, 458, 810).cp(2044, 458).swing(2407, 105, 316, 3.45).prop("vase", 2660, 458).beam(2360, 217, 144).early(2120, 2580, 2424, 217).bird(2424, 173).fall(2920, 424).fall(3215, 337).fall(3520, 397).floor(3850, 496, 620).cp(3960, 496).spring(4352, 496).trail(1685, 241, 2002, 345, 126).trail(2205, 403, 2376, 254, 53).trail(2752, 386, 2970, 350, 67).trail(3250, 252, 3524, 307, 113).hint(1800, 2630, "Dash through the pendulum or slip past its swing").hint(2630, 3710, "Cracked platforms fall  ·  Keep moving");
    map.floor(4530, 292, 534).lamp(4670, 292).floor(5064, 653, 605).gate(5950, 303, at(5460, 653)).floor(5064, 291, 605, "bridge", void 0, 1).floor(5669, 303, 558).saw(5352, 276, 28, 85, 0, 3.5).beam(5144, 537, 117).bird(5182, 484).prop("reader", 6110, 303).trail(4350, 397, 4634, 235, 81).trail(5314, 594, 5490).trail(5780, 258, 6050).hint(4760, 5061, "Another well  ·  Find the switch below").hint(5061, 5920, "Rewind from the switch  ·  Let your echo take the fall");
    map.floor(6460, 535, 712).cp(6564, 535).swing(6910, 133, 368, 3.7, 1, 0.51).lift(7340, 427, 166, 0, 95, 3.1).fall(7650, 375, 150).lift(8005, 335, 168, 86, 0, 4).beam(7805, 190, 154).bird(7870, 142).floor(8490, 505, 1020).cp(8570, 505).lamp(8670, 505).gate(9315, 505, at(8844, 505), at(9130, 375)).beam(9050, 375, 160).early(8798, 8890, 9130, 375).floor(9690, 432, 745).prop("vase", 9840, 432).lamp(10228, 432).trail(6740, 487, 6930, 352, 48).trail(7160, 360, 7420, 226, 38).trail(9460, 432, 9720, 356, 75).hint(8530, 9330, "Two switches  ·  One last door");
    return map.finish(10075, 432);
  }
  function engine() {
    const map = new Route(4, "The Midnight Engine", "engine");
    map.floor(-300, 498, 1130).cp(195, 498).sign(470, 498).prop("banner", 350, 498).trap("core", 675, 498, 248).lift(993, 420, 170, 0, 91, 3.5).floor(1302, 378, 766).swing(1650, 87, 262, 3.2).beam(1440, 187, 160).bird(1516, 143).trail(427, 451, 702).trail(820, 426, 1030, 379, 82).trail(1590, 152, 1810, 167, 0).hint(-100, 785, "Dash through the three red clock seals").hint(785, 1610, "Break all three to release the missing minute");
    map.floor(2280, 491, 685).cp(2398, 491).beamRay(2700, 491, 240, 2.45).fall(3150, 419, 149).fall(3495, 360, 165).lift(3902, 439, 154, 106, 0, 3.3).floor(4270, 526, 975).cp(4385, 526).beam(4450, 297, 155).early(4290, 4680, 4520, 297).bird(4520, 252).trap("core", 4820, 526, 260).trail(2012, 313, 2335, 390, 150).trail(2942, 424, 3180, 332, 84).trail(3645, 308, 3890, 168, 56).trail(4730, 467, 4930).hint(4370, 5080, "Dash through the second seal");
    map.spring(5170, 526).floor(5370, 304, 477).prop("banner", 5460, 304).floor(5847, 655, 448).gate(6534, 305, at(6112, 655)).floor(5847, 304, 448, "bridge", void 0, 0).floor(6295, 305, 561).cp(6720, 305).lamp(6808, 305).inspector(6415, 253, 65, 25, 2.4).trail(5146, 423, 5414, 233, 107).trail(5979, 456, 6100, 594, -47).hint(5600, 6460, "Rewind from the switch below to open the way");
    map.floor(7110, 505, 940).trap("core", 7510, 505, 254).sign(7955, 505).fall(8210, 464, 174).fall(8555, 415, 187).floor(8900, 468, 790).cp(9010, 468).saw(9410, 450, 32).spring(9610, 468).floor(9860, 312, 551).beam(10170, 185, 152).early(9790, 10430, 10250, 185).bird(10250, 140).carriage(10645, 412, 306, 68, 0, 4).floor(11185, 511, 1325).beamRay(11415, 511, 270).prop("banner", 11858, 511).prop("banner", 12334, 511).trail(6840, 212, 7150, 410, 143).trail(8016, 443, 8245, 400, 88).trail(11057, 225, 11300, 326, 17).hint(6920, 7522, "Last seal  ·  Break it and run!").hint(7522, 12130, "Outrun the stroke of midnight!");
    map.d.chaseStart = 7510;
    return map.finish(12085, 511);
  }
  var districts = [quay(), foundry(), line(), archive(), engine()];

  // src/story.ts
  var story = [
    {
      art: "post",
      title: "A letter for Kit",
      text: [
        "At midnight, Meridian takes one minute from every citizen. At dawn you deliver the receipts.",
        "Today yours folds itself into a bird.",
        "“Kit, I’m still on the last train. Ring the district bells before midnight. You’ll remember me a little more with each one. Love, Nell.”",
        "In the margin, much smaller, she’s added, “I’m your sister.”"
      ],
      action: "Take the rooftops"
    },
    {
      art: "press",
      title: "The night shift",
      text: [
        "The bell gives you back a kitchen. Nell is stitching ears on your mask. One ear comes out longer. You insist on keeping it.",
        "Below, a great brass owl stamps out watches. Inside each one a tiny person works a shift exactly one minute long.",
        "A foreman blows his whistle. A thousand tiny workers blow raspberries back."
      ],
      action: "Cross the foundry"
    },
    {
      art: "platform",
      title: "Tickets, please",
      text: [
        "The second bell brings the last train level with your roof. Nell presses her hand to the glass.",
        "“I held the doors for a woman with a pram. We were still between stations when they took the minute. Kit, they took the whole train.”",
        "She punches a hole in your shadow. It becomes solid enough to stand on."
      ],
      action: "Catch the train"
    },
    {
      art: "files",
      title: "Lost property",
      text: [
        "One carriage empties into the Glass Archive. The drawers have labels. FIRST KISS. LAST WORDS. THE TIME IT TOOK TO SUMMON THE COURAGE.",
        "You find your own handwriting on the request that started it all.",
        "“Could I have one more minute with my sister?”",
        "The city had granted it. Every night. At everyone’s expense."
      ],
      action: "Open the archive"
    },
    {
      art: "vault",
      title: "Request denied",
      text: [
        "The fourth bell restores the argument. Nell was leaving for a new job. You’d slammed the door instead of saying goodbye.",
        "“I withdraw my request,” you tell the brass owl.",
        "“Withdrawals,” it hoots, “must be submitted one minute ago.”",
        "For once, that’s a deadline you can meet."
      ],
      action: "Break the seals"
    }
  ];
  var verdict = {
    art: "watch",
    title: "One minute left",
    text: [
      "The owl coughs up your watch. A train rattles inside it.",
      "Turn the crown to return the minutes one by one. Break the watch to give them all back at once.",
      "The second hand waits for your thumb."
    ],
    action: ""
  };
  var endings = {
    share: {
      art: "return",
      title: "The thirteenth chime",
      text: [
        "You turn the crown backwards, one careful click. Every door opens. Nell steps out and finishes a sentence she started three years ago.",
        "“You’ll write, won’t you?”",
        "Now, somewhere between eleven and twelve, the city gets a little minute of its own. The first time it happens you spend the whole thing saying yes."
      ],
      action: "Close the ledger"
    },
    smash: {
      art: "dawn",
      title: "All at once",
      text: [
        "You crack the watch against the rail. A million missed moments arrive together. Three winters break in a single street. The mayor’s moustache goes grey on one side.",
        "Nell steps off the train and into your arms.",
        "For the first time, nobody knows what time it is. You sit on the clock tower eating breakfast until the stars come out."
      ],
      action: "Close the ledger"
    }
  };
  var letters = [
    [
      [
        "A small alteration",
        "The ears aren’t quite level. If anyone asks, tell them one is for listening to what people say, and the other’s for what they meant.",
        "Nell, tucked into the lining"
      ],
      [
        "Public notice",
        "All clocks on Platform Six are to be set four minutes fast. All complaints about the discrepancy are to be filed four minutes earlier.",
        "Office of Civic Comfort"
      ],
      [
        "Something to keep",
        "Kit, the little watch is funny. Squeeze it and it leaves a blue me behind. I’ve had her standing in the bread queue since Tuesday.",
        "Nell, on a flour sack"
      ]
    ],
    [
      [
        "A fair exchange",
        "If a minute is worth so little, how is it we can afford another factory every time we take one?",
        "An apprentice, in red pencil"
      ],
      [
        "Lunch break",
        "We’ve been eating the same sandwich for sixteen years. Please send mustard.",
        "The fourth watch from the left"
      ],
      [
        "The whistle",
        "I taught the others how to whistle through their teeth. The foreman thinks the boiler’s going. He’s given us the afternoon off.",
        "Ida, tool setter"
      ]
    ],
    [
      [
        "Please mind the gap",
        "If anyone finds a red wool mitten, size very small, I would like it back. Its owner is twenty-three now. I keep the other one in my coat.",
        "A passenger in the last carriage"
      ],
      [
        "A free ride",
        "The tickets are all expired so I punched a little star instead. A boy asked me for the whole sky. It was a long trip. I had time.",
        "Nell, night conductor"
      ],
      [
        "In case I forget",
        "Two knocks, a pause, one knock. That’s how we knew it was you coming up the stairs. The kettle went on at the pause.",
        "Kit, on the back of a ticket"
      ]
    ],
    [
      [
        "Drawer 4,882",
        "A little girl blowing out candles. Her father is halfway through a photograph. Do not open near a birthday cake.",
        "Instructions to junior archivists"
      ],
      [
        "An urgent correction",
        "Nell said, “Come with me.” I heard, “I’m going.” Please amend the official record.",
        "A request, unsigned"
      ],
      [
        "A filing error",
        "Someone’s filed all the laughter under LOST PRODUCTIVITY. I’ve put it under ESSENTIAL MAINTENANCE, where it belongs.",
        "Mara, assistant archivist"
      ]
    ],
    [
      [
        "Operating manual",
        "The owl will accept any request made in good faith. For this reason, good faith is to be discouraged in the general population.",
        "Inside the inspection hatch"
      ],
      [
        "Second thoughts",
        "I used to think the blue fellow in the watch was me. But sometimes, if I stand very still, he stays a little longer than I do.",
        "Kit, in the margin of a receipt"
      ],
      [
        "The address",
        "In case the train moves before you get here, I’ve sent you my new address. First door after the bakery. Come at any hour. Come as often as you like.",
        "Nell, sealed with a red star"
      ]
    ]
  ];

  // src/encounters.ts
  var action = (k) => k.jump || k.swap || k.dash || k.echo;
  var Flight = class extends EncounterBase {
    constructor() {
      super(...arguments);
      this.id = 0;
      this.posts = [
        { at: 2, road: 0 },
        { at: 4.5, road: 1 },
        { at: 6.5, road: 0 },
        { at: 8, road: 0 },
        { at: 9.5, road: 1 },
        { at: 11, road: 0 },
        { at: 12, road: 1 },
        { at: 13.5, road: 1 },
        { at: 14.5, road: 0 },
        { at: 16, road: 1 },
        { at: 17, road: 0 },
        { at: 18, road: 1 }
      ];
      this.road = 0;
      this.distance = 0;
      this.seals = 0;
      this.turn = 0;
      this.success = 0;
      this.errors = 0;
      this.returning = 0;
      this.returnTo = 0;
    }
    get target() {
      return this.posts[this.seals];
    }
    get finishTime() {
      return this.posts[this.posts.length - 1].at;
    }
    get slowed() {
      return this.assist || this.errors >= 2;
    }
    tick(k) {
      if (!this.advance()) return;
      this.turn = Math.max(0, this.turn - STEP);
      this.success = Math.max(0, this.success - STEP);
      if (action(k)) {
        this.road = 1 - this.road;
        this.turn = 0.18;
        this.signals.push("flip");
      }
      if (this.returning > 0) {
        this.returning = Math.max(0, this.returning - STEP);
        this.distance = mix(this.returnTo, this.target.at, (this.returning / 0.5) ** 2);
        if (this.returning <= 0) this.signals.push("forward");
        return;
      }
      this.distance += STEP * (this.slowed ? 0.62 : 1);
      if (this.distance < this.target.at) return;
      if (this.road !== this.target.road && !(this.assist && this.errors > 0)) {
        ++this.faults;
        ++this.errors;
        this.returnTo = Math.max(this.posts[this.seals - 1]?.at ?? 0, this.target.at - 1.52);
        this.returning = 0.5;
        this.signals.push("hit", "reverse");
      } else {
        this.road = this.target.road;
        this.success = 0.4;
        this.seals++;
        this.errors = 0;
        this.signals.push("collect");
        if (this.seals === this.posts.length) this.complete();
      }
    }
  };
  var timetables = [
    { lines: 2, start: 1, points: [0, 0, 0], blue: [0, -1, 1], gold: [1, -1, 0] },
    { lines: 3, start: 1, points: [0, 1, 0, 1, 0], blue: [0, -1, -1, 1, 0], gold: [1, 2, -1, 2, 2] },
    { lines: 3, start: 1, points: [1, 0, 1, 0, 1, 0], blue: [-1, 0, -1, 1, 2, 2], gold: [2, -1, 1, 0, -1, 1] }
  ];
  function travelRails(map, switches) {
    let row = map.start;
    return map.points.map((low, i) => {
      if (switches[i] && (row === low || row === low + 1)) row = low + Number(row === low);
      return row;
    });
  }
  var Switchyard = class extends EncounterBase {
    constructor(stage = 0) {
      super();
      this.id = 2;
      this.stage = 0;
      this.selected = 0;
      this.toggles = [];
      this.shadow = [];
      this.journey = 0;
      this.row = -1;
      this.blocked = -1;
      this.failed = 0;
      this.win = 0;
      this.nav = 0;
      this.stage = clamp(Math.floor(stage), 0, timetables.length - 1);
      this.clearTrack();
    }
    get map() {
      return timetables[this.stage];
    }
    get first() {
      return this.shadow.length === 0;
    }
    get plan() {
      return travelRails(this.map, this.toggles);
    }
    get goals() {
      return this.first ? this.map.blue : this.map.gold;
    }
    get wrong() {
      const path2 = this.plan;
      return this.goals.findIndex((v, i) => v >= 0 && path2[i] !== v);
    }
    get canEdit() {
      return !this.journey && !this.win && !this.done;
    }
    get span() {
      return this.map.points.length + 1;
    }
    clearTrack() {
      this.selected = 0;
      this.toggles = this.map.points.map(() => 0);
      this.blocked = -1;
      this.failed = this.journey = 0;
      this.row = this.map.start;
    }
    change(index) {
      if (!this.canEdit || index < 0 || index >= this.toggles.length) return;
      this.selected = index;
      this.toggles[index] ^= 1;
      this.blocked = -1;
      this.failed = 0;
      this.signals.push("gear");
    }
    // There are at most 64 configurations. In Assist find the smallest edit
    // to the player's current path instead of taking over the whole journey.
    suggest() {
      const mask = this.toggles.reduce((m, b, i) => m | b << i, 0);
      let least = Infinity, best = -1;
      for (let i = 0; i < 1 << this.toggles.length; i++) {
        const route = travelRails(
          this.map,
          this.toggles.map((_, j) => i >> j & 1)
        );
        if (!this.goals.every((v, j) => v < 0 || v === route[j])) continue;
        const changes = this.toggles.map((_, j) => j).filter((j) => (mask ^ i) >> j & 1);
        if (changes.length < least) {
          least = changes.length;
          best = changes[0] ?? -1;
        }
      }
      return best;
    }
    tick(k) {
      if (!this.advance()) return;
      if (this.win > 0) {
        this.win += STEP;
        if (this.win > 0.86) {
          this.win = 0;
          this.stage++;
          this.shadow = [];
          this.clearTrack();
          this.signals.push("stamp");
        }
        return;
      }
      if (this.journey > 0) {
        const old = this.journey;
        this.journey += STEP * (this.first ? 2.35 : 1.95);
        const i = Math.floor(this.journey);
        if (i > Math.floor(old) && i <= this.toggles.length) {
          this.row = this.plan[i - 1];
          this.signals.push(this.goals[i - 1] === -1 ? "tick" : "collect");
        }
        if (this.journey >= this.span) {
          this.journey = 0;
          if (this.first) {
            this.shadow = this.plan;
            this.signals.push("back");
            this.clearTrack();
          } else if (this.stage === timetables.length - 1) this.complete();
          else {
            this.win = STEP;
            this.signals.push("stamp");
          }
        }
        return;
      }
      this.nav = k.move ? this.nav - STEP : 0;
      const delta = k.turn || (this.nav <= 0 && k.move ? k.move : 0);
      if (delta) {
        const n = this.toggles.length;
        this.selected = (this.selected + delta + n) % n;
        this.nav = k.turn ? 0.36 : 0.15;
        this.signals.push("tick");
      }
      if (k.jump || k.swap || k.dash) this.change(this.selected);
      this.failed = Math.max(0, this.failed - STEP);
      if (k.echo) {
        if (this.wrong >= 0) {
          this.faults++;
          this.blocked = this.wrong;
          this.failed = 1.48;
          this.selected = this.suggest();
          this.signals.push("clink");
          if (this.assist) this.change(this.selected);
        } else {
          this.journey = STEP;
          this.signals.push("train");
        }
      }
    }
  };
  var knocks = [
    [0, 1, 3],
    // two knocks, a pause, one knock
    [1, 3, 4, 6],
    [0, 2, 3, 5, 7]
  ];
  var Knock = class extends EncounterBase {
    constructor(stage = 0) {
      super();
      this.id = 3;
      this.stage = 0;
      this.phase = 0;
      this.bar = 0;
      this.lit = /* @__PURE__ */ new Set();
      this.struck = 0;
      this.spark = 0;
      this.wrong = 0;
      this.closing = 0;
      this.last = -1;
      this.stage = clamp(Math.floor(stage), 0, 2);
    }
    get pattern() {
      return knocks[this.stage];
    }
    get listening() {
      return !this.bar;
    }
    // Each call and answer occupies two bars of the score. An early knock
    // on the first mark counts even while the previous bar is closing.
    get nearest() {
      return Math.round(this.phase - 0.5);
    }
    get step() {
      return Math.floor(this.phase);
    }
    get next() {
      return this.pattern.find((i) => !this.lit.has(i));
    }
    get ratio() {
      return this.lit.size / this.pattern.length;
    }
    tick(k) {
      if (!this.advance()) return;
      this.spark = Math.max(0, this.spark - STEP);
      this.struck = Math.max(0, this.struck - STEP);
      this.wrong = Math.max(0, this.wrong - STEP);
      const old = Math.floor(this.phase + 0.5);
      this.phase += STEP * 2;
      if (this.phase >= 8 - 1e-7) {
        this.phase = 0;
        if (this.closing) {
          if (this.stage === knocks.length - 1) {
            this.complete();
            return;
          }
          this.stage++;
          this.lit.clear();
          this.bar = this.closing = 0;
          this.last = -1;
        } else this.bar++;
      }
      if (this.closing) return;
      const peak = Math.floor(this.phase + 0.5) > old;
      const i = this.nearest;
      if (peak) {
        if (this.pattern.includes(i) && (this.listening || this.lit.has(i))) {
          this.signals.push("knock");
          this.struck = 0.28;
          this.last = i;
        } else this.signals.push("tick");
      }
      if (!this.listening) {
        const window2 = this.assist || this.bar >= 3 ? 0.5 : 0.424;
        const automatic = peak && this.assist && this.bar >= 2;
        if (!action(k) && !automatic) return;
        if (this.pattern.includes(i) && Math.abs(i + 0.5 - this.phase) <= window2) {
          if (this.lit.has(i)) return;
          this.lit.add(i);
          this.signals.push("reply");
          this.spark = 0.32;
          this.last = i;
          if (this.ratio === 1) {
            this.closing = 1;
            this.signals.push("stamp");
          }
        } else if (action(k)) {
          this.wrong = 0.36;
          this.faults++;
          this.signals.push("clink");
        }
      }
    }
  };
  function distance(a, b) {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }
  var hours = [1, 9, 2, 6, 0, 0, 0, 0, 2, 11, 8, 4];
  var beatTicks = 60;
  var LastHand = class extends EncounterBase {
    constructor(stage = 0) {
      super();
      this.id = 5;
      this.pos = 0;
      this.speed = 0;
      this.collected = 0;
      this.swap = 0;
      this.grace = 0;
      this.flinch = 0;
      this.spark = 0;
      this.arm = 0;
      this.latch = 0;
      this.aim = 0;
      this.strike = 0;
      this.pending = 0;
      this.ticks = 0;
      this.next = 0;
      this.handAngle = TAU * 5 / 12;
      this.queued = 0;
      this.missed = 0;
      this.collected = clamp(Math.floor(stage), 0, 2) * 4;
      this.next = this.chapter === 1 ? beatTicks * 3 : 0;
    }
    get chapter() {
      return Math.min(2, Math.floor(this.collected / 4));
    }
    get goal() {
      return hours[Math.min(hours.length - 1, this.collected)] % 12 * TAU / 12;
    }
    get hand() {
      return this.handAngle;
    }
    get shadow() {
      return this.pos + Math.PI;
    }
    get close() {
      return Math.abs(distance(this.pos, this.hand));
    }
    get lured() {
      return this.latch > 0 && Math.abs(distance(this.shadow, this.aim)) < 0.1;
    }
    get beat() {
      return this.ticks % beatTicks / beatTicks;
    }
    get active() {
      return this.ticks >= this.next;
    }
    get countdown() {
      return clamp((this.next - this.ticks) / (beatTicks * 2), 0, 1);
    }
    get duration() {
      return this.arm;
    }
    get warning() {
      return this.pending > 0;
    }
    get onWatch() {
      return this.chapter !== 1 && !this.latch && !this.pending && !this.done;
    }
    get slow() {
      return this.assist || this.missed >= 3;
    }
    wait(beats2) {
      this.next = (Math.floor(this.ticks / beatTicks) + beats2) * beatTicks;
    }
    steer(angle) {
      if (!this.onWatch) return;
      this.destination = Math.abs(distance(angle, this.goal)) < 0.31 ? this.goal : angle;
    }
    exchanged() {
      this.destination = void 0;
      this.pos = this.shadow % TAU;
      this.swap = 0.24;
      this.queued = 0;
      this.signals.push("flip");
    }
    spring() {
      this.pending = 0;
      this.aim = this.pos;
      this.arm = this.latch = this.slow ? 180 : 120;
      this.speed = 0;
      this.signals.push("warning");
      if (this.queued) this.exchanged();
    }
    bank() {
      this.destination = void 0;
      this.collected++;
      this.spark = 0.49;
      this.missed = 0;
      this.signals.push("collect");
      this.wait(this.chapter === 2 ? 1 : 2);
      if (this.collected === hours.length) this.complete();
      else if (!(this.collected % 4)) {
        this.wait(this.chapter === 1 ? 4 : 2);
        this.grace = 2;
        this.signals.push("stamp");
      }
    }
    caught() {
      this.destination = void 0;
      this.faults++;
      this.missed++;
      this.flinch = 0.45;
      this.grace = 1.85;
      this.signals.push("catch");
      this.pos = this.shadow % TAU;
      this.speed = 0;
      this.wait(this.chapter === 1 ? 3 : 2);
    }
    tick(k) {
      if (!this.advance()) return;
      this.ticks++;
      this.grace = Math.max(0, this.grace - STEP);
      this.swap = Math.max(0, this.swap - STEP);
      this.flinch = Math.max(0, this.flinch - STEP);
      this.spark = Math.max(0, this.spark - STEP);
      this.strike = Math.max(0, this.strike - STEP);
      if (this.queued > 0) this.queued--;
      const press2 = action(k);
      if (this.ticks % beatTicks === 0) this.signals.push("tick");
      if (this.latch > 0) {
        if (!this.lured && (press2 || this.assist && this.latch < 60)) this.exchanged();
        const fooled = this.lured;
        this.handAngle += distance(this.aim, this.handAngle) * 0.14;
        if (!--this.latch) {
          this.strike = 0.36;
          if (fooled) {
            this.grace = 0.86;
            this.bank();
          } else this.caught();
        }
        return;
      }
      const setup = this.chapter === 1 || this.pending;
      if (press2) {
        if (setup) this.queued = 24;
        else this.exchanged();
      }
      if (setup || k.move) this.destination = void 0;
      let dir = setup ? 0 : k.move;
      if (this.destination !== void 0) {
        const gap = distance(this.destination, this.pos);
        const brake = this.speed * Math.abs(this.speed) / 80;
        dir = Math.abs(gap - brake) < 0.055 ? 0 : Math.sign(gap);
        if (Math.abs(gap) < 0.058 && !this.speed) this.destination = void 0;
      }
      this.speed = approach(this.speed, dir * 2.92, STEP * (dir ? 26 : 40));
      this.pos = (this.pos + this.speed * STEP * (this.flinch ? 0.15 : 1) + TAU) % TAU;
      if (setup) {
        this.handAngle += distance(this.pos, this.handAngle) * 0.08;
        if (this.active) this.spring();
        return;
      }
      const rate = this.chapter === 2 ? -1.5 : 1;
      this.handAngle += rate * TAU / 12 / beatTicks * (this.slow ? 0.69 : 1);
      if (!this.assist && !this.grace && this.close < 0.126) {
        this.caught();
        return;
      }
      if (this.active && !this.flinch && Math.abs(distance(this.pos, this.goal)) < (this.slow ? 0.3 : 0.196)) {
        if (this.chapter === 0) this.bank();
        else {
          this.pending = 1;
          this.speed = 0;
          this.grace = 1.25;
          this.wait(1);
          this.signals.push("gear");
        }
      }
    }
  };
  function encounter(id2, stage = 0, encore = false) {
    switch (id2) {
      case 0:
        return new Flight();
      case 1:
        return new SecondShift(encore);
      case 2:
        return new Switchyard(stage);
      case 3:
        return new Knock(stage);
      case 5:
        return new LastHand(stage);
    }
  }

  // src/screens.ts
  function close() {
    return tool("back", "Back", "close");
  }
  function crest(text) {
    return '<div class="crest">' + icon("star") + text + icon("star") + "</div>";
  }
  function title(text) {
    return '<h2 id="heading">' + text + "</h2>";
  }
  function header(text, eyebrow) {
    return close() + crest(eyebrow) + title(text);
  }
  function mainButton(op, text) {
    return button(op, text, "play", "ticket");
  }
  function toggle(name, what, description, settings2) {
    const on = !!settings2[name];
    return '<button class="toggle setting" role="switch" data-do="toggle-' + name + '" aria-checked="' + on + '"><span><strong>' + what + "</strong><small>" + description + "</small></span><i>" + (on ? "On" : "Off") + "</i></button>";
  }
  function slider(name, what, o) {
    const v = Math.round(o[name] * 100);
    return '<label class="setting"><strong>' + what + '</strong><input type="range" aria-label="' + what + '" value="' + v + '" min="0" max="100" data-adjust="' + name + '" style="--volume:' + v + '%"><output>' + v + "</output></label>";
  }
  function raceSwitch(b) {
    return b.hasRaces ? toggle("race", "Race your best", "Chase your fastest unassisted run in gold.", b.options) : "";
  }
  function settings(b) {
    const o = b.options;
    return header("Settings", "The control room") + '<div class="set-list">' + toggle("mute", "Mute", "Silence all game audio.", o) + slider("music", "Music", o) + slider("voices", "Voices", o) + slider("volume", "Sound effects", o) + slider("ambience", "City ambience", o) + toggle("subtitles", "Subtitles", "Show spoken dialogue. Always shown when silent.", o) + toggle("hints", "Control hints", "Show guidance as you go.", o) + toggle("timer", "Run timer", "Show your district time.", o) + raceSwitch(b) + toggle("reduced", "Reduced motion", "Limit flashes, trails and camera shake.", o) + toggle(
      "assist",
      "Assist mode",
      "Safer jumps, slower machinery, guided heists and no chase. Best times pause.",
      o
    ) + "</div>" + button("back", "Done", "check", "ticket small");
  }
  function instructions(scheme) {
    const rows = [
      ["Move", "A / D  or  ← / →", "Left / Right", "Stick / D-pad"],
      ["Jump", "Space / ↑ / Z", "Jump", "A"],
      ["Dash", "Shift / X", "Dash", "X / RB"],
      ["Stop the city", "Hold Shift / X", "Hold Dash", "Hold X / RB"],
      ["Swap with shadow", "Q / S / ↓", "Swap", "B"],
      ["Leave an echo", "Tap E / C", "Tap Echo", "Tap Y / LB"],
      ["Rewind", "Hold E / C", "Hold Echo", "Hold Y / LB"],
      ["Pause", "Esc / P", "Pause icon", "Menu"]
    ];
    const active = scheme === "pad" ? 3 : scheme === "touch" ? 2 : 1;
    const hints = [
      "",
      "Swap with a blue echo to escape a fall or sweep up the seconds between you.",
      "Five gold seconds fill your watch. Hold Dash to freeze the city for one second. Only you and your shadow can move.",
      "Hold Jump for height. Dash through red hazards to steal a beat and dash again.",
      "Tap Echo on a blue switch to hold it. Hold Echo to rewind up to five seconds. Your echo repeats the path you undo.",
      "From the Night Line onwards, tap Echo in the air to make a step. Jump from it and dash again. One step per flight."
    ];
    return header("How to play", "Courier’s handbook") + '<p class="subhead">Head right and ring the bell. Collect gold seconds and find the letters hidden in paper birds.</p><div class="tabs">' + ["keys", "touch", "pad"].map(
      (s, i) => '<button data-do="scheme-' + s + '" aria-pressed="' + (s === scheme) + '">' + ["Keyboard", "Touch", "Gamepad"][i] + "</button>"
    ).join("") + '</div><div class="key-list">' + rows.map((row) => "<div><span>" + row[0] + "</span><b>" + row[active] + "</b></div>").join("") + '</div><ul class="tips">' + hints.slice(1).map((l) => "<li>" + icon("star") + "<span>" + l + "</span></li>").join("") + "</ul>" + (active === 1 ? '<p class="key-foot">R &nbsp; Retry &nbsp; · &nbsp; L &nbsp; Letters &nbsp; · &nbsp; M &nbsp; Sound &nbsp; · &nbsp; F &nbsp; Full screen</p>' : "") + button("back", "Got it", "check", "ticket small");
  }
  function home(book) {
    const d = book.data;
    const action2 = !d.begun ? "Start game" : d.scene ? "Continue" : d.choice ? "Final choice" : d.endings.length && d.current === 4 && !d.runs[4] ? "Play again" : "Continue";
    return mainButton("begin", action2) + (d.begun && !d.opened ? button("intro", "Play prologue", "play") : "") + (d.begun ? button("chapters", "Chapters", "chapters") : "") + button("how", "How to play", "book") + button("settings", "Settings", "gear");
  }
  function stats(w) {
    return '<div class="stats"><span>' + icon("timer") + w.coins.size + " / 60</span><span>" + icon("bird") + w.birds.size + " / 3</span><span>" + icon("echo") + stopwatch(w.seconds, true) + "</span></div>";
  }
  function reminder(d) {
    if (d.phase === "wind") return "Turn the watch backwards or hold the button until the blue ring closes.";
    const a = d.act;
    if (d.phase !== "encounter" || !a || a.done) return "";
    switch (a.id) {
      case 0:
        return "Keep the white letter on the gold route. Swap places with the blue letter to change lanes.";
      case 1:
        if (a.repair)
          return "Only the unpunched cards come back. When both are gold you can press both keys together.";
        if (a.encore && !a.recording)
          return "The diamond keeps your original timing. Hit gold within a tenth of a second of the diamond to play in unison.";
        return a.recording ? "Choose one gold card from each pair. Your echo will play your exact rhythm on the next shift." : "Leave blue to your echo. When both cards are gold, you can punch them together.";
      case 2:
        return "Change the switches to pass every blue diamond. Record that route, then send the train through the gold circles.";
      case 3:
        return "Listen to the first turn. Knock on the gold beats each time the hand comes round. Your good knocks stay lit.";
      case 5:
        return a.chapter === 0 ? "Collect the gold watches. Swap with your shadow to dodge the red hand." : a.chapter === 1 ? "Let the claws close around you. Swap before they strike so the owl catches your shadow." : "Pick up a watch to lure the owl. When the claws close, leave your shadow behind.";
    }
  }
  function pauseScene(d, b) {
    const act = d.phase === "encounter";
    const hint = reminder(d);
    const label2 = d.toTitle ? "Return to title" : d.solo ? "Return to chapters" : d.chapter === 5 ? "Skip to final choice" : "Skip to rooftops";
    return header("Paused", d.title) + (hint ? '<p class="subhead reminder">' + hint + "</p>" : "") + '<div class="pause-actions">' + mainButton("resume", "Resume") + button("retry", act ? "Restart section" : "Replay scene", "back") + button("settings", "Settings", "gear") + button("pass", label2, "arrow") + button("home", "Title screen", "home") + '</div><div class="save-label">' + (d.solo ? "Replay · Your journey is saved" : b.persistent ? "Your journey is saved" : "Saving in this tab only") + "</div>";
  }
  function pause(w, b) {
    return header("Paused", roman[w.map.id] + " &nbsp; " + w.map.name) + stats(w) + '<div class="pause-actions">' + mainButton("resume", "Resume") + button("retry", "Retry checkpoint", "back") + button("journal", "Letters", "letter") + button("how", "How to play", "book") + button("settings", "Settings", "gear") + button("home", "Title screen", "home") + '</div><div class="save-label">' + (b.persistent ? "Saved at checkpoint " + (w.checkpoint + 1) : "Saving in this tab only") + "</div>";
  }
  function storyLayout(s, tag, actions, w, extra = "") {
    const txt = s.text.map((p) => "<p" + (p.startsWith("“") ? ' class="quoted"' : "") + ">" + p + "</p>").join("");
    const summary2 = w?.finished ? '<div class="recap"><b>' + icon("check") + " " + w.map.name + "</b>" + stats(w) + "</div>" : "";
    return '<div class="plate-art" data-picture="' + s.art + '">' + summary2 + '</div><div class="narration">' + crest(tag) + title(s.title) + '<div class="passage">' + txt + extra + '</div><div class="story-actions">' + actions + "</div></div>";
  }
  function interlude(i, w, book) {
    const d = districts[i], s = story[i];
    if (w?.map.id !== i - 1) w = null;
    const resume = book.data.runs[i];
    return storyLayout(
      s,
      "Chapter " + roman[i] + " &nbsp; / &nbsp; " + d.name,
      mainButton("enter", resume ? "Continue run" : s.action) + '<div class="below">' + button("movie-" + i, "Play scene", "play", "quiet") + (resume ? button("restart", "Start chapter over", "back", "quiet") : "") + (w?.finished ? button("journal", "Letters", "letter", "quiet") : "") + button("back", "Back", "prev", "quiet") + "</div>",
      w
    );
  }
  function choice(world) {
    return storyLayout(
      verdict,
      "The last post",
      '<div class="decision">' + button("end-share", "Turn the crown", "echo", "ticket") + button("end-smash", "Break the watch", "star", "menu-link") + "</div>" + button("home", "Title screen", "home", "quiet"),
      world
    );
  }
  function ending(e, b) {
    const close2 = b.birdCount === 15 ? '<p class="bonus">Fifteen letters find their way home. The last is a reply, only two words long. <em>Door’s open.</em></p>' : "";
    const s = endings[e];
    return storyLayout(
      s,
      "Epilogue " + (e === "share" ? "I" : "II"),
      mainButton("summary", s.action),
      null,
      close2
    );
  }
  function summary(b) {
    const times = b.data.best, perfect = times.every((t) => t > 0);
    return crest("The Minute Thief") + title("The end") + '<div class="tally"><p>' + icon("timer") + " Seconds returned <b>" + b.tickCount + " / 300</b></p><p>" + icon("bird") + " Letters delivered <b>" + b.birdCount + " / 15</b></p><p>" + icon("book") + " Postmarks <b>" + b.data.stamps.filter(Boolean).length + " / 4</b></p><p>" + icon("book") + " Endings <b>" + b.data.endings.length + " / 2</b></p>" + (perfect ? "<p>" + icon("echo") + " Best combined time <b>" + stopwatch(
      times.reduce((a, z) => a + z, 0),
      true
    ) + "</b></p>" : "") + "</div>" + (b.tickCount === 300 ? '<p class="bonus">With five whole minutes of your own, you and Nell find time to teach the owl to whistle.</p>' : "") + '<div class="pause-actions">' + mainButton("chapters", "Chapters") + button("journal", "Read letters", "letter") + button("choice", "Revisit the choice", "echo") + button("home", "Title screen", "home") + "</div>";
  }
  var heistNotes = {
    0: "Fly a letter through the Night Line",
    1: "Play a duet with your echo",
    2: "Route two trains on the same tracks",
    3: "Open the lock by ear",
    5: "Outwit the owl on a clock face"
  };
  function chapters(b) {
    const data = b.data;
    return header("Chapters", "District map") + '<div class="journeys"><div class="routes"><span class="subhead">Take the rooftops</span><div class="chapter-list">' + districts.map((d, i) => {
      const locked = data.unlocked < i;
      const right = data.runs[i] ? "Checkpoint " + (data.runs[i].checkpoint + 1) : data.best[i] ? "Best " + stopwatch(data.best[i], true) : data.done[i] ? "Complete" : "Enter";
      return '<button data-do="chapter-' + i + '" ' + (locked ? "disabled" : "") + '><span class="roman">' + roman[i] + '</span><span class="identity"><strong>' + d.name + "</strong>" + (locked ? "<small>Locked</small>" : "<small>" + icon("timer") + b.data.medals[i].length + " / 60 " + icon("bird") + b.data.archive[i].length + " / 3</small>") + "</span>" + (locked ? icon("lock") : '<span class="time">' + right + "</span>" + icon("play")) + "</button>";
    }).join("") + '</div></div><div class="replays"><span class="subhead">Play a heist</span><div>' + chaptersWithActs.map((id2) => {
      const unlocked = id2 === 5 ? data.done[4] : data.unlocked >= id2;
      const tier = data.stamps[id2];
      const best = id2 === 1 && data.shiftBest > 0;
      const score = id2 === 1 ? " · " + (best ? data.shiftBest + "/60" : "60s") : "";
      const note = best ? "Best duet · " + data.duetBest + "/30 in unison" : unlocked ? heistNotes[id2] : "Finish " + districts[id2 - 1].name;
      return button(
        "heist-" + id2,
        attractions[id2] + score + "<small" + (best ? ' class="duet-best"' : "") + ">" + note + "</small>",
        unlocked ? tier === 2 ? "star" : tier ? "check" : "play" : "lock",
        "quiet" + (tier === 2 ? " perfect" : ""),
        unlocked ? "" : "disabled"
      );
    }).join("") + "</div></div></div>" + raceSwitch(b) + '<div class="below">' + button("intro", "Replay opening", "play", "quiet") + button("journal", "Letters", "letter", "quiet") + (data.done[4] ? button("choice", "Final choice", "echo", "quiet") : "") + "</div>";
  }
  function journal(b, index) {
    const chapter3 = Math.floor(index / 3), slot = index % 3;
    const entry = letters[chapter3][slot], found = b.data.archive[chapter3].includes(slot);
    const next = Array.from({ length: 15 }, (_, i) => (index + 1 + i) % 15).find(
      (k) => b.data.archive[Math.floor(k / 3)].includes(k % 3)
    );
    return header("Letters", b.birdCount + " of 15 delivered") + '<article class="letter-sheet"><div class="page-no">' + districts[chapter3].name + " &nbsp; / &nbsp; " + pad(slot + 1) + "</div>" + (found ? "<h3>" + entry[0] + "</h3><p>" + entry[1] + "</p><cite>" + entry[2] + "</cite>" : '<div class="unread">' + icon("bird") + "<h3>Still in flight</h3><p>Find paper bird " + (slot + 1) + " in " + districts[chapter3].name + " to read this letter.</p></div>") + '</article><div class="stamps">' + letters.map(
      (row, i) => "<div>" + row.map((l, j) => {
        const n = i * 3 + j, seen = b.data.archive[i].includes(j);
        return '<button class="stamp ' + (seen ? "found" : "") + '" data-do="page-' + n + '" aria-current="' + (n === index) + '" aria-label="' + (seen ? l[0] : "Undelivered letter " + (n + 1)) + '">' + (seen ? icon("letter") : pad(n + 1)) + "</button>";
      }).join("") + "</div>"
    ).join("") + '</div><div class="below">' + button("back", "Back", "prev", "quiet") + (next !== void 0 && next !== index ? button("page-" + next, "Next letter", "arrow", "quiet") : "") + "</div>";
  }
  function panel(el2, view) {
    const { page, world, book } = view;
    let html = "";
    switch (page) {
      case "home":
      case "play":
      case "reel":
        return;
      case "how":
        html = instructions(view.scheme);
        break;
      case "settings":
        html = settings(book);
        break;
      case "pause":
        html = view.sequence ? pauseScene(view.sequence, book) : pause(world, book);
        break;
      case "journal":
        html = journal(book, view.letter);
        break;
      case "chapters":
        html = chapters(book);
        break;
      case "story":
        html = interlude(view.chapter, world, book);
        break;
      case "choice":
        html = choice(world);
        break;
      case "ending":
        html = ending(view.ending, book);
        break;
      case "summary":
        html = summary(book);
        break;
    }
    el2.className = page + (["story", "ending", "choice"].includes(page) ? " illustrated" : "");
    el2.innerHTML = html;
    const art2 = el2.querySelector("[data-picture]");
    if (art2) {
      const img = picture(art2.dataset.picture);
      img.alt = "";
      art2.prepend(img);
    }
    el2.scrollTop = 0;
  }

  // src/trial.ts
  var symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var FRAME = 7;
  var MAX = 8192;
  var BASE = 4;
  function safeTrail(value) {
    return typeof value === "string" && value.length >= 1 && value.length <= 1 + FRAME * MAX && (value.length - 1) % FRAME === 0 && /^[A-P][\w-]*$/.test(value) ? value : "";
  }
  function encode(p) {
    const x = clamp(Math.round(p.x * 2), 0, 32767);
    const flags = Number(p.grounded) * 4 + Number(p.dash > 0) * 2 + Number(p.dir === 1);
    const y = clamp(Math.round((p.y + 600) * 2), 0, 4095);
    const gait = Math.round(p.gait * 64 / TAU) & 63;
    const vx = clamp(Math.round(Math.abs(p.vx) / 62), 0, 7);
    const vy = clamp(Math.round(p.vy / 292) + 4, 0, 7);
    return symbols[flags << 3 | x >> 12] + symbols[x >> 6 & 63] + symbols[x & 63] + symbols[y >> 6] + symbols[y & 63] + symbols[gait] + symbols[vx << 3 | vy];
  }
  function decode(s, i) {
    let pos = i * FRAME + 1;
    const read2 = () => symbols.indexOf(s[pos++]);
    const header2 = read2();
    const x = (((header2 & 7) << 12) + (read2() << 6) + read2()) * 0.5;
    const y = ((read2() << 6) + read2()) * 0.5 - 600;
    const gait = read2() * TAU / 64, v = read2(), dir = header2 & 8 ? 1 : -1;
    return {
      x,
      y,
      gait,
      dir,
      grounded: !!(header2 & 32),
      dash: header2 & 16 ? 0.1 : 0,
      vx: (v >> 3) * dir * 62,
      vy: ((v & 7) - 4) * 292,
      idle: i * 0.033,
      stretch: 0
    };
  }
  var Trail = class {
    constructor(source = "") {
      this.data = safeTrail(source) || "A";
      this.step = BASE * 2 ** symbols.indexOf(this.data[0]);
    }
    get count() {
      return (this.data.length - 1) / FRAME;
    }
    capture(t, p) {
      const tick = Math.round(t / STEP);
      if (tick % this.step !== 0 || tick / this.step !== this.count) return;
      if (this.count === MAX) {
        this.step *= 2;
        let thin = symbols[symbols.indexOf(this.data[0]) + 1];
        for (let i = 1; i < this.data.length; i += FRAME * 2) thin += this.data.slice(i, i + FRAME);
        this.data = thin;
      }
      this.data += encode(p);
    }
    poseAt(t) {
      if (!this.count) return;
      const at2 = clamp(t / (STEP * this.step), 0, this.count - 1);
      const i = Math.floor(at2), f = at2 - i;
      const a = decode(this.data, i);
      if (i === this.count - 1 || f === 0) return a;
      const b = decode(this.data, i + 1);
      if (Math.abs(a.x - b.x) > 145 || Math.abs(a.y - b.y) > 140) return a;
      const p = f < 0.5 ? a : b;
      let d = b.gait - a.gait;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      return {
        ...p,
        x: mix(a.x, b.x, f),
        y: mix(a.y, b.y, f),
        gait: a.gait + f * d,
        vx: mix(a.vx, b.vx, f),
        vy: mix(a.vy, b.vy, f)
      };
    }
  };

  // src/world.ts
  var SECOND_HAND = 5;
  var PRICE = 5;
  var RUN = 372;
  var JUMP = 814;
  var GRAVITY = 2110;
  var DASH_LENGTH = 0.15;
  var DASH_SPEED = 1150;
  var BODY = 11;
  var HEIGHT = 54;
  var ECHO_FLOOR = -2;
  var HOLD_TIME = 0.16;
  var LIP = 19;
  function stand(p) {
    return {
      x: p.x,
      y: p.y,
      dir: 1,
      vx: 0,
      vy: 0,
      grounded: true,
      dash: 0,
      gait: 0,
      idle: 0,
      stretch: 0,
      on: -1,
      airDash: true,
      airStep: true,
      coyote: 0.11,
      cooldown: 0,
      grace: 0,
      bonusJump: true
    };
  }
  var overlap = (x, a, w, body = BODY) => x + body > a && x - body < a + w;
  var onSwitch = (p, b) => Math.abs(p.x - b.x) < 48 && Math.abs(p.y - b.y) < 13;
  var World = class {
    constructor(map, slot = emptySlot(), assist = false) {
      this.signals = [];
      this.clock = 0;
      this.seconds = 0;
      this.tries = 0;
      this.checkpoint = 0;
      this.assist = false;
      this.helped = false;
      this.finished = false;
      this.catchTime = 0;
      this.echo = null;
      this.step = null;
      this.rewinding = false;
      this.history = [];
      this.chase = -Infinity;
      this.chaseArmed = false;
      this.chain = 0;
      this.charge = 0;
      this.freeze = 0;
      this.winding = 0;
      this.sequence = 0;
      this.exchange = null;
      this.spent = /* @__PURE__ */ new Set();
      this.dashHold = 0;
      this.jumpAge = 1;
      this.chainTime = 0;
      this.jumpBuffer = 0;
      this.dashBuffer = 0;
      this.echoHold = -1;
      this.echoStart = null;
      this.played = [];
      this.anchor = null;
      this.wait = 0;
      this.lastPlate = -1;
      this.moved = false;
      this.springsCD = 0;
      this.map = map;
      this.trail = new Trail(slot.trail);
      this.checkpoint = clamp(Math.floor(slot.checkpoint), 0, map.checkpoints.length - 1);
      this.seconds = slot.seconds;
      this.tries = slot.tries;
      this.coins = new Set(slot.coins);
      this.charge = clamp(Math.floor(slot.charge ?? this.coins.size), 0, PRICE);
      this.birds = new Set(slot.birds);
      this.assist = assist;
      this.helped = slot.helped || assist;
      this.platforms = map.floors.map((f) => ({
        ...f,
        ox: f.x,
        oy: f.y,
        oldY: f.y,
        enabled: true,
        cracked: 0
      }));
      this.hazards = map.traps.map((h) => ({
        ...h,
        ox: h.x,
        oy: h.y,
        active: true,
        warning: 0,
        broken: false,
        parried: false,
        cooldown: 0
      }));
      this.locks = map.locks.map((l) => ({
        active: false,
        fixed: false,
        open: 0,
        pads: l.plates.map(() => false)
      }));
      this.player = stand(map.checkpoints[this.checkpoint]);
      this.spawn();
      if (this.seconds === 0) this.trail.capture(0, this.player);
    }
    get full() {
      return this.charge >= PRICE;
    }
    get stolen() {
      return this.freeze * STEP;
    }
    save() {
      return {
        checkpoint: this.checkpoint,
        seconds: this.seconds,
        tries: this.tries,
        helped: this.helped,
        coins: [...this.coins],
        charge: this.charge,
        birds: [...this.birds],
        trail: this.helped ? void 0 : this.trail.data
      };
    }
    emit(kind, p = this.player, value = 0) {
      this.signals.push({ kind, x: p.x, y: p.y, value });
    }
    spawn() {
      const cp = this.map.checkpoints[this.checkpoint];
      const p = this.player = stand(cp);
      p.grace = 0.48;
      this.platforms.forEach((s, i) => {
        s.cracked = 0;
        if (s.kind === "roof" && s.oy === cp.y && overlap(p.x, s.ox, s.w)) p.on = i;
      });
      this.hazards.forEach((h) => {
        h.cooldown = 0;
        h.parried = false;
        if (h.kind !== "saw" && h.kind !== "swing" && h.kind !== "ray") h.broken = h.ox < cp.x;
      });
      this.locks.forEach((l, i) => {
        l.active = l.fixed = this.map.locks[i].finishX < cp.x;
        l.open = Number(l.active);
        l.pads.fill(l.active);
      });
      this.catchTime = this.springsCD = this.wait = this.jumpBuffer = this.dashBuffer = 0;
      this.history = [];
      this.restoreClock();
      this.spent.clear();
      this.exchange = null;
      this.dashHold = 0;
      this.jumpAge = 1;
      this.played = [];
      this.anchor = null;
      this.echoStart = null;
      this.echo = null;
      this.step = null;
      this.echoHold = -1;
      this.rewinding = false;
      this.lastPlate = -1;
      this.chaseArmed = cp.x > (this.map.chaseStart ?? Infinity);
      this.chase = -Infinity;
      this.moveMachinery(false);
      this.remember();
    }
    restart() {
      if (this.finished) return;
      this.spawn();
      this.emit("respawn");
    }
    hit() {
      if (this.catchTime > 0 || this.finished) return;
      this.restoreClock();
      this.catchTime = 0.65;
      this.chain = 0;
      this.emit("die");
    }
    remember() {
      const p = this.player;
      const last = this.history[this.history.length - 1]?.pose;
      if (last && p.grounded && last.grounded && Math.abs(p.x - last.x) < 0.04 && Math.abs(p.y - last.y) < 0.04) {
        this.wait += STEP;
        if (this.wait > 0.25) return;
      } else this.wait = 0;
      this.history.push({ pose: { ...p }, sequence: ++this.sequence, clock: this.clock, chase: this.chase });
      if (this.history.length > SECOND_HAND / STEP) this.history.shift();
      if (this.map.id >= 3 && p.y > 560 && !this.anchor) {
        const inWell = this.map.locks.some((l) => l.plates.some((a) => a.y > 600 && Math.abs(p.x - a.x) < 420));
        if (inWell) this.anchor = this.history.slice(-230);
      }
      if (p.y < 360 && p.grounded && this.platforms[p.on]?.kind === "roof") this.anchor = null;
    }
    // Where the shadow will stand when it finishes retracing the unwound path.
    get echoTarget() {
      if (this.rewinding) return this.played[0]?.pose;
      return this.echo?.route[0]?.pose ?? this.echo?.pose;
    }
    // A blue postmark is an echo delivered from just ahead of the player.
    // Once spent, the mark ceases to compete with the player's own echo.
    get arrival() {
      if (this.rewinding) return;
      const p = this.player;
      return this.map.arrivals.find(
        (a) => p.x >= a.from && p.x < a.until && !this.spent.has(a) && Math.abs(a.x - p.x) + Math.abs(a.y - p.y) > 68 && this.reachable(a)
      );
    }
    reachable(to) {
      const p = this.player;
      if (to.y > 700 || to.x < this.map.checkpoints[this.checkpoint].x - 210) return false;
      const min = Math.min(to.x, p.x), max = Math.max(to.x, p.x);
      if (this.map.locks.some((g, i) => g.gate && !this.locks[i].active && min < g.gate.x && max > g.gate.x))
        return false;
      if (this.hazards.some(
        (h) => !h.broken && (h.kind === "core" || h.kind === "seal") && min < h.x && max > h.x
      ))
        return false;
      return !this.platforms.some(
        (s) => s.kind === "roof" && to.y > s.y + LIP && overlap(to.x, s.x, s.w, BODY - 0.1)
      );
    }
    get canSwap() {
      if (this.rewinding || this.exchange && this.exchange.age < 0.13 && !this.catchTime) return false;
      const p = this.player, e = this.echo?.pose;
      return !!this.arrival || !!(e && Math.hypot(p.x - e.x, p.y - e.y) > 27 && this.reachable(e));
    }
    trade() {
      if (!this.canSwap) return;
      const future = this.arrival;
      const p = this.player, target = future || this.echo.pose;
      const from = { x: p.x, y: p.y }, to = { x: target.x, y: target.y };
      const missed = this.catchTime > 0 || p.y > 704;
      if (future) this.spent.add(future);
      this.echo = missed ? null : { pose: { ...p, dash: 0, vx: 0, vy: 0 }, route: [], age: 0, plate: p.grounded };
      this.exchange = { from, to, age: 0, items: [] };
      this.catchTime = this.dashHold = 0;
      this.echoHold = -1;
      this.echoStart = null;
      this.step = null;
      p.x = to.x;
      p.y = to.y;
      const support = this.platforms.findIndex(
        (s) => s.enabled && overlap(p.x, s.x, s.w) && Math.abs(s.y - p.y) < 5
      );
      p.on = support;
      p.grounded = support >= 0;
      if (p.grounded) {
        p.y = this.platforms[support].y;
        p.airDash = p.airStep = p.bonusJump = true;
      }
      p.dash = p.cooldown = 0;
      p.vy = !p.grounded && "vy" in target ? clamp(target.vy, -JUMP, 200) : 0;
      p.vx = clamp(p.vx, -RUN, RUN);
      p.grace = 0.21;
      p.coyote = p.grounded || future ? 0.106 : 0;
      p.stretch = -0.087;
      const dx = to.x - from.x, dy = to.y - from.y;
      const sq = dx * dx + dy * dy;
      let count = 0;
      if (!missed && sq > 55 * 55) {
        for (const item of this.map.pickups) {
          if (item.feather || this.coins.has(item.index)) continue;
          const ex = item.x - from.x, ey = item.y - from.y + 37;
          const f = clamp((ex * dx + ey * dy) / sq, 0, 1);
          const span = 44 + Math.min(120, Math.sqrt(sq) * 0.28) * Math.sqrt(4 * f * (1 - f));
          if ((ex - f * dx) ** 2 + (ey - f * dy) ** 2 > span * span) continue;
          this.take(item);
          this.exchange.items.push(item);
          this.emit("snatch", item, ++count);
        }
      }
      this.emit("swap", p, count);
      this.circuits();
    }
    mark() {
      const p = this.player;
      const future = this.arrival;
      if (future) this.spent.add(future);
      this.echoStart = { pose: { ...p }, sequence: this.sequence, clock: this.clock, chase: this.chase };
      this.echoHold = 0;
      this.echo = { pose: { ...p }, route: [], age: 0, plate: p.grounded };
      this.emit("echo");
      if (this.map.id >= 2 && !p.grounded && p.airStep && p.y < 688 && p.y > 72) {
        this.step = { x: p.x, y: p.y };
        p.on = ECHO_FLOOR;
        p.grounded = true;
        p.airDash = true;
        p.airStep = false;
        p.dash = p.cooldown = p.vy = 0;
        p.vx *= 0.35;
        p.stretch = 0.085;
        this.emit("step");
      } else if (p.on !== ECHO_FLOOR) this.step = null;
    }
    rewind() {
      if (!this.rewinding) {
        this.catchTime = 0;
        this.echo = null;
        this.step = null;
        this.restoreClock();
        this.rewinding = true;
        this.jumpBuffer = this.dashBuffer = this.dashHold = 0;
        this.exchange = null;
        this.played = [];
        this.emit("rewind");
        if (this.echoStart) {
          while (this.history.length > 0 && this.history[this.history.length - 1].sequence >= this.echoStart.sequence)
            this.history.pop();
          this.played.push(this.echoStart);
        }
        if (this.anchor) {
          const oldest = this.history[0]?.sequence ?? Infinity;
          this.history.unshift(...this.anchor.filter((m) => m.sequence < oldest));
        }
        this.platforms.forEach((s) => s.cracked = 0);
      }
      for (let i = 0; i < 2; i++) {
        const m = this.history.pop();
        if (!m) {
          this.endRewind();
          return;
        }
        this.played.push(m);
        this.player = { ...m.pose };
        this.clock = m.clock;
        if (this.chaseArmed) this.chase = m.chase;
      }
      this.circuits(true);
      this.moveMachinery(false);
    }
    endRewind() {
      const p = this.player;
      this.echoHold = -1;
      this.echoStart = null;
      this.rewinding = false;
      const final = this.played[0];
      this.echo = { pose: { ...p }, route: this.played, plate: !!final?.pose.grounded, age: 0 };
      this.played = [];
      if (p.on === ECHO_FLOOR) {
        p.on = -1;
        p.grounded = false;
        p.airStep = true;
      }
      p.grace = 0.26;
      p.dash = 0;
      p.cooldown = 0;
      p.vx = clamp(p.vx, -RUN, RUN);
      if (p.y > 745) {
        this.restart();
        return;
      }
      this.emit("release");
    }
    advanceEcho() {
      const e = this.echo;
      if (!e) return;
      e.age += STEP;
      const next = e.route.pop();
      if (next) e.pose = next.pose;
      if (!e.route.length) {
        e.pose.dash = 0;
        e.pose.vx = 0;
        e.pose.vy = 0;
        e.pose.idle += STEP;
        e.pose.stretch = 0;
      }
    }
    circuits(reversing = false) {
      let foot = -1;
      this.locks.forEach((l, i) => {
        const def = this.map.locks[i];
        for (let j = 0; j < l.pads.length; j++) {
          const a = def.plates[j];
          const contact = onSwitch(this.player, a);
          if (contact) foot = i * 5 + j;
          l.pads[j] = contact || !!this.echo && onSwitch(this.echo.pose, a);
        }
        const both = l.pads.every(Boolean);
        const was = l.active;
        if (!reversing && (both && l.pads.length > 1 || l.active && this.player.x > def.finishX))
          l.fixed = true;
        l.active = l.fixed || both;
        l.open = approach(l.open, Number(l.active), STEP * 5.4);
        if (l.active && !was && !reversing) this.emit("unlock", def.gate || def.plates[0], i);
      });
      if (!reversing && foot !== this.lastPlate && foot >= 0) this.emit("plate");
      this.lastPlate = foot;
    }
    moveMachinery(carry) {
      const p = this.player;
      this.platforms.forEach((s, i) => {
        const ox = s.x;
        s.oldY = s.y;
        const f = travel(s.travel, this.clock);
        s.x = s.ox + (s.travel?.dx || 0) * f;
        s.y = s.oy + (s.travel?.dy || 0) * f;
        s.enabled = s.lock === void 0 || this.locks[s.lock].active;
        if (s.cracked > 0) {
          if (carry) s.cracked += STEP;
          if (s.cracked > 0.63) s.enabled = false;
          if (s.cracked > 3.2) s.cracked = 0;
        }
        if (carry && p.on === i && p.grounded && s.enabled) {
          p.x += s.x - ox;
          p.y += s.y - s.oldY;
        }
      });
      this.hazards.forEach((h) => {
        const f = travel(h.travel, this.clock);
        h.x = h.ox + (h.travel?.dx || 0) * f;
        h.y = h.oy + (h.travel?.dy || 0) * f;
        h.active = !h.broken;
        if (carry) h.cooldown = Math.max(0, h.cooldown - STEP);
        if (h.kind === "swing") {
          const a = Math.sin(this.clock * TAU / h.cycle + h.phase) * h.span;
          h.x += Math.sin(a) * h.size;
          h.y += Math.cos(a) * h.size;
        }
        if (h.kind === "ray" && h.cycle) {
          const part = (this.clock / h.cycle + h.phase) % 1;
          h.active = part < 0.47;
          h.warning = part > 0.79 ? (part - 0.79) / 0.21 : 0;
        }
      });
    }
    grounded() {
      const p = this.player;
      if (!p.grounded) return false;
      if (p.on === ECHO_FLOOR) return !!this.step && overlap(p.x, this.step.x - 58, 116);
      const s = this.platforms[p.on];
      return s && s.enabled && overlap(p.x, s.x, s.w);
    }
    run(keys2) {
      const p = this.player;
      const ground = this.grounded();
      if (!ground) {
        p.grounded = false;
        p.on = -1;
      }
      const wasDash = p.dash > 0;
      this.jumpAge += STEP;
      this.dashHold -= STEP;
      this.jumpBuffer = keys2.jump ? 0.175 : Math.max(0, this.jumpBuffer - STEP);
      this.dashBuffer = keys2.dash ? 0.175 : Math.max(0, this.dashBuffer - STEP);
      this.springsCD -= STEP;
      p.cooldown -= STEP;
      p.grace -= STEP;
      if (!wasDash && keys2.move) p.dir = Math.sign(keys2.move);
      if (p.grounded) {
        p.coyote = 0.137;
        p.airDash = true;
        if (p.on !== ECHO_FLOOR) {
          p.airStep = true;
          p.bonusJump = true;
          if (this.step) this.step = null;
        }
      } else p.coyote = Math.max(0, p.coyote - STEP);
      if (this.jumpBuffer > 0 && (p.coyote > 0 || this.assist && p.bonusJump) && (!wasDash || p.dash < 0.092)) {
        if (p.coyote <= 0) p.bonusJump = false;
        p.dash = 0;
        p.vy = -JUMP;
        this.jumpAge = 0;
        if (this.dashBuffer > 0) this.dashHold = 0.1;
        p.coyote = this.jumpBuffer = 0;
        p.on = -1;
        p.grounded = false;
        this.emit("jump");
        p.stretch = -0.08;
      }
      if (this.dashBuffer > 0 && this.dashHold <= 0 && p.cooldown <= 0 && p.airDash && p.dash <= 0) {
        p.dash = DASH_LENGTH;
        p.cooldown = 0.247;
        p.airDash = false;
        p.vy = 0;
        p.vx = DASH_SPEED * p.dir;
        p.stretch = 0.06;
        this.dashBuffer = 0;
        if (!this.freeze && keys2.dashDown) this.winding = 1;
        this.emit("dash", p, p.dir);
      }
      if (p.dash > 0) {
        p.vx = DASH_SPEED * p.dir;
        p.vy = 0;
      } else {
        const speed = keys2.move * RUN;
        const opposite = keys2.move * p.vx < 0;
        const acc = keys2.move ? opposite ? 7800 : p.grounded ? 5600 : 3520 : p.grounded ? 5260 : 3060;
        p.vx = approach(p.vx, speed, acc * STEP);
        if (p.vy < -397 && !keys2.jumpDown && this.jumpAge > 0.052 && this.springsCD < 0)
          p.vy = approach(p.vy, -397, 5300 * STEP);
        p.vy = Math.min(1060, p.vy + STEP * GRAVITY * (p.vy > 90 ? 1.12 : Math.abs(p.vy) < 100 ? 0.79 : 1));
      }
      p.idle += STEP;
      p.stretch = approach(p.stretch, 0, STEP * 0.87);
      if (Math.abs(p.vx) > 25 && p.grounded && !p.dash) {
        const old = p.gait;
        p.gait += Math.abs(p.vx) * STEP / 146 * TAU;
        if (Math.floor(old / Math.PI) !== Math.floor(p.gait / Math.PI)) this.emit("run");
      }
      const ox = p.x, oy = p.y;
      p.x = clamp(p.x + p.vx * STEP, 44, this.map.width - 36);
      for (const floor of this.platforms) {
        if (floor.kind !== "roof" || p.y <= floor.y + LIP) continue;
        if (ox + BODY <= floor.x + 0.1 && p.x + BODY > floor.x) p.x = floor.x - BODY;
        else if (ox - BODY >= floor.x + floor.w - 0.1 && p.x - BODY < floor.x + floor.w)
          p.x = floor.x + floor.w + BODY;
      }
      this.map.locks.forEach((def, i) => {
        if (this.locks[i].active || !def.gate) return;
        if (ox <= def.gate.x && p.x > def.gate.x - 25) {
          p.x = def.gate.x - 25;
          p.vx = 0;
          p.dash = 0;
        }
      });
      p.y += p.vy * STEP;
      let landed = -1, low = Infinity;
      if (p.vy >= 0) {
        for (let i = 0; i < this.platforms.length; i++) {
          const s = this.platforms[i];
          if (!s.enabled || !overlap(p.x, s.x, s.w)) continue;
          if (oy <= (i === p.on ? s.y : s.oldY) + (s.kind === "roof" ? LIP : 11) && p.y >= s.y - 0.5 && s.y < low) {
            low = s.y;
            landed = i;
          }
        }
        if (this.step && overlap(p.x, this.step.x - 58, 116) && oy <= this.step.y + 5 && p.y >= this.step.y - 0.5 && this.step.y < low) {
          landed = ECHO_FLOOR;
          low = this.step.y;
        }
      }
      if (landed !== -1) {
        const speed = p.vy;
        const fromAir = !p.grounded;
        p.y = low;
        p.vy = 0;
        p.on = landed;
        p.grounded = true;
        if (fromAir && speed > 220) {
          this.emit("land", p, speed);
          p.stretch = Math.min(speed / 5200, 0.17);
        }
        const s = this.platforms[landed];
        if (s && s.kind === "drop" && !s.cracked && !this.assist) {
          s.cracked = STEP;
          this.emit("drop");
        }
      } else {
        p.on = -1;
        p.grounded = false;
      }
      if (p.grounded && this.springsCD <= 0) {
        for (const spring2 of this.map.springs)
          if (onSwitch(p, spring2)) {
            p.on = -1;
            p.grounded = false;
            p.coyote = 0;
            p.vy = -1110;
            p.vx = clamp(p.vx, -RUN, RUN);
            p.airDash = p.airStep = true;
            p.cooldown = p.dash = 0;
            this.springsCD = 0.6;
            this.emit("spring", spring2);
            break;
          }
      }
    }
    danger() {
      const p = this.player;
      for (const h of this.hazards) {
        if (!h.active || Math.abs(h.x - p.x) > 128) continue;
        const glass2 = h.kind === "seal" || h.kind === "core";
        if (this.freeze && !glass2) continue;
        let touched = false;
        if (glass2 || h.kind === "ray") {
          touched = Math.abs(p.x - h.x) < (glass2 ? 29 : 14) && p.y > h.y - h.size && p.y - HEIGHT < h.y;
        } else {
          const nearX = clamp(h.x, p.x - BODY, p.x + BODY), nearY = clamp(h.y, p.y - HEIGHT, p.y - 3);
          const r = h.kind === "swing" ? 30 : h.size - 4;
          touched = (h.x - nearX) ** 2 + (h.y - nearY) ** 2 < r * r;
        }
        if (glass2 && (h.kind === "core" || p.y <= h.y - h.size) && p.x >= h.x - 26 && p.x < h.x + 26 && !touched) {
          p.x = h.x - 26;
          p.vx = 0;
        }
        if (!touched) continue;
        if (!glass2 && !h.parried && p.dash > 0) {
          h.parried = true;
          p.airDash = true;
          p.cooldown = 0;
          this.emit("counter", p);
        }
        if (glass2 || h.kind === "sentry") {
          if (p.dash > 0) {
            h.broken = true;
            h.active = false;
            this.emit(h.kind === "core" ? "core" : "break", { x: h.x, y: h.y - (glass2 ? 78 : 0) }, h.size);
            if (h.kind === "sentry") {
              p.airDash = true;
              p.cooldown = 0;
            }
            if (h.kind === "core" && h.ox === this.map.chaseStart) {
              this.chaseArmed = true;
              this.chase = p.x - 480;
            }
          } else if (glass2) {
            if (h.cooldown <= 0) {
              h.cooldown = 0.66;
              this.emit("clink", h);
            }
            p.x = p.x < h.x ? h.x - 29 : h.x + 29;
            p.vx = 0;
          } else if (!this.assist && p.grace <= 0) this.hit();
        } else if (!this.assist && p.grace <= 0 && !p.dash) this.hit();
      }
      if (p.dash > 0) {
        p.dash = Math.max(0, p.dash - STEP);
        p.grace = Math.max(p.grace, 0.055);
        if (p.dash < 1e-5) {
          p.dash = 0;
          p.vx = p.dir * RUN * 1.07;
        }
      }
      if (this.chaseArmed && !this.assist && !this.freeze) {
        if (!Number.isFinite(this.chase) && (Math.abs(p.vx) > 25 || !p.grounded)) this.chase = p.x - 500;
        if (Number.isFinite(this.chase)) {
          const speed = 293 + 58 * Math.cos(this.clock * Math.PI);
          this.chase = Math.max(this.chase + STEP * speed, p.x - 612);
          if (this.chase > p.x + 7) this.hit();
        }
      }
      if (p.y > 760) this.hit();
    }
    // Stealing a second is the long form of Dash. Once the pawl clicks the
    // burst runs its full course, freeing the thumb for a jump or an echo.
    restoreClock() {
      this.winding = 0;
      if (!this.freeze) return;
      this.freeze = 0;
      this.player.grace = Math.max(0.14, this.player.grace);
      this.emit("restore");
    }
    watch(keys2) {
      if (this.freeze) {
        if (this.freeze === 1) this.restoreClock();
        else --this.freeze;
      }
      if (!this.winding) return;
      if (!keys2.dashDown) {
        this.winding = 0;
        return;
      }
      if (++this.winding < 24) return;
      this.winding = 0;
      if (!this.full) return;
      this.charge = 0;
      this.freeze = Math.round(1 / STEP);
      this.emit("stopped");
    }
    take(item) {
      this.coins.add(item.index);
      this.chain++;
      this.chainTime = 0.78;
      if (!this.full && ++this.charge === PRICE) this.emit("ready");
    }
    collect() {
      const p = this.player;
      this.chainTime -= STEP;
      if (this.chainTime < 0) this.chain = 0;
      for (const item of this.map.pickups) {
        if (Math.abs(item.x - p.x) > 65) continue;
        const items = item.feather ? this.birds : this.coins;
        if (items.has(item.index)) continue;
        const near = clamp(item.y, p.y - HEIGHT, p.y - 5);
        const radius = item.feather ? 36 : 39;
        if ((p.x - item.x) ** 2 + (item.y - near) ** 2 > radius * radius) continue;
        if (item.feather) items.add(item.index);
        else this.take(item);
        this.emit(item.feather ? "letter" : "second", item, item.feather ? item.index : this.chain);
      }
      const next = this.map.checkpoints[this.checkpoint + 1];
      if (next && p.x >= next.x && p.y < next.y + 10) {
        this.checkpoint++;
        this.echo = null;
        this.emit("check", next, this.checkpoint);
        this.history = [];
        this.anchor = null;
      }
      const bell = this.map.goal;
      if (p.x >= bell.x - 54 && p.y <= bell.y + 10) {
        this.restoreClock();
        this.finished = true;
        this.emit("bell", bell);
      }
    }
    tick(keys2) {
      if (this.finished) return;
      this.advance(keys2);
      if (this.moved && !this.helped) this.trail.capture(this.seconds, this.player);
    }
    advance(keys2) {
      if (!this.moved && (keys2.move || keys2.jump || keys2.dash || keys2.echo || keys2.swap)) {
        this.moved = true;
        this.emit("start");
      }
      if (this.moved) this.seconds += STEP;
      if (this.assist) this.helped = true;
      if (this.exchange && (this.exchange.age += STEP) > 0.45) this.exchange = null;
      if (keys2.swap && !keys2.echo && !this.rewinding) this.trade();
      if (keys2.echo && !this.rewinding && this.catchTime <= 0) this.mark();
      if (this.echoHold >= 0 && keys2.echoDown) this.echoHold += STEP;
      if (keys2.echoDown && (this.catchTime > 0 || this.echoHold >= HOLD_TIME || this.rewinding)) {
        this.rewind();
        return;
      }
      if (!keys2.echoDown) {
        if (this.rewinding) this.endRewind();
        this.echoHold = -1;
        this.echoStart = null;
      }
      if (this.catchTime > 0) {
        this.catchTime -= STEP;
        if (this.catchTime <= 0) {
          this.tries++;
          this.restart();
        }
        return;
      }
      this.watch(keys2);
      if (!this.freeze) this.clock += STEP * (this.assist ? 0.72 : 1);
      this.advanceEcho();
      this.circuits();
      this.moveMachinery(!this.freeze);
      this.run(keys2);
      this.danger();
      if (!this.catchTime) {
        this.collect();
        if (this.player.y < 700) this.remember();
      }
    }
  };

  // src/ink.ts
  var ink = "#081823";
  var dark = "#07131d";
  var gold = "#ffc75e";
  var paper = "#fff1c8";
  var cyan = "#71ffed";
  var red = "#f83b27";
  var wine = "#982918";
  function sheet(width, height, alpha = true) {
    const el2 = document.createElement("canvas");
    el2.width = Math.round(width);
    el2.height = Math.round(height);
    return el2.getContext("2d", { alpha });
  }
  var cache = /* @__PURE__ */ new Map();
  function path(c, d, fill, edge, stroke = 1) {
    let p = cache.get(d);
    if (!p) {
      p = new Path2D(d);
      cache.set(d, p);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = stroke;
      c.stroke(p);
    }
  }
  function line2(c, x, y, x2, y2, color, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function poly(c, points, fill, edge, width = 1, open = false) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    if (!open) c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function disc(c, x, y, r, fill, edge, width = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function oval(c, x, y, a, b, fill, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  }
  function star(c, x, y, r, col, skew = 0.65) {
    const w = r * skew, q = r * 0.17;
    poly(
      c,
      [x, y - r, x + q, y - q, x + w, y, x + q, y + q, x, y + r, x - q, y + q, x - w, y, x - q, y - q],
      col
    );
  }
  function gem(c, x, y, r, col, edge, w = 1) {
    poly(c, [x, y - r, x + r, y, x, y + r, x - r, y], col, edge, w);
  }
  function ramp(c, y, y2, ...colors2) {
    const g = c.createLinearGradient(0, y, 0, y2);
    colors2.forEach((col, i) => g.addColorStop(i / (colors2.length - 1), col));
    return g;
  }
  function ticket(c, x, y, w, h, cut, fill, edge, width = 1) {
    poly(
      c,
      [
        x + cut,
        y,
        x + w - cut,
        y,
        x + w,
        y + cut,
        x + w,
        y + h - cut,
        x + w - cut,
        y + h,
        x + cut,
        y + h,
        x,
        y + h - cut,
        x,
        y + cut
      ],
      fill,
      edge,
      width
    );
  }
  function label(c, name, x, y, size, color = paper, align = "center", weight = 900, family = "Dispatch", spacing = 0) {
    c.font = weight + " " + size + "px " + family + ",sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    if (spacing) c.letterSpacing = spacing + "px";
    c.fillStyle = color;
    c.fillText(name, x, y);
    if (spacing) c.letterSpacing = "0px";
  }
  var blooms = /* @__PURE__ */ new Map();
  function glow(c, x, y, r, col, opacity = 1) {
    if (opacity <= 0 || r <= 0) return;
    let el2 = blooms.get(col);
    if (!el2) {
      const b = sheet(160, 160);
      const g = b.createRadialGradient(80, 80, 0, 80, 80, 80);
      g.addColorStop(0, col);
      g.addColorStop(0.19, col + "aa");
      g.addColorStop(0.48, col + "49");
      g.addColorStop(1, col + "00");
      box(b, 0, 0, 160, 160, g);
      el2 = b.canvas;
      blooms.set(col, el2);
    }
    const a = c.globalAlpha;
    c.globalAlpha *= clamp(opacity, 0, 1);
    c.drawImage(el2, x - r, y - r, 2 * r, 2 * r);
    c.globalAlpha = a;
  }
  var flecks;
  function grain(c, x, y, w, h, opacity = 0.085) {
    if (!flecks) {
      const g = sheet(240, 240), d = g.createImageData(240, 240), rand = random(47);
      for (let i = 0; i < d.data.length; i += 4) {
        const a2 = rand();
        d.data[i] = a2 > 0.43 ? 255 : 0;
        d.data[i + 1] = a2 > 0.43 ? 238 : 4;
        d.data[i + 2] = a2 > 0.43 ? 184 : 14;
        d.data[i + 3] = Math.floor(220 * rand() ** 2);
      }
      g.putImageData(d, 0, 0);
      flecks = g.canvas;
    }
    const a = c.globalAlpha;
    c.globalAlpha *= opacity;
    box(c, x, y, w, h, c.createPattern(flecks, "repeat"));
    c.globalAlpha = a;
  }
  function crane(c, x, y, size, t, found = true) {
    const f = Math.sin(t * 2.9);
    c.save();
    c.translate(x, y);
    c.scale(size / 50, size / 50);
    c.lineJoin = "round";
    const rim = found ? "#4a2a20" : "#7e969c", face = found ? "#fff5cf" : "#18303b", shade3 = found ? "#e9b96f" : "#102732";
    poly(c, [-2, 8, 6, -11, 20, -15, 11, 6], shade3, rim, 1.6);
    poly(c, [-27, -5, -17, -11, -9, -8, -3, 4, -6, 8, -16, -6], face, rim, 1.25);
    poly(c, [-16, -6, -9, -8, -5, 5], shade3);
    poly(c, [-8, 6, 25, -1, 11, 9, -7, 14], face, rim, 1.25);
    poly(c, [-6, 14, 5, 9, 11, 9, 22, 0, -1, 6], shade3);
    const ty = -19 + 10 * f, tx = 14 + 6 * f;
    poly(c, [-7, 13, -1, -9, tx, ty, 5, 5], face, rim, 1.25);
    poly(c, [-6, 10, tx, ty, 4, 5], shade3);
    line2(c, -6, 12, tx, ty, rim, 0.88);
    if (found) disc(c, 3, 8, 3.2, red, wine, 0.7);
    c.restore();
  }

  // src/actor.ts
  var silk = {
    ink: "#130f1a",
    shoe: "#1f1e24",
    shine: "#645449",
    red: "#f32e1a",
    light: "#ff8050",
    shade: "#981523",
    deep: "#551022",
    mask: "#fff2c1",
    rim: "#eaa557",
    face: "#f3b77d",
    eye: gold
  };
  var mist = {
    ink: "#0b4a5d",
    shoe: "#20677b",
    shine: "#61dddb",
    red: "#4be9df",
    light: "#f1ffff",
    shade: "#2da6c1",
    deep: "#136687",
    mask: "#e7fffb",
    rim: "#69ffc9",
    face: "#62faff",
    eye: cyan
  };
  var gilt = {
    ink: "#46272a",
    shoe: "#b5762e",
    shine: "#ffc86e",
    red: "#ffe26f",
    light: "#fffdeb",
    shade: "#dca437",
    deep: "#975c21",
    mask: "#fff9dc",
    rim: "#ffca50",
    face: "#ffdc89",
    eye: "#fff5a8"
  };
  function joint(a, b, u, v, bend = 1) {
    const x = b.x - a.x, y = b.y - a.y, d = Math.max(0.1, Math.hypot(x, y));
    const mid = (u * u - v * v + d * d) / (2 * d);
    const t = Math.sqrt(Math.max(0, u * u - mid * mid)) * bend;
    return { x: a.x + (x * mid + y * t) / d, y: a.y + (y * mid - x * t) / d };
  }
  function limb(c, a, b, top, end, fill, stroke, w = 1.35) {
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const nx = Math.sin(angle), ny = -Math.cos(angle);
    poly(
      c,
      [
        a.x + nx * top,
        a.y + ny * top,
        b.x + nx * end,
        b.y + ny * end,
        b.x - nx * end,
        b.y - ny * end,
        a.x - nx * top,
        a.y - ny * top
      ],
      fill,
      stroke,
      w
    );
  }
  function leg(c, p, hip, ankle, angle, back) {
    const knee = joint(hip, ankle, 17.8, 16.5);
    const col = back ? p.ink : p.shoe;
    limb(c, hip, knee, 6.3, 4.15, col, p.ink, 1.9);
    disc(c, knee.x, knee.y, 4.9, p.ink);
    limb(c, knee, ankle, 4.3, 3.1, col, p.ink, 1.8);
    if (!back) {
      line2(c, knee.x + 2, knee.y + 1, ankle.x + 2.6, ankle.y, p.shine, 1.2);
      line2(c, hip.x + 3, hip.y - 1, knee.x + 2, knee.y - 2, p.shine, 0.9);
      line2(c, knee.x - 3, knee.y, knee.x + 1, knee.y + 2, p.shine, 1);
    }
    const t = back ? 0.48 : 0.36;
    const boot = { x: mix(knee.x, ankle.x, t), y: mix(knee.y, ankle.y, t) };
    limb(c, boot, ankle, 4.2, 3.8, p.ink, p.ink);
    if (!back) line2(c, boot.x - 2.5, boot.y + 1, boot.x + 3.5, boot.y + 0.5, p.rim, 1.3);
    c.save();
    c.translate(ankle.x, ankle.y);
    c.rotate(angle);
    path(c, "M-4 -3L3 -2L5 0Q13 0 11 4L-5 4Z", p.ink, p.ink, 1.2);
    if (!back) {
      line2(c, 2, 3, 10, 3, p.shine, 1.2);
      line2(c, 5, 0, 8, 1, p.rim, 0.85);
    }
    c.restore();
  }
  function sleeve(c, p, shoulder, hand2, back) {
    const elbow = joint(shoulder, hand2, 12.7, 12.6, -1);
    const wrist = { x: mix(elbow.x, hand2.x, 0.76), y: mix(elbow.y, hand2.y, 0.76) };
    const color = back ? p.deep : p.red;
    disc(c, shoulder.x, shoulder.y, 5.8, color, p.ink, 1.5);
    limb(c, shoulder, elbow, 5, 3.8, color, p.ink);
    disc(c, elbow.x, elbow.y, 4.3, color, p.ink, 1.5);
    limb(c, elbow, wrist, 3.6, 4.2, color, p.ink);
    if (!back) {
      line2(c, shoulder.x - 3, shoulder.y - 1, elbow.x - 1.8, elbow.y, p.light, 1.2);
      line2(c, elbow.x + 1, elbow.y - 2, wrist.x + 2, wrist.y - 1, p.shade, 1.4);
      disc(c, wrist.x - 1, wrist.y - 1, 1.3, p.eye);
    }
    line2(c, wrist.x, wrist.y, hand2.x, hand2.y, p.ink, 6.2);
    oval(c, hand2.x, hand2.y, 3.6, 4.3, p.ink, -0.6);
    if (!back) line2(c, hand2.x + 2, hand2.y, hand2.x + 2, hand2.y + 1.2, p.shine, 1);
  }
  function head(c, p, t, speed) {
    c.save();
    c.rotate(Math.sin(t * 2.8) * 0.032 + speed * 0.055);
    path(
      c,
      "M-5 -13Q-18 -20 -15 -13Q-13 -10 -21 -11Q-17 -6 -13 -8Q-17 -3 -21 -4Q-19 1 -13 0Q-17 6 -17 7L-12 5L-14 11L-3 8L6 7L10 -5Q8 -18 -5 -13Z",
      p.ink,
      p.ink,
      1.7
    );
    path(c, "M-15 -10Q-12 -8 -9 -13M-18 -5Q-15 -3 -11 -6M-14 2L-11 0", void 0, p.shine, 1.15);
    path(c, "M-8 0L-4 13L5 13L13 8L14 2L3 -3Z", p.face, p.ink, 1.35);
    path(c, "M6 -9L12 -23L14 -4Z", p.mask, p.ink, 1.65);
    path(c, "M9 -10L12 -18L12 -7Z", p.red);
    path(
      c,
      "M-10 4Q-8 -1 -8 -7L-11 -24Q-3 -20 1 -12Q12 -12 13 -3L18 4L13 8Q6 5 1 4L-6 6Z",
      p.mask,
      p.ink,
      1.75
    );
    path(c, "M-6 -8L-9 -20L-1 -11Z", p.red, p.shade, 1);
    path(c, "M1 -8Q11 -5 11 2Q6 1 3 -3Z", p.ink);
    path(c, "M5 -5Q9 -4 10 0Q6 -1 5 -5Z", p.eye);
    line2(c, 8, -3, 8.3, -1, p.ink, 0.85);
    path(c, "M-5 -3Q-.5 -2 3 2L-5 0ZM-6 1L1 3L-6 3Z", p.red);
    path(c, "M14 3L18 4L15 7L13 6Z", p.ink);
    path(c, "M4 8Q7 10 12 8Q7 13 4 8Z", p.ink);
    if (p === silk) {
      path(c, "M-9 4Q-13 2 -12 5Q-11 8 -9 8", p.face, p.ink, 1.1);
      disc(c, -10, 7, 1.4, p.eye);
    }
    c.restore();
  }
  function streamers(c, d, base2, time, speed, v, dash) {
    const length = 49 + speed * 38 + (dash ? 32 : 0), wave = time * (5.2 + speed * 4);
    for (let s = 1; s >= 0; s--) {
      const points = [], under = [];
      const phase = wave - s * 1.8;
      for (let k = 0; k <= 13; k++) {
        const f = k / 13;
        const x = base2.x - f * length * (1 - s * 0.16);
        const y = base2.y - 1 + f * (s * 12 + 6 - speed * 12 - 17 * v) + f * (6 + s * 2) * Math.sin(phase - f * 7.5) + Math.cos(f * 11 - phase) * f * 1.6;
        const width = (4.8 + s) * (1 - 0.44 * f) * (1 + 0.28 * Math.sin(f * 10 - phase));
        points.push(x, y - width);
        under.unshift(k === 13 ? x - 9 : x, y + width);
      }
      poly(c, points.concat(under), s ? d.shade : d.red, d.ink, 1.45);
      if (!s) poly(c, points.slice(0, -4), void 0, d.light, 1, true);
      else poly(c, under.slice(2), void 0, d.deep, 1.1, true);
    }
  }
  function courier(c, pose, t, ghost = false, scale = 1) {
    const p = ghost === "best" ? gilt : ghost ? mist : silk;
    const v = clamp(pose.vy / 800, -1, 1);
    const dash = pose.dash > 0;
    const speed = Math.min(1, Math.abs(pose.vx) / RUN);
    const air2 = !pose.grounded;
    const phase = pose.gait;
    const breathe = Math.sin(pose.idle * 3.3) * 1.2;
    const bob = (1 - Math.abs(Math.sin(phase))) * 3.8;
    const hy = dash ? -24 : air2 ? -33 : -38 + bob * speed + breathe * (1 - speed) * 0.47;
    const hip = { x: 0, y: hy };
    const lean = dash ? 16 : air2 ? 8 + speed * 2 : 2 + speed * 7;
    const shoulder = { x: lean, y: hy - (dash ? 11 : 20) + breathe * (1 - speed) * 0.6 };
    const neck = { x: shoulder.x + 3, y: shoulder.y - 10.8 };
    c.save();
    c.translate(pose.x, pose.y);
    c.scale(pose.dir * scale * (1 + pose.stretch * 0.55), scale * (1 - pose.stretch));
    c.lineCap = "round";
    c.lineJoin = "round";
    if (ghost) glow(c, 0, -40, 65, ghost === "best" ? gold : cyan, 0.44);
    function stride(i) {
      const a = phase + i * Math.PI, s = Math.sin(a), k = Math.cos(a);
      const along = 22.2 * s - 2;
      const ankle = {
        x: mix(i === 0 ? 7 : -9, along, speed),
        y: -5 - speed * (Math.max(0, k) * 14.6 + (1 - Math.abs(k)) * 3.2)
      };
      const angle = speed * Math.max(0, k) * 0.95;
      leg(c, p, hip, ankle, angle, !!i);
    }
    if (dash) leg(c, p, hip, { x: -29, y: hy + 5 }, 1.3, true);
    else if (air2) leg(c, p, hip, { x: -22 + v * 3, y: hy + 10 - v * 4 }, 1.1, true);
    else stride(1);
    const arc2 = Math.sin(phase) * speed;
    const hand1 = dash ? { x: 47, y: -34 } : air2 ? { x: 31, y: hy - 15 + v * 14 } : { x: shoulder.x + 4 - arc2 * 17, y: shoulder.y + 23 - speed * 10 + arc2 * 4.8 };
    sleeve(c, p, { x: shoulder.x + 3, y: shoulder.y + 1 }, hand1, true);
    if (dash) leg(c, p, hip, { x: -23, y: hy + 15 }, 0.8, false);
    else if (air2) leg(c, p, hip, { x: 9 - v * 5, y: hy + 16 + v * 9 }, 0.26, false);
    else stride(0);
    c.save();
    c.translate(0, hy);
    const flowing = Math.sin(t * 7.5) * 3 - 6 * v;
    const len = 22 + 12 * speed + (air2 ? 5 : 0);
    poly(c, [-6, -5, -len * 0.62, 6, -len - 6, 14 + flowing, -18, 14, -2, 8, 8, 6, 4, -4], p.shade, p.ink, 1.6);
    poly(
      c,
      [-7, -6, -len + 1, 6 + flowing, -len - 7, 4 + flowing, -len + 1, 13 + flowing, 2, 5, 6, 1],
      p.red,
      p.ink,
      1.5
    );
    c.rotate(Math.atan2(lean, hy - shoulder.y));
    path(c, "M-8 3L-9 -13Q-11 -22 1 -23Q10 -23 10 -14L7 -5L13 8L2 3L-12 6Z", p.red, p.ink, 1.8);
    path(c, "M-8 0L-8 -17L-4 -19L-1 2L-11 6Z", p.shade);
    path(c, "M3 -21L9 -17L4 -10L3 -13L-2 -8L2 -18Z", p.deep);
    line2(c, -6, 0, 8, -3, p.ink, 3.5);
    line2(c, 3, -1, 7, -2, p.rim, 2);
    disc(c, 5, -7, 1.3, p.eye);
    path(c, "M-4 1Q-1 13 9 4", void 0, p.eye, 1.25);
    c.restore();
    streamers(c, p, { x: neck.x - 4, y: neck.y + 8 }, t, speed, v, dash);
    const hand2 = dash ? { x: -7, y: -28 } : air2 ? { x: -15, y: hy - 6 - v * 6 } : { x: shoulder.x - 7 + arc2 * 18, y: shoulder.y + 22 - speed * 11 - arc2 * 6 };
    sleeve(c, p, { x: shoulder.x - 4, y: shoulder.y + 1 }, hand2, false);
    c.save();
    c.translate(neck.x, neck.y);
    c.scale(0.9, 0.9);
    c.rotate(dash ? 0.48 : air2 ? 0.07 + v * 0.17 : 0.02 + speed * 0.09);
    head(c, p, t, speed);
    path(c, "M-15 7Q-3 12 11 9L8 16Q-7 17 -15 12Z", p.red, p.ink, 1.2);
    path(c, "M-11 10Q-2 14 5 12", void 0, p.light, 1.2);
    c.restore();
    c.restore();
  }
  function bystander(c, t, variant) {
    const reading = variant === "reader", b = Math.sin(t * 2.3);
    c.save();
    c.translate(0, b * 0.5);
    line2(c, -6, -26, -7, 0, dark, 7);
    line2(c, 4, -23, 7, 0, dark, 7);
    path(c, "M-11 -2h11M4 -2h11", void 0, dark, 4);
    path(c, "M-8 -54L-15 -17L13 -17L10 -44L5 -51Z", "#243641", dark, 2);
    path(c, "M-8 -47L-11 -20H-3L0 -36ZM0 -46L10 -31L7 -43Z", dark);
    path(c, "M-4 -52L7 -46L7 -41L-7 -47Z", reading ? "#99503c" : "#9a874f");
    oval(c, 0, -57, 8, 9, dark);
    path(c, "M-17 -60L-10 -64L-7 -71L6 -71L11 -62L15 -61L15 -59Z", dark);
    line2(c, -9, -64, 10, -63, "#985740", 1.5);
    if (reading) {
      c.translate(0, b);
      line2(c, -6, -34, 13, -37, dark, 5);
      path(c, "M7 -47L23 -43L23 -26L9 -30L-3 -28L-4 -44Z", "#cbb189", dark, 1.6);
      line2(c, 8, -45, 9, -30, "#92744d");
      for (let i = 0; i < 4; i++) line2(c, 11, -42 + i * 3, 20, -40 + i * 3, "#684f3c", 0.85);
      disc(c, -2, -33, 3, dark);
    } else {
      line2(c, -9, -43, -10, -24, dark, 6);
      line2(c, -10, -25, -8, -17, dark, 3);
      path(c, "M-22 -20H4V-5H-22Z", "#5c4034", dark, 2);
      line2(c, -22, -15, 4, -15, dark);
      disc(c, -10, -15, 1.5, paper);
    }
    c.restore();
  }

  // src/city.ts
  var wall = ["#113443", "#352234", "#1f2143", "#143638", "#401d2c"];
  var ridge = ["#326068", "#784045", "#4a4164", "#345e56", "#6c3b39"];
  var haze = ["#93e7d6", "#ffae71", "#bdb0f6", "#b2f9cc", "#ffd68e"];
  var depths = ["#0d3947", "#472434", "#24173a", "#103834", "#38192e"];
  var charcoal = "#081421";
  var trim = "#ae6c38";
  function lamp(c, x, y, t, lit, checkpoint = false) {
    c.save();
    c.translate(x, y);
    const warm = checkpoint ? cyan : gold;
    const base2 = checkpoint ? "#1d8290" : "#b47b43";
    path(c, "M-13 0L-13 -6L-9 -10L-8 -29L-5 -33L-3 -132H3L5 -33L8 -29L9 -10L13 -6L13 0Z", charcoal, ink, 2);
    line2(c, -3, -128, -4, -33, base2, 1.8);
    for (const [w, y2] of [
      [8, -122],
      [9, -96],
      [7, -36],
      [11, -26],
      [12, -8]
    ]) {
      box(c, -w, y2, w * 2, 4, dark);
      box(c, -w + 1, y2, w * 2 - 4, 1.5, base2);
    }
    path(
      c,
      "M0 -100C-29 -107 -29 -121 -21 -121Q-15 -121 -18 -115M0 -100C29 -107 29 -121 21 -121Q15 -121 18 -115",
      void 0,
      charcoal,
      3.1
    );
    path(c, "M-11 -125L-18 -162L-11 -178H11L18 -162L11 -125Z", dark, charcoal, 2);
    if (lit) glow(c, 0, -144, 63 + Math.cos(t * 5 + x) * 2, warm, 0.43);
    path(
      c,
      "M-10 -129L-15 -161H15L10 -129Z",
      lit ? ramp(c, -161, -129, paper, "#fffde5", warm) : "#2a484f",
      dark,
      2
    );
    path(c, "M-8 -160L-5 -129M8 -160L5 -129", void 0, dark, 1.9);
    path(c, "M-21 -162L-21 -166L-11 -173L-3 -178L0 -187L3 -178L11 -173L21 -166L21 -162Z", charcoal, dark, 1.8);
    line2(c, -19, -165, 19, -165, base2, 1.5);
    path(c, "M-11 -174L-1 -176L-6 -169Z", base2);
    disc(c, 0, -187, 2.7, base2, dark, 1.2);
    if (checkpoint) {
      path(c, "M4 -110H41V-63L22 -72L4 -63Z", lit ? "#176a74" : "#182c39", dark, 2.2);
      line2(c, 6, -108, 39, -108, warm, 1.5);
      gem(c, 22, -91, 10, ink, warm, 1.5);
      if (lit) star(c, 22, -91, 7, paper);
    }
    if (lit) glow(c, 0, -145, 26, warm, 0.3);
    c.restore();
  }
  function furniture(c, obj, t) {
    const { type, x, y, value } = obj;
    if (type === "lamp") {
      lamp(c, x, y, t, true);
      return;
    }
    c.save();
    c.translate(x, y);
    c.lineJoin = "round";
    if (type === "sign") {
      line2(c, 0, 0, 0, -56, ink, 9);
      line2(c, -2, 0, -2, -56, trim, 1.4);
      c.translate(0, -48);
      path(c, "M-5 -6V-86L0 -96L5 -86V0H-5Z", charcoal, dark, 2);
      line2(c, -2, -84, -2, -2, trim, 1.6);
      path(c, "M-43 -79H26L44 -61L26 -43H-43Z", ink, dark, 3);
      path(c, "M-40 -76H25L40 -61L25 -46H-40Z", void 0, gold, 1.45);
      path(c, "M-19 -64H3L-1 -70L22 -61L-1 -52L3 -58H-19Z", paper);
      disc(c, -33, -60, 2.1, gold);
    } else if (type === "vent") {
      path(c, "M-32 0L-28 -11L-26 -49H28V-11L32 0Z", "#16222a", dark, 3);
      for (let i = 0; i < 5; i++) {
        box(c, -23, -43 + 7 * i, 46, 5, dark);
        line2(c, -20, -43 + i * 7, 20, -43 + i * 7, "#875139", 1.4);
      }
      box(c, -32, -53, 64, 7, charcoal);
      line2(c, -32, -52, 32, -52, trim, 1.2);
      for (let i = 0; i < 5; i++) {
        const a = (t * 0.28 + i * 0.2) % 1;
        oval(
          c,
          -10 + 33 * a + Math.sin(11 * a) * 6,
          -58 - a * 82,
          6 + a * 17,
          8 + a * 12,
          "rgba(244,241,217," + 0.29 * (1 - a) + ")",
          a
        );
      }
    } else if (type === "bench") {
      for (const s of [-35, 35]) {
        line2(c, s, 0, s + 4, -26, dark, 5);
        line2(c, s + 3, -23, s - 4, -48, dark, 4);
      }
      for (const i of [-24, -34, -43]) {
        box(c, -48, i, 96, 6, "#33272a");
        line2(c, -48, i, 48, i, "#ae6835", 1.4);
      }
      box(c, -50, -22, 100, 4, dark);
    } else if (type === "pole") {
      path(c, "M-8 0L-3 -257L0 -282L3 -257L8 0Z", charcoal, ink, 2);
      for (let y2 = -253; y2 < -160; y2 += 34) {
        box(c, -39, y2, 78, 5, charcoal);
        for (let x2 = -32; x2 <= 32; x2 += 16) {
          box(c, x2 - 2, y2 - 10, 5, 11, ink);
          box(c, x2 - 4, y2 - 7, 9, 2, dark);
        }
      }
      disc(c, 0, -279, 4, gold, ink, 1);
    } else if (type === "poster") {
      line2(c, -36, -158, -36, 0, dark, 6);
      line2(c, 36, -158, 36, 0, dark, 6);
      ticket(c, -64, -182, 128, 143, 9, ink, dark, 2.7);
      ticket(c, -58, -176, 116, 130, 6, "#944031", "#c58950", 1.7);
      const text = value.split("|");
      for (let i = 0; i < 2; i++) label(c, text[i], 0, -100 + 25 * i, i ? 20 : 16, "#ffdc90");
      disc(c, 0, -140, 22, ink, "#ebc076", 2);
      path(
        c,
        "M-28 -149L-4 -142L-8 -131L-24 -136ZM28 -149L4 -142L8 -131L24 -136ZM0 -140L4 -132L0 -122L-4 -132Z",
        "#ffdc90"
      );
      for (const s of [-1, 1]) disc(c, 10 * s, -138, 3.6, "#a43824");
      line2(c, -46, -58, 46, -58, gold);
    } else if (type === "banner") {
      line2(c, -3, 0, 0, -275, dark, 7);
      gem(c, 0, -278, 9, gold, ink, 2);
      path(c, "M-36 -249H38V-90L1 -114L-36 -90Z", "#881f20", dark, 3.5);
      path(c, "M-30 -243V-101L1 -122L32 -101V-243Z", void 0, gold, 1.8);
      line2(c, -47, -252, 46, -252, dark, 7);
      line2(c, -46, -254, 46, -254, gold, 2);
      gem(c, 0, -188, 28, ink, gold, 1.5);
      star(c, 0, -188, 23, gold);
      disc(c, 0, -188, 6, ink, paper, 1);
    } else if (type === "vase") {
      path(c, "M-25 -38H25L15 0H-15Z", dark, ink, 1.5);
      box(c, -25, -36, 50, 4, trim);
      for (let i = -3; i < 4; i++) {
        c.save();
        c.translate(i * 4, -40);
        c.rotate(0.22 * i + 0.05 * Math.sin(i + t));
        path(c, "M0 0 Q-18 -20 -6 -61Q11 -51 0 0", i % 2 ? "#226352" : "#144437", dark, 1.6);
        line2(c, 0, -2, -4, -48, "#719050", 1.1);
        c.restore();
      }
    } else bystander(c, t, type);
    c.restore();
  }
  function parapet(c, w) {
    const n = Math.max(2, Math.floor(w / 41));
    const gap = (w - 18) / n;
    line2(c, 6, -46, w - 6, -46, dark, 3);
    line2(c, 8, -39, w - 8, -39, ink, 1.5);
    line2(c, 9, -10, w - 9, -10, ink, 2);
    for (let i = 0; i <= n; i++) {
      const x = 9 + i * gap;
      line2(c, x, -47, x, 0, dark, i % 4 === 0 ? 4 : 2);
      if (i % 4 === 0 || i === n) {
        box(c, x - 5, -50, 10, 5, dark);
        gem(c, x, -54, 5, trim, ink, 1.6);
      }
      if (i < n) {
        poly(c, [x, -25, x + gap / 2, -39, x + gap, -25, x + gap / 2, -10], void 0, ink, 1.4);
        gem(c, x + gap / 2, -25, 3, ink);
      }
    }
  }
  function facade(c, s, id2, h) {
    const w = s.w, rand = random(s.ox + 331 * id2);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    box(c, 0, 0, w, h, ramp(c, 0, 480, wall[id2], charcoal, "#060e18"));
    for (let i = 0; i < 100; i++) {
      const x = Math.floor(rand() * w), y = Math.floor(rand() * h);
      line2(c, x, y, x + rand() * 75, y, "#020a1138", 1.5);
    }
    for (const x of [0, w - 28]) {
      box(c, x, 23, 28, h, dark);
      box(c, x + 2, 25, 3, h, ridge[id2]);
      box(c, x + 9, 25, 6, h, wall[id2]);
      box(c, x + 19, 25, 1, h, trim);
      box(c, x - 4, 27, 36, 12, ink);
      line2(c, x, 40, x + 28, 40, "#a56540", 1.3);
      for (let i = 0; i < 5; i++) disc(c, x + 8, 52 + 103 * i, 2, trim, dark, 1);
    }
    const num = Math.max(1, Math.floor((w - 64) / 100));
    const panel2 = (w - 64) / num;
    for (let k = 0; k < num; k++) {
      const cx = 32 + (k + 0.5) * panel2, side = panel2 * 0.365;
      box(c, cx - panel2 / 2, 31, 8, h, ink);
      line2(c, cx - panel2 / 2 + 7, 40, cx - panel2 / 2 + 7, h, ridge[id2], 1.6);
      const filled = rand() > 0.18;
      for (let j = 0; j < Math.ceil(h / 151); j++) {
        const y = 59 + j * 151;
        c.save();
        c.translate(cx, y);
        if (filled) {
          c.beginPath();
          c.moveTo(-side, 109);
          c.lineTo(-side, 28);
          c.quadraticCurveTo(-side, -12, 0, -12);
          c.quadraticCurveTo(side, -12, side, 28);
          c.lineTo(side, 109);
          c.closePath();
          c.fillStyle = dark;
          c.fill();
          c.strokeStyle = ridge[id2];
          c.lineWidth = 2;
          c.stroke();
          const dim = rand() > 0.5;
          for (let col = 0; col < 4; col++) {
            const x = -side + 6 + (side - 5) * col * 0.5;
            const start = col === 0 || col === 3 ? 14 : 1;
            for (let row = 0; row < 4; row++) {
              const on = rand() < 0.83;
              const height = 21 - (row ? 0 : start);
              box(
                c,
                x,
                row * 25 + (row ? 1 : start + 1),
                (side - 5) * 0.5 - 3,
                height,
                dim && on ? rand() > 0.36 ? "#b26a31" : "#945133" : on ? ridge[id2] : wall[id2]
              );
            }
          }
          if (dim) glow(c, 0, 48, 61, gold, 0.16);
          box(c, -side - 4, 105, side * 2 + 8, 6, dark);
          line2(c, -side, 104, side, 104, ridge[id2], 1.6);
          gem(c, 0, -9, 7, trim, ink, 2);
        } else {
          for (let z = -1; z < 2; z++) {
            box(c, z * 17 - 8, -12, 13, 164, ink);
            line2(c, z * 17 - 5, -12, z * 17 - 5, 152, ridge[id2], 2);
            for (let q = 0; q < 4; q++) box(c, z * 17 - 9, q * 42, 16, 6, dark);
          }
        }
        c.restore();
      }
    }
    box(c, 0, 25, w, h, ramp(c, 25, 395, "#00081627", "#00091277", "#020a14e0"));
    poly(c, [0, 12, w, 12, w - 19, 66, 0, 31], "#060c175c");
    box(c, 0, 24, w, 5, dark);
    line2(c, 0, 24, w, 24, trim, 1.6);
    grain(c, 0, 0, w, h, 0.17);
    c.restore();
  }
  function deck(c, w, accent, broken = false) {
    poly(c, [-5, 0, w + 5, 0, w + 5, 12, w - 2, 19, 2, 19, -5, 12], charcoal, dark, 2.7);
    box(c, -5, 1, w + 10, 3, accent);
    line2(c, -4, 0.6, w + 4, 0.6, paper, 1.8);
    box(c, 0, 6, w, 8, "#42312e");
    for (let x = 5; x < w - 5; x += 28) {
      line2(c, x, 6, x - 5, 13, "#795137", 2);
      line2(c, x + 1, 6, x - 3, 13, dark, 1);
    }
    line2(c, 4, 16, w - 4, 16, accent, 1.5);
    for (let x = 13; x < w - 9; x += 63) disc(c, x, 10, 2.3, gold, dark, 1);
    for (const end of [1, -1]) {
      c.save();
      c.translate(end === 1 ? 0 : w, 0);
      c.scale(end, 1);
      path(c, "M-6 1H18L8 17L3 19H-4Z", accent, dark, 1.5);
      disc(c, 3, 8, 2.5, dark);
      c.restore();
    }
    if (broken)
      for (let x = 42; x < w - 33; x += 44)
        poly(c, [x, -1, x + 1, 6, x - 5, 7, x - 1, 20, x + 4, 9, x + 10, 6, x + 6, -1], dark);
  }
  function railCar(c, w) {
    ticket(c, 0, 2, w, 152, 26, "#17263f", dark, 5);
    for (let i = 0; i < 4; i++) box(c, 7, 28 + i * 5, w - 14, 2, i % 2 ? trim : gold);
    for (let i = 0; i < 2; i++) box(c, 8, 111 + i * 9, w - 16, 6, i ? gold : "#a12e2b");
    const n = Math.floor((w - 30) / 48);
    for (let i = 0; i < n; i++) {
      const x = 22 + i * (w - 36) / n;
      ticket(c, x, 51, 32, 48, 7, i % 5 !== 3 ? "#ebaa53" : "#253e5d", dark, 4);
      line2(c, x, 65, x + 32, 65, ink, 2);
      line2(c, x + 16, 52, x + 16, 100, ink, 3);
      if (i % 3 === 2) {
        oval(c, x + 11, 83, 6, 8, dark);
        box(c, x + 3, 90, 17, 9, dark);
      }
    }
    for (const x of [38, w - 38]) {
      for (const q of [-15, 15]) {
        disc(c, x + q, 153, 14, dark, ink, 3);
        disc(c, x + q, 153, 8, ridge[2]);
        disc(c, x + q, 153, 4, dark);
      }
      line2(c, x - 15, 153, x + 15, 153, trim, 2.6);
    }
    box(c, 5, 104, w - 10, 52, ramp(c, 104, 156, "#090e2100", "#090e21a9"));
  }
  function makeRoof(s, id2, scale) {
    const w = s.w;
    const h = s.kind === "roof" ? Math.max(380, 1040 - s.oy) : s.kind === "train" ? 176 : 76;
    const c = sheet((w + 24) * scale, (h + 78) * scale);
    c.scale(scale, scale);
    c.translate(12, 72);
    c.lineJoin = "round";
    if (s.kind === "roof") {
      facade(c, s, id2, h);
      if (s.w >= 295 && s.oy < 610) parapet(c, w);
    } else if (s.kind === "train") railCar(c, w);
    else {
      poly(c, [4, 14, w - 4, 14, w - 22, 34, 22, 34], wall[id2], dark, 3.5);
      for (let i = 16; i < w - 26; i += 25) poly(c, [i, 18, i + 9, 31, i + 21, 18], dark);
      box(c, 15, 31, w - 30, 3, dark);
      if (s.kind === "lift") {
        poly(c, [w / 2 - 35, 31, w / 2 + 35, 31, w / 2, 52], dark, ink, 3);
        gem(c, w / 2, 39, 9, gold, dark, 2);
        gem(c, w / 2, 39, 4, ink);
      }
    }
    deck(c, w, s.kind === "bridge" ? cyan : s.kind === "drop" ? "#ffa04c" : gold, s.kind === "drop");
    return c.canvas;
  }
  function blimp(c, x, y, scale) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    path(c, "M-95 1L-114 -25H-86L-73 -12V7L-89 21H-108Z", ink);
    path(c, "M-96 0Q-61 -27 4 -24Q86 -20 88 -1Q85 18 4 19Q-54 20 -96 0Z", "#27424b", ink, 3);
    path(c, "M-93 -1Q-40 -24 31 -19L65 -13Q-22 -20 -93 -1Z", gold);
    path(c, "M-95 0Q-20 -8 85 -3M-90 4Q-27 15 83 5M-62 -13L-62 10M32 -18Q21 -4 32 16", void 0, ink, 1.5);
    path(c, "M-33 14L-16 29H25L44 12Z", ink);
    for (let i = 0; i < 5; i++) box(c, -15 + i * 9, 21, 6, 4, gold);
    c.restore();
  }
  function cable(c, x, y, w, droop, size, col) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w / 2, y + droop * 2, x + w, y);
    c.strokeStyle = col;
    c.lineWidth = size;
    c.stroke();
  }
  var City = class {
    constructor(map) {
      this.map = map;
      this.sprites = /* @__PURE__ */ new Map();
      this.previous = /* @__PURE__ */ new Map();
      this.priorScale = 0;
      this.scenery = /* @__PURE__ */ new Map();
      this.roofScale = 0;
      this.art = picture(map.art);
      this.id = map.id;
    }
    backdrop(c, x, w, t, top, bottom) {
      const id2 = this.id, min = Math.min(-25, top), h = Math.max(800, bottom - min);
      const b = this.art, ratio = (b.naturalWidth || 2060) / (b.naturalHeight || 764);
      const iw = Math.max(w + 160, h * ratio);
      const ih = iw / ratio;
      const pos = clamp(x / (this.map.width - w), 0, 1);
      const pan = -(iw - w) * pos;
      const scale = Math.min(c.getTransform().a, 5800 / iw, 1970 / h);
      const cw = Math.ceil(iw * scale) + 2, ch = Math.ceil(h * scale) + 2;
      if (loaded(b)) {
        if (!this.skyline || this.skyline.width !== cw || this.skyline.height !== ch) {
          const g = sheet(cw, ch, false);
          const prior = this.skyline;
          if (prior && prior.width >= cw && prior.height >= ch && Math.abs(prior.width / prior.height - cw / ch) < 0.01) {
            g.drawImage(prior, 0, 0, cw, ch);
          } else {
            g.drawImage(b, 0, -(ih - h) * 0.22 * scale, cw, ih * scale + 2);
            box(
              g,
              0,
              0,
              cw,
              ch,
              ramp(
                g,
                0,
                (bottom - min) * scale,
                "#07152549",
                haze[id2] + "12",
                haze[id2] + "2f",
                depths[id2] + "cd"
              )
            );
          }
          this.skyline = g.canvas;
        }
        const offset = Math.round(-pan * scale), visible = Math.ceil(w * scale) + 1;
        if (scale === c.getTransform().a) {
          c.save();
          const ty = c.getTransform().f;
          c.resetTransform();
          c.drawImage(this.skyline, -offset, Math.round(min * scale + ty));
          c.restore();
        } else
          c.drawImage(
            this.skyline,
            offset,
            0,
            visible,
            ch,
            0,
            Math.floor(min * scale) / scale,
            visible / scale,
            ch / scale
          );
      } else box(c, 0, min, w, h + 25, wall[id2]);
      const speed = id2 === 2 ? 46 : 12;
      if (id2 < 3) {
        c.globalAlpha = 0.78;
        blimp(
          c,
          w + 140 - (x * 0.29 + t * speed + 374) % (w + 310),
          128 + Math.sin(x * 8e-4 + t * 0.31) * 21,
          0.8
        );
        c.globalAlpha = 1;
      }
      const base2 = Math.floor(x * 0.45 / 345);
      c.save();
      c.globalAlpha = 0.55;
      for (let i = base2 - 1; i < base2 + w / 345 + 2; i++) {
        const rand = random(819 * i + 71 + id2 * 124);
        const sx = i * 345 - x * 0.45, sy = Math.floor(528 + rand() * 145);
        if (id2 !== 2 && id2 !== 4) {
          const tx = sx + 90, sw = 88 + rand() * 55;
          box(c, tx - sw / 2, sy, sw, 550, depths[id2]);
          box(c, tx - sw / 2 - 3, sy - 4, sw + 6, 11, depths[id2]);
          for (let a = 0; a < 2; a++) {
            const ht = rand() * 86 + 20, px = tx - sw * 0.4 + a * 28;
            box(c, px, sy - ht, 17, ht, depths[id2]);
            box(c, px - 3, sy - ht, 23, 5, depths[id2]);
          }
          for (let a = 0; a < 7; a++)
            for (let j = 0; j < 8; j++)
              if (rand() > 0.47) box(c, tx - 38 + a * 12, sy + 18 + 24 * j, 5, 15, "#cf9841");
        }
        if (id2 !== 3) {
          box(c, sx, sy - 95, 7, 652, depths[id2]);
          box(c, sx - 17, sy - 96, 42, 4, depths[id2]);
          cable(c, sx + 3, sy - 90, 345, 56, 2, depths[id2]);
          cable(c, sx, sy - 90, 345, 73, 1.2, depths[id2]);
        }
      }
      c.restore();
      if (bottom > 530) {
        const m = c.getTransform(), fh = Math.ceil(m.a * 280), fw = c.canvas.width;
        if (!this.fog || this.fog.height !== fh || this.fog.width !== fw) {
          const g = sheet(fw, fh);
          box(g, 0, 0, fw, fh, ramp(g, 0, fh, depths[id2] + "00", depths[id2] + "77", "#051324ef"));
          this.fog = g.canvas;
        }
        c.save();
        c.resetTransform();
        const y = Math.round(530 * m.a + m.f);
        c.drawImage(this.fog, 0, y);
        if (bottom > 810) box(c, 0, y + fh, fw, c.canvas.height, "#051324ef");
        c.restore();
      }
    }
    props(c, x, w, t, checkpoint) {
      const transform = c.getTransform(), scale = transform.a;
      for (const it of this.map.things) {
        if (it.x <= x - 110 || it.x >= x + w + 105) continue;
        const type = it.type;
        if (type === "vent" || type === "vase" || type === "reader" || type === "folk") {
          furniture(c, it, t);
          continue;
        }
        const key2 = type + (it.value ?? "") + document.fonts.status;
        let sprite = this.scenery.get(key2);
        if (!sprite) {
          const height = type === "banner" || type === "pole" ? 291 : type === "bench" ? 62 : 223;
          const g = sheet(Math.ceil(142 * scale), Math.ceil((height + 5) * scale));
          g.scale(scale, scale);
          g.translate(71, height);
          g.lineJoin = "round";
          furniture(g, { ...it, x: 0, y: 0 }, 0);
          sprite = { plate: g.canvas, x: 71 * scale, y: height * scale };
          this.scenery.set(key2, sprite);
        }
        c.save();
        c.resetTransform();
        c.drawImage(
          sprite.plate,
          Math.round(it.x * scale + transform.e - sprite.x),
          Math.round(it.y * scale + transform.f - sprite.y)
        );
        c.restore();
      }
      this.map.checkpoints.forEach((p, i) => {
        if (i > 0 && p.x > x - 120 && p.x < x + w + 105) lamp(c, p.x, p.y, t, i <= checkpoint, true);
      });
    }
    ground(c, platforms, x, w, t, bottom) {
      const transform = c.getTransform();
      const scale = Math.min(transform.a, 1.72);
      if (this.roofScale !== transform.a) {
        this.scenery.clear();
        this.previous = transform.a < this.roofScale ? this.sprites : /* @__PURE__ */ new Map();
        this.priorScale = Math.min(this.roofScale, 1.72);
        this.sprites = /* @__PURE__ */ new Map();
        this.roofScale = transform.a;
      }
      for (const s of platforms) {
        if (s.x + s.w < x - 50 || s.x > x + w + 50) {
          if (s.x + s.w < x - 2180 || s.x > x + w + 2180) {
            this.sprites.delete(s);
            this.previous.delete(s);
          }
          continue;
        }
        if (s.kind === "lift" && s.travel) {
          const a = s.travel, b = s.w / 2;
          const from = s.ox + b - a.dx, y = s.oy - a.dy + 34, to = s.ox + b + a.dx, ty = s.oy + a.dy + 34;
          line2(c, from, y, to, ty, dark, 11);
          line2(c, from, y, to, ty, "#a46539", 3);
          for (const [mx, my] of [
            [from, y],
            [to, ty]
          ]) {
            disc(c, mx, my, 14, dark, ink, 2);
            disc(c, mx, my, 10, void 0, gold, 2);
            disc(c, mx, my, 4, gold);
          }
        }
        if (!s.enabled) {
          if (s.kind === "bridge") {
            c.save();
            c.setLineDash([10, 11]);
            line2(c, s.x, s.y, s.x + s.w, s.y, ink, 5);
            line2(c, s.x, s.y, s.x + s.w, s.y, cyan, 2);
            c.restore();
          }
          continue;
        }
        let image = this.sprites.get(s);
        if (!image) {
          const old = this.previous.get(s);
          if (old && scale === this.priorScale) image = old;
          else if (old) {
            const g = sheet(old.width * scale / this.priorScale, old.height * scale / this.priorScale);
            g.drawImage(old, 0, 0, g.canvas.width, g.canvas.height);
            image = g.canvas;
          } else image = makeRoof(s, this.id, scale);
          this.previous.delete(s);
          this.sprites.set(s, image);
        }
        const dx = s.cracked ? Math.sin(t * 92) * 2 : 0;
        const dy = s.cracked ? 2 + Math.cos(t * 88) * 1.6 : 0;
        if (s.kind === "roof" && bottom > 930) box(c, s.x, s.y + 42, s.w, bottom - s.y - 42, "#060e18");
        if (s.kind === "bridge") {
          c.save();
          c.globalAlpha = 0.88;
          box(c, s.x, s.y - 74, s.w, 74, ramp(c, s.y - 74, s.y, "#31efe700", "#3dfdee88"));
        }
        if (scale === transform.a) {
          c.save();
          c.resetTransform();
          c.drawImage(
            image,
            Math.round((s.x - 12 + dx) * scale + transform.e),
            Math.round((s.y - 72 + dy) * scale + transform.f)
          );
          c.restore();
        } else c.drawImage(image, s.x - 12 + dx, s.y - 72 + dy, image.width / scale, image.height / scale);
        if (s.kind === "bridge") {
          for (let k = 0; k < s.w / 38; k++) {
            const x2 = s.x + 10 + k * 37;
            const y = s.y - (t * 40 + 42 * k) % 58;
            star(c, x2, y, 3.7, cyan);
          }
          c.restore();
        }
      }
    }
    foreground(c, x, w, t, top, bottom) {
      if (bottom > 707) box(c, 0, 707, w, bottom - 707, ramp(c, 707, 879, "#05132400", "#04111b"));
      const sx = x * 1.29, q = Math.floor(sx / 1040);
      for (let n = q - 1; n <= q + w / 1040 + 1; n++) {
        const start = n * 1040 - sx, y = bottom - 36 - n % 2 * 10;
        cable(c, start, y, 1040, 61, 4, "#030c15");
        cable(c, start, y + 13, 1040, 37, 2, "#030c15");
        box(c, start - 8, y - 12, 15, 104, "#030c15");
        box(c, start - 15, y - 2, 30, 5, "#030c15");
      }
      air(c, x, w, t, top, bottom, this.id);
    }
  };
  function air(c, x, w, t, top, bottom, id2) {
    const seed = random(7856);
    const rain2 = id2 === 2;
    const count = rain2 ? 104 : Math.ceil(w / 23);
    c.save();
    for (let i = 0; i < count; i++) {
      const speed = seed() + 0.16;
      const period = w + 72;
      const px = ((seed() * period - x * (0.5 + speed) + speed * t * (rain2 ? -125 : 20)) % period + period) % period - 36;
      const py = top + (seed() * 810 + speed * t * (rain2 ? 590 : 17)) % (bottom - top + 30) - 16;
      c.globalAlpha = speed * (rain2 ? 0.48 : 0.94);
      if (rain2) line2(c, px, py, px - 3, py + 16, "#dbf1ff9c", 1.3);
      else if (i % 13 === 0) {
        c.save();
        c.translate(px, py);
        c.rotate(Math.sin(i + t * 2.2) * 2);
        c.scale(1, 0.82 * Math.sin(i + t * 3));
        path(c, "M-9 -2L1 -4L10 1L-3 3Z", i % 2 ? "#ffe5a1" : "#ca3728", void 0);
        c.restore();
      } else if (id2 === 1 || id2 === 4) {
        oval(c, px, py, 1.28 * speed, 2.65 * speed, "#ffc557", -0.5);
      } else disc(c, px + Math.sin(i + t * 0.85) * 15, py, 1.7 * speed, "#ffe9b3");
    }
    c.restore();
  }
  function checkpointBloom(c, cp, time) {
    star(c, cp.x, cp.y - 144, 5 + Math.sin(time * 2) * 1.5, paper);
  }

  // src/works.ts
  var iron = "#1b2734";
  var darkRed = "#711221";
  var hot = "#ff432a";
  var flash = "#ffdcaa";
  var ochre = "#a45622";
  var watchCase;
  function makeCase() {
    const c = sheet(140, 140);
    c.translate(70, 70);
    c.scale(2, 2);
    c.lineJoin = "round";
    glow(c, 0, 0, 34, gold, 0.51);
    disc(c, 0, -14, 3.6, ink, dark, 1.9);
    disc(c, 0, -14, 3.1, void 0, gold, 1.5);
    box(c, -3.5, -15, 7, 3, gold);
    disc(c, 0, 0, 13.2, ochre, dark, 2.2);
    disc(c, 0, -0.3, 11.5, gold, paper, 1.3);
    disc(c, 0, 0, 8.3, "#ffdc66", ochre, 1.5);
    path(c, "M-9 -2Q-7 -10 4 -8L-5 2Z", "#fff0a6");
    line2(c, 0, 0.5, 4, 3, ink, 2);
    return c.canvas;
  }
  function pocket(c, x, y, size, t) {
    c.save();
    c.translate(x, y);
    c.scale(size / 14, size / 14);
    watchCase ?? (watchCase = makeCase());
    c.drawImage(watchCase, -35, -35, 70, 70);
    c.rotate(t * 0.98);
    line2(c, 0, 0, 0, -6.5, ink, 1.75);
    disc(c, 0, 0, 1.5, ink);
    c.restore();
  }
  function prizes(c, world, x, w, t, reduced, beat) {
    const down = beat - Math.floor(beat);
    const pulse = reduced ? 0 : Math.max(0, 1 - down * 3.1) ** 2;
    for (const item of world.map.pickups) {
      if (item.x < x - 52 || item.x > x + w + 60 || (item.feather ? world.birds : world.coins).has(item.index))
        continue;
      const phase = item.x * 0.013 - t * 3.65;
      const y = item.y + (reduced ? 0 : Math.sin(phase) * (item.feather ? 6 : 3.5));
      if (item.feather) {
        glow(c, item.x, y, 56, "#ffef9b", 0.74);
        c.save();
        c.translate(item.x, y);
        c.rotate(Math.sin(phase * 0.63) * 0.075);
        disc(c, 0, 0, 31, "#051e32c9", ink, 2.5);
        disc(c, 0, 0, 30, void 0, gold, 1.6);
        for (let i = 0; i < 12; i++) {
          const a = i * TAU / 12 + t * 0.6;
          gem(c, 38 * Math.cos(a), 38 * Math.sin(a), i % 3 ? 1.3 : 3.4, paper);
        }
        crane(c, 0, 2, 47, t);
        c.restore();
      } else {
        pocket(c, item.x, y, 13.5 + 1.64 * pulse, reduced ? 0 : beat * 0.535);
        const flash2 = reduced ? 0.22 : Math.max(0, Math.cos((beat - item.index * 0.5) * TAU / 4));
        if (flash2 > 0.15) star(c, item.x + 9, y - 9, flash2 * 10, "#fffde9");
      }
    }
  }
  function saw(c, r, phase) {
    c.save();
    c.scale(r / 32, r / 32);
    c.rotate(phase);
    glow(c, 0, 0, 54, hot, 0.56);
    const p = [];
    for (let i = 0; i < 12; i++) {
      for (const [f, len] of [
        [0, 26],
        [0.36, 34],
        [0.76, 34],
        [0.76, 26]
      ]) {
        const a = (i + f) * TAU / 12;
        p.push(Math.cos(a) * len, Math.sin(a) * len);
      }
    }
    poly(c, p, hot, dark, 2.7);
    disc(c, 0, 0, 23, darkRed, flash, 1.6);
    disc(c, 0, 0, 16.5, iron, ink, 2);
    for (let i = 0; i < 6; i++) {
      line2(c, 0, 0, 0, 17, ink, 5);
      disc(c, 0, 20, 1.6, gold);
      c.rotate(TAU / 6);
    }
    disc(c, 0, 0, 8, hot, dark, 2);
    disc(c, 0, 0, 4, ink);
    line2(c, -1, -1, 1, 1, flash, 1.5);
    c.restore();
  }
  function ray(c, h, t) {
    const height = h.size;
    c.save();
    for (let i = 0; i < 2; i++) {
      c.save();
      c.translate(0, -i * height);
      c.scale(1, i ? -1 : 1);
      path(c, "M-23 0L-20 -10L-12 -13L-10 -21H10L12 -13L20 -10L23 0Z", iron, ink, 3);
      box(c, -20, -9, 40, 4, "#9f5437");
      box(c, -9, -21, 18, 6, h.active ? red : ink);
      line2(c, -9, -21, 9, -21, h.active ? paper : "#a6453d", 2);
      c.restore();
    }
    if (h.active) {
      for (const [width, col] of [
        [42, "#ff270c23"],
        [26, "#ff361039"],
        [14, "#db1c14c4"],
        [7, "#ff4620"],
        [3.5, "#fff0ae"]
      ]) {
        line2(c, 0, -height + 20, 0, -19, col, width);
      }
      for (const y of [-height + 20, -20]) {
        glow(c, 0, y, 38, "#ff2710", 0.9);
        star(c, 0, y, 22, paper, 1.1);
      }
      for (let i = 0; i < 5; i++) {
        const f = (t * 1.05 + i * 0.21) % 1;
        star(c, Math.sin(i * 10 + t * 6) * 8, -(20 + f * (height - 40)), 4.1, "#ffda8f");
      }
    } else {
      c.setLineDash([5, 12]);
      line2(c, 0, -height + 23, 0, -23, "#b61c19a1", 1.7);
      if (h.warning) {
        glow(c, 0, -height + 22, 44, "#fc1719", h.warning);
        line2(c, 0, -height + 23, 0, -23, "#ffb236", h.warning * 9);
      }
    }
    c.restore();
  }
  function glass(c, h, t) {
    const height = h.size;
    const core = h.kind === "core";
    ticket(
      c,
      -18,
      -height,
      36,
      height,
      6,
      ramp(c, -height, 0, iron, "#67132a", "#b42c24", "#511b23"),
      ink,
      3.5
    );
    for (const side of [-1, 1]) {
      line2(c, 13 * side, -height + 8, 13 * side, -5, red, 5);
      line2(c, 11 * side, -height + 9, 11 * side, -6, flash, 1.6);
    }
    for (let dy = 16; dy < height - 5; dy += 32) {
      poly(c, [-10, -dy, 10, -dy - 14, 10, -dy + 7, -9, -dy + 11], "#ff7a4244");
      poly(c, [-9, -dy - 15, 4, -dy - 5, 1, -dy, 10, -dy + 1], void 0, "#ffc085", 1.5, true);
    }
    for (const y of [0, -height]) {
      ticket(c, -25, y - 8, 50, 15, 5, iron, ink, 2.4);
      box(c, -17, y - 5, 34, 4, gold);
    }
    c.save();
    c.translate(0, -height * 0.47);
    if (core) {
      c.save();
      c.rotate(-t * 0.5);
      for (let i = 0; i < 12; i++) {
        path(c, "M-6 -41L0 -55L6 -41Z", gold, ink, 1.6);
        c.rotate(TAU / 12);
      }
      c.restore();
      disc(c, 0, 0, 43, iron, dark, 3);
      disc(c, 0, 0, 39, "#701426", gold, 2.8);
      disc(c, 0, 0, 32, dark, red, 2);
      path(c, "M-30 -10L-6 0L-11 14Q-20 14 -30 -10M30 -10L6 0L11 14Q20 14 30 -10", hot);
      path(c, "M0 -10L6 1L0 20L-6 1Z", gold);
      glow(c, 0, 0, 65, red, 0.4 + 0.18 * Math.sin(t * 5));
      star(c, 16, 3, 7, paper);
      star(c, -16, 3, 7, paper);
    } else {
      gem(c, 0, 0, 28, ink, red, 3);
      path(c, "M-12 -9L-3 0L-12 9M1 -9L10 0L1 9", void 0, flash, 4);
    }
    c.restore();
  }
  function inspector(c, t, face) {
    c.save();
    c.scale(face, 1);
    glow(c, 0, 0, 50, hot, 0.36);
    const a = 5 * Math.sin(11 * t);
    for (const s of [-1, 1]) {
      poly(c, [s * 14, 3, s * 42, -14 + a, s * 39, 4, s * 20, 16], iron, ink, 2);
      for (let k = 0; k < 3; k++) line2(c, s * (22 + k * 6), k * 2, s * (30 + k * 6), k * 2 - 3, gold, 2);
    }
    c.save();
    c.translate(0, -27);
    line2(c, 0, -6, 0, 14, ink, 4);
    oval(c, 0, -5, 26 * Math.abs(Math.cos(t * 16)) + 0.1, 2, dark);
    disc(c, 0, -6, 3, gold, dark, 1);
    c.restore();
    disc(c, 0, 0, 23, iron, ink, 3.6);
    disc(c, 0, 0, 19, dark, gold, 2);
    path(c, "M-24 -14L-18 -27L1 -14L18 -27L23 -13L0 -3Z", "#864c2a", dark, 2.4);
    path(c, "M-19 -18L1 -7L18 -18", void 0, gold, 2.2);
    for (const i of [-1, 1]) {
      disc(c, i * 9, 1, 7.2, red, dark, 2);
      glow(c, i * 9, 2, 17, hot, 0.8);
      disc(c, i * 9 + 1.5, 1, 3.1, paper);
    }
    path(c, "M0 4L6 11L1 23L-5 11Z", gold, dark, 1.7);
    c.restore();
  }
  function hazards(c, world, x, w, t) {
    for (const h of world.hazards) {
      if (h.broken || h.x < x - 320 || h.x > x + w + 320) continue;
      if (h.kind === "swing") {
        line2(c, h.ox, h.oy, h.x, h.y, ink, 13);
        line2(c, h.ox, h.oy, h.x, h.y, "#ac6739", 6);
        line2(c, h.ox, h.oy, h.x, h.y, gold, 1.8);
        disc(c, h.ox, h.oy, 15, iron, dark, 2);
        disc(c, h.ox, h.oy, 11, void 0, gold, 2);
        disc(c, h.ox, h.oy, 4, hot);
      }
      c.save();
      c.translate(h.x, h.y);
      const frozen = world.freeze > 0 && h.kind !== "core" && h.kind !== "seal";
      if (frozen) c.globalAlpha = 0.29;
      switch (h.kind) {
        case "ray":
          ray(c, h, t);
          break;
        case "core":
        case "seal":
          glass(c, h, t);
          break;
        case "sentry":
          inspector(c, t, world.player.x < h.x ? -1 : 1);
          break;
        case "saw":
        case "swing":
          saw(c, h.kind === "swing" ? 34 : h.size, t * 2.3);
          break;
      }
      if (frozen) {
        c.globalAlpha = 0.91;
        if (h.kind === "ray") {
          line2(c, 0, -10, 0, -h.size + 10, cyan, 2);
          c.translate(0, -h.size / 2);
        }
        glow(c, 0, 0, 46, cyan, 0.76);
        disc(c, 0, 0, 13, ink, cyan, 1.5);
        box(c, -5.5, -6, 4, 12, cyan);
        box(c, 1.5, -6, 4, 12, cyan);
      }
      c.restore();
    }
  }
  function spring(c, x, y, time) {
    c.save();
    c.translate(x, y);
    const top = -15 - Math.sin(time * 5) * 2;
    ticket(c, -44, -10, 88, 14, 5, ink, dark, 2.3);
    for (let i = -1; i <= 1; i++) {
      line2(c, i * 22 - 6, -8, i * 22 + 6, top, gold, 3.1);
      line2(c, i * 22 + 6, -8, i * 22 - 6, top, gold, 3.1);
    }
    ticket(c, -42, top - 8, 84, 10, 4, gold, ink, 2.6);
    line2(c, -35, top - 6, 35, top - 6, paper, 2);
    for (let i = 0; i < 3; i++) {
      const j = top - 13 - i * 12;
      poly(c, [-15, j, 0, j - 8, 15, j, 0, j - 15], gold, ink, 1.3);
    }
    c.restore();
  }
  function door(c, p, t, open, pads) {
    c.save();
    c.translate(p.x, p.y);
    const h = 280;
    for (const s of [-1, 1]) {
      box(c, s * 24 - 3, -h, 7, h, "#081c29c9");
      line2(c, s * 24, -h, s * 24, 0, "#c98842", 1.3);
    }
    for (let i = 0; i < 4; i++) {
      const height = (h - 46) * (1 - open);
      if (height < 2) break;
      const x = -15 + i * 10;
      box(c, x - 4, -h + 36, 8, height, ink);
      line2(c, x, -h + 36, x, -h + 36 + height, cyan, 2.6);
      gem(c, x, -h + 36 + height, 5.7, cyan, ink, 1);
    }
    for (let j = 0; j < 12; j++) {
      const u = (j / 12 + t * 0.19) % 1, y = -36 - (h - 85) * u;
      if (open < 0.8) disc(c, Math.sin(j * 17) * 18, y, 1.5, paper);
    }
    ticket(c, -42, -h - 22, 84, 55, 9, ink, dark, 3);
    ticket(c, -39, -h - 19, 78, 49, 8, iron, gold, 1.8);
    pads.forEach((a, i) => {
      const xx = (i - (pads.length - 1) * 0.5) * 31;
      gem(c, xx, -h + 5, 13, ink, cyan, 2);
      gem(c, xx, -h + 5, 7, a ? cyan : "#264256");
      if (a) glow(c, xx, -h + 5, 28, cyan, 0.48);
    });
    path(c, "M-30 -301L-17 -313H17L30 -301Z", iron, dark, 2);
    gem(c, 0, -310, 6.5, gold, ink, 1.5);
    ticket(c, -35, -7, 70, 11, 3, iron, dark, 2.3);
    line2(c, -28, -8, 28, -8, cyan, 2.5);
    c.restore();
  }
  function buttonPlate(c, p, active, t) {
    c.save();
    c.translate(p.x, p.y);
    box(c, -42, -43, 84, 43, ramp(c, -43, 0, "#79ffff00", active ? "#5afdf898" : "#23e5ff64"));
    ticket(c, -52, -9, 104, 13, 5, ink, dark, 2);
    ticket(c, -40, active ? -9 : -16, 80, active ? 7 : 12, 3, active ? cyan : "#148d9c", ink, 2);
    line2(c, -35, active ? -9 : -16, 35, active ? -9 : -16, cyan, 2.5);
    gem(c, 0, 0, 9, ink, cyan, 1.7);
    gem(c, 0, 0, 4.5, active ? paper : cyan);
    for (const i of [-44, 44]) disc(c, i, -3, 2, gold);
    if (!active) {
      const y = -59 + Math.sin(t * 4) * 4;
      gem(c, 0, y, 17, ink, cyan, 2);
      gem(c, 0, y, 7, cyan);
      glow(c, 0, y, 29, cyan, 0.23);
      poly(c, [-6, y + 22, 6, y + 22, 0, y + 29], cyan, ink, 1.5);
    } else glow(c, 0, -15, 59, cyan, 0.4);
    c.restore();
  }
  function clockworks(c, world, x, w, t) {
    const map = world.map;
    for (const s of map.springs) if (s.x > x - 65 && s.x < x + w + 65) spring(c, s.x, s.y, t);
    for (let i = 0; i < map.locks.length; i++) {
      const lock = world.locks[i], def = map.locks[i];
      if (def.finishX < x - 200 || def.plates[0].x > x + w + 220) continue;
      def.plates.forEach((a, j) => {
        if (def.gate && Math.abs(a.y - def.gate.y) < 12) {
          c.save();
          const z = def.gate.x - 23;
          c.setLineDash([7, 8]);
          c.lineDashOffset = -t * 32;
          line2(c, a.x, a.y + 22, z, a.y + 22, lock.pads[j] ? cyan : "#5aaab2", 2);
          c.restore();
        }
        buttonPlate(c, a, lock.pads[j] || lock.fixed, t);
      });
      if (def.gate)
        door(
          c,
          def.gate,
          t,
          lock.open,
          lock.pads.map((a) => a || lock.fixed)
        );
    }
    if (world.step) {
      c.save();
      c.translate(world.step.x, world.step.y);
      glow(c, 0, 0, 70, cyan, 0.24);
      path(c, "M-62 0L-40 -4H40L62 0L0 10Z", cyan, ink, 2);
      gem(c, 0, 3, 7, ink, cyan, 1.7);
      for (let j = 0; j < 7; j++) star(c, (j - 3) * 16, 16 + 7 * Math.sin(j + t * 6), 3, cyan);
      c.restore();
    }
  }
  function bigBell(c, p, t, ring) {
    c.save();
    c.translate(p.x, p.y);
    for (const dir of [-1, 1]) {
      c.save();
      c.scale(dir, 1);
      path(c, "M83 0V-20H91V-244H80L99 -296L119 -244H110V-20H118V0Z", iron, ink, 3);
      line2(c, 96, -249, 96, -18, gold, 2.1);
      for (const y of [-26, -62, -175, -222, -247]) {
        ticket(c, 82, y, 36, 12, 3, "#a05932", ink, 2.6);
        line2(c, 86, y + 1, 114, y + 1, gold, 1.7);
      }
      path(c, "M92 -179Q72 -234 -6 -238V-260L94 -247Z", iron, ink, 3);
      path(c, "M89 -194Q65 -237 0 -241", void 0, gold, 1.7);
      c.restore();
    }
    disc(c, 0, -245, 34, iron, ink, 2.5);
    disc(c, 0, -245, 29, void 0, gold, 2);
    star(c, 0, -245, 27, paper);
    line2(c, 0, -215, 0, -172, ink, 6);
    glow(c, 0, -121, 154, "#ffae35", 0.57 + 0.16 * Math.sin(t * 4));
    c.translate(0, -175);
    c.rotate(0.07 * Math.sin(t * 2) + ring * 0.45 * Math.sin(t * 24));
    disc(c, 0, 0, 13, void 0, dark, 6);
    disc(c, 0, 0, 13, void 0, gold, 3);
    line2(c, 0, 50, 0, 108, ink, 9);
    disc(c, 0, 112, 13, gold, dark, 3);
    path(
      c,
      "M-56 97L-54 88Q-35 81 -35 44Q-35 15 0 10Q35 15 35 44Q35 81 54 88L56 97Z",
      ramp(c, 9, 100, paper, gold, "#bd6927", "#fabb5b"),
      dark,
      4.3
    );
    path(c, "M10 19Q32 22 32 51Q33 75 42 82H22Q26 38 10 19Z", ochre);
    path(c, "M-20 26Q-31 42 -27 59L-20 60Q-20 37 -12 24Z", paper);
    for (const y of [80, 86, 95]) line2(c, -y / 2, y, y / 2, y, ink, 2.8);
    gem(c, 0, 49, 18, ochre, ink, 2);
    star(c, 0, 49, 15, paper);
    c.restore();
  }

  // src/owl.ts
  var black = "#150f1d";
  var iron2 = "#242236";
  var burnt = "#843724";
  var fire = "#ff301a";
  var metal = "#cf7332";
  function casting(x, y, w, h, paint) {
    let art2;
    return (c, small) => {
      if (!small) return paint(c);
      if (!art2) {
        art2 = sheet(w * 1.5, h * 1.5);
        art2.scale(1.5, 1.5);
        art2.translate(-x, -y);
        art2.lineCap = art2.lineJoin = "round";
        paint(art2);
      }
      c.drawImage(art2.canvas, x, y, w, h);
    };
  }
  var vane = casting(-10, -28, 174, 56, (c) => {
    path(c, "M-5 -17L121 -13L158 -23Q143 9 100 14L0 22Z", iron2, black, 4);
    path(c, "M44 -12L126 -10L150 -18L130 -6L53 -5Z", gold);
    path(c, "M41 9L134 -4Q111 11 41 14Z", burnt);
    path(c, "M10 -11L108 -3L41 5Z", metal);
    disc(c, 95, 2, 2.6, gold);
  });
  function wing(c, t, small) {
    c.save();
    c.translate(64, 7);
    c.rotate(-0.14 + 0.33 * Math.sin(t * 5));
    for (let i = 5; i >= 0; i--) {
      c.save();
      c.rotate(-0.84 + i * 0.297 + 0.035 * Math.cos(t * 5 - i * 0.55));
      c.scale(1 - i * 0.076, 1);
      vane(c, small);
      c.restore();
    }
    disc(c, 9, -2, 32, black, metal, 3);
    disc(c, 9, -2, 24, iron2, gold, 2);
    c.restore();
  }
  function engraving(r0, r1, major) {
    const marks = new Path2D();
    for (let i = 0; i < 24; i++) {
      if (i % 3 === 0 !== major) continue;
      const angle = i * TAU / 24;
      const x = Math.sin(angle), y = -Math.cos(angle);
      marks.moveTo(r0 * x, r0 * y);
      marks.lineTo(r1 * x, r1 * y);
    }
    return marks;
  }
  var rings = [
    [engraving(51, 56, true), paper, 3],
    [engraving(51, 56, false), burnt, 1.8],
    [engraving(37, 45, true), gold, 3],
    [engraving(37, 45, false), metal, 1.4]
  ];
  var iris = casting(-60, -60, 120, 120, (c) => {
    disc(c, 0, 0, 56, metal, black, 4);
    disc(c, 0, 0, 48, black, gold, 2.3);
    for (const [marks, color, width] of rings) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(marks);
    }
    disc(c, 0, 0, 36, "#631228", metal, 2);
    disc(c, 0, 0, 30, "#c1161b", black, 3);
    disc(c, 0, 0, 25, fire, "#ff831a", 2);
  });
  function lens(c, t, side, gaze, small) {
    c.save();
    c.translate(46, 0);
    c.save();
    c.rotate(t * 1.8 * side);
    iris(c, small);
    c.restore();
    const dx = 8 * side, dy = gaze;
    glow(c, dx, dy, 69, fire, 0.83);
    disc(c, dx, dy, 16, "#ff821c");
    disc(c, dx, dy, 12, "#fff1a5");
    gem(c, dx, dy, 11, black);
    star(c, dx + 5, dy - 6, 10, paper);
    c.restore();
  }
  var cheek = casting(-10, -100, 136, 234, (c) => {
    const copper2 = ramp(c, -30, 103, "#562338", "#dc782a", "#f9ce63", "#863025");
    path(c, "M-5 7L121 -56Q123 -12 93 30L102 27L52 96L48 78L0 128Z", black, dark, 4);
    path(c, "M113 -34L83 34L92 34L57 73L67 46L41 55Z", copper2, black, 2.5);
    path(c, "M64 41L31 88L30 70L7 107V-2Z", burnt, black, 2);
    path(c, "M51 46L20 96L30 63Z", gold);
    path(c, "M-4 -95L21 -69Q48 -83 81 -66L108 -79L102 -40L61 -16L0 -12Z", iron2, black, 4);
  });
  var crown = casting(-146, -120, 292, 202, (c) => {
    const brass = ramp(c, -99, 15, "#b45a24", gold, paper, "#eab55c", "#9d4824");
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      path(c, "M-2 -30L0 -114L14 -72L34 -91L31 -48L9 -20Z", brass, black, 3);
      path(c, "M3 -92L9 -58L3 -37Z", burnt);
      path(c, "M5 -11Q34 -39 77 -61L138 -99L115 -41Q105 -19 73 -17L9 10Z", burnt, black, 4);
      path(c, "M2 -24Q29 -52 72 -64L140 -103L113 -58Q97 -35 73 -32L2 5Z", brass, black, 4);
      path(c, "M21 -27L130 -94Q88 -52 21 -27Z", paper);
      path(c, "M11 -12L90 -49L9 -5Z", metal);
      c.restore();
    }
    path(c, "M0 -50L19 -24L0 -2L-19 -24Z", metal, black, 3.4);
    star(c, 0, -24, 15, paper);
    path(c, "M0 -12L23 20Q7 36 0 76Q-6 38 -23 20Z", brass, black, 4);
    path(c, "M0 -7L19 20Q6 37 0 66Z", burnt);
    path(c, "M-3 -1L-17 20L-6 15Z", paper);
  });
  function owl(c, t, gaze, small = false) {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      wing(c, t, small);
      cheek(c, small);
      lens(c, t, s, gaze, small);
      c.restore();
    }
    crown(c, small);
  }
  function pursuit(c, position, top, bottom, t, y, arrival, out) {
    if (out >= 1) return;
    c.save();
    c.globalAlpha = arrival * (1 - out);
    const x = position - out * 700;
    const field = c.createLinearGradient(x - 290, 0, x + 52, 0);
    field.addColorStop(0, "#240e1a");
    field.addColorStop(0.78, "#790f22ed");
    field.addColorStop(0.87, "#ff301acb");
    field.addColorStop(1, "#ff321000");
    if (x > -52) box(c, 0, top, Math.max(0, x + 52), bottom - top, field);
    const warn = c.createLinearGradient(0, 0, 230, 0);
    warn.addColorStop(0, "#72031cbd");
    warn.addColorStop(1, "#ff512000");
    box(c, 0, top, 230, bottom - top, warn);
    for (let i = 0; i < 20; i++) {
      const phase = (t * 0.82 + i * 0.077) % 1;
      const ax2 = Math.max(80, x) + phase * 140;
      const ay2 = top + (i * 37.9 + t * 41) % (bottom - top);
      line2(c, ax2, ay2, ax2 - 42 * phase, ay2 + 5 * phase, i % 3 ? "#fff08e90" : "#ea312395", 1.6);
    }
    if (x > -18) {
      line2(c, x, top, x, bottom, "#db1518a7", 31);
      line2(c, x, top, x, bottom, "#f8581f", 12);
      line2(c, x, top, x, bottom, "#fff1ae", 4.5);
      for (let j = 0; j < 11; j++)
        star(
          c,
          x + Math.cos(t * 5 + j) * 3,
          top + (j * 91 + t * 420) % (bottom - top),
          9 + j % 3 * 3,
          paper
        );
    }
    const ax = Math.max(66 + 12 * Math.cos(t * 2), x - 123) - (1 - arrival) * 225 - out * 340;
    const ay = 323 + 17 * Math.sin(t * 5) + out * out * 180;
    const scale = clamp(1 + x / 1680, 0.78, 1.16);
    c.save();
    c.translate(ax, ay);
    c.rotate(-0.12 + Math.cos(t * 2) * 0.048 + out * 0.8);
    c.scale(scale, scale);
    owl(c, t, clamp((y - 36 - ay) * 0.05, -10, 11));
    c.restore();
    c.restore();
  }

  // src/pacing.ts
  var _Pacing = class _Pacing {
    constructor() {
      this.frames = 0;
      this.window = 0;
      this.longest = 0;
      this.above = 0;
      this.recovery = 0;
      this.delay = 0;
      this.lastRise = 0;
      this.level = 0;
    }
    get factor() {
      return _Pacing.levels[this.level];
    }
    reset() {
      this.frames = this.window = this.longest = this.above = this.recovery = 0;
    }
    observe(seconds) {
      if (seconds <= 0 || seconds > 0.17) {
        this.reset();
        return false;
      }
      this.delay = Math.max(0, this.delay - seconds);
      this.lastRise = Math.max(0, this.lastRise - seconds);
      this.longest = Math.max(this.longest, seconds);
      this.frames++;
      this.window += seconds;
      if (seconds > 0.021) this.above++;
      if (this.window < 0.72 || this.frames < 9) return false;
      const avg = (this.window - this.longest) / (this.frames - 1);
      const old = this.level;
      if (avg > 0.0218 && this.above >= this.frames * 0.21) {
        this.level = Math.min(_Pacing.levels.length - 1, this.level + (avg > 0.028 ? 2 : 1));
        this.delay = Math.max(this.delay, this.lastRise > 0 ? 20 : 5);
        this.recovery = 0;
      } else if (avg < 0.0187 && this.above < this.frames * 0.09) {
        this.recovery += this.window;
        if (this.recovery > 4.1 && this.delay === 0 && this.level > 0) {
          this.level--;
          this.delay = this.lastRise = 3.5;
          this.recovery = 0;
        }
      } else this.recovery = 0;
      this.frames = this.window = this.longest = this.above = 0;
      return this.level !== old;
    }
  };
  _Pacing.levels = [1, 0.86, 0.74, 0.63, 0.54, 0.46, 0.4];
  var Pacing = _Pacing;

  // src/effects.ts
  function randomIn(min, max) {
    return min + Math.random() * (max - min);
  }
  var colors = [paper, gold, "#ee2616", "#ff923e", "#60e0de"];
  var Effects = class {
    constructor() {
      this.specks = [];
      this.copies = [];
      this.streak = 0;
      this.trauma = 0;
      this.chroma = 0;
      this.color = red;
      this.chime = 0;
      this.release = 0;
      this.trailTime = 0;
    }
    ring(p, r, col, time = 0.43) {
      this.specks.push({
        type: "ring",
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        life: time,
        total: time,
        color: col,
        radius: r,
        angle: 0,
        spin: 0,
        gravity: 0
      });
    }
    spray(p, type, n, color, speed, size, t = 0.56, gravity = 110, up = 0, drift = 0) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = randomIn(0.2, 1) * speed, life = randomIn(0.6, 1.25) * t;
        this.specks.push({
          type,
          x: p.x + randomIn(-4, 4),
          y: p.y,
          vx: v * Math.cos(a) + drift,
          vy: v * Math.sin(a) - up,
          life,
          total: life,
          radius: randomIn(0.5, 1.3) * size,
          angle: a,
          spin: randomIn(-9, 9),
          gravity,
          color: color || colors[i % colors.length]
        });
      }
      if (this.specks.length > 260) this.specks.splice(0, this.specks.length - 260);
    }
    flash(amount, color, shake) {
      this.chroma = amount;
      this.trauma = shake;
      this.color = color;
    }
    receive(s, reduced) {
      const body = { x: s.x, y: s.y - 31 };
      switch (s.kind) {
        case "jump":
          this.spray(s, "smoke", 6, paper, 64, 5, 0.27, -25, 19);
          break;
        case "run":
          if (!reduced) this.spray(s, "smoke", 1, paper, 28, 3, 0.25, -50, 12);
          break;
        case "land":
          this.spray(s, "smoke", 7, paper, 91, 7, 0.29, 8, 12);
          if (s.value > 850) this.trauma = 2;
          break;
        case "dash":
          this.spray(body, "shard", 13, gold, 140, 3, 0.31, 32, 15, -s.value * 145);
          this.streak = 0.26;
          this.ring(body, 45, paper, 0.22);
          break;
        case "plate":
          this.spray(s, "star", 6, cyan, 78, 5, 0.68, 24, 51);
          break;
        case "swap":
          this.ring(body, 84, cyan, 0.28);
          this.ring(body, 57, gold, 0.37);
          this.spray(body, "star", 14, cyan, 205, 7, 0.46, -1, 12);
          if (!reduced) this.flash(0.075, cyan, 0);
          break;
        case "stopped":
          this.ring(body, 194, gold, 0.29);
          this.spray(body, "shard", 21, gold, 212, 6, 0.53, 29, 32);
          if (!reduced) this.flash(0.08, gold, 0);
          break;
        case "restore":
          this.ring(body, 61, paper, 0.24);
          break;
        case "counter":
          this.ring(body, 67, paper, 0.34);
          this.spray(body, "star", 8, gold, 178, 7, 0.51, -36, 28);
          break;
        case "echo":
          this.ring(body, 70, cyan);
          this.spray(body, "star", 10, cyan, 93, 5, 0.66, -5, 17);
          break;
        case "step":
          this.spray(s, "shard", 12, cyan, 122, 4, 0.41, 100);
          break;
        case "rewind":
          this.flash(0.15, cyan, 0);
          this.ring(body, 140, cyan, 0.35);
          break;
        case "release":
          this.ring(body, 102, cyan, 0.46);
          this.release = 0.32;
          break;
        case "unlock":
          this.spray(body, "star", 14, cyan, 146, 6, 0.73, -52, 70);
          this.ring(body, 74, cyan, 0.46);
          break;
        case "spring":
          this.spray(s, "star", 17, gold, 140, 6, 0.71, 61, 147);
          this.ring(s, 85, gold, 0.44);
          this.trauma = 2;
          break;
        case "die":
          this.flash(0.23, red, 6);
          this.spray(body, "confetti", 30, "", 195, 7, 0.54, 366, 160);
          this.ring(body, 55, red, 0.33);
          break;
        case "respawn":
          this.specks = [];
          this.copies = [];
          this.flash(0.15, cyan, 0);
          this.ring(body, 70, cyan, 0.42);
          break;
        case "check":
          this.spray({ x: s.x, y: s.y - 145 }, "confetti", 24, "", 134, 5, 1.1, 318, 140);
          this.ring({ x: s.x, y: s.y - 145 }, 68, cyan, 0.6);
          break;
        case "snatch":
        case "second":
          this.spray(s, "star", 6, gold, 103, 6, 0.39, 83, 45);
          this.ring(s, 28, paper, 0.28);
          break;
        case "letter":
          this.spray(s, "confetti", 18, "", 170, 7, 0.93, 255, 142);
          this.ring(s, 86, gold, 0.59);
          this.flash(0.06, gold, 1);
          break;
        case "break":
        case "core":
          this.flash(s.kind === "core" ? 0.2 : 0.11, gold, s.kind === "core" ? 9 : 5);
          this.ring(s, 128, gold);
          for (let i = 0; i < 5; i++)
            this.spray({ x: s.x, y: s.y + (i - 2) * s.value / 6 }, "shard", 10, "", 240, 9, 0.85, 485, 94);
          break;
        case "bell":
          this.chime = 1;
          this.flash(0.33, paper, 5);
          this.ring({ x: s.x, y: s.y - 116 }, 295, gold, 0.99);
          this.spray({ x: s.x, y: s.y - 108 }, "confetti", 106, "", 355, 8, 2, 420, 278);
          break;
      }
    }
    update(dt, world, reduced) {
      const p = world.player;
      this.trauma = Math.max(0, this.trauma - 27 * dt);
      this.chroma = Math.max(0, this.chroma - dt * 0.92);
      this.streak -= dt;
      this.release -= dt;
      this.chime = Math.max(0, this.chime - dt * 0.8);
      this.trailTime -= dt;
      if ((p.dash || world.rewinding || this.release > 0) && this.trailTime <= 0 && !reduced) {
        this.trailTime = 0.027;
        this.copies.push({ pose: { ...p }, life: 0.2, ghost: !p.dash || world.rewinding });
      }
      for (let i = this.copies.length - 1; i >= 0; i--) {
        this.copies[i].life -= dt;
        if (this.copies[i].life <= 0) this.copies.splice(i, 1);
      }
      for (let i = this.specks.length - 1; i >= 0; i--) {
        const a = this.specks[i];
        a.life -= dt;
        if (a.life <= 0) {
          this.specks.splice(i, 1);
          continue;
        }
        a.vy += a.gravity * dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.angle += dt * a.spin;
        a.vx *= Math.exp(-1.7 * dt);
      }
    }
    trails(c, t, world, reduced) {
      if (!reduced)
        for (const copy of this.copies) {
          c.globalAlpha = 0.46 * (copy.life / 0.2);
          courier(c, copy.pose, t, copy.ghost);
        }
      c.globalAlpha = 1;
      if (world.rewinding) {
        const past = world.history;
        c.save();
        c.setLineDash([5, 7]);
        c.beginPath();
        c.moveTo(world.player.x, world.player.y - 40);
        for (let i = past.length - 1; i >= 0; i -= 4) c.lineTo(past[i].pose.x, past[i].pose.y - 40);
        c.strokeStyle = cyan;
        c.lineWidth = 2.2;
        c.stroke();
        c.restore();
      }
      if (this.streak > 0 && !reduced) {
        const p = world.player, f = this.streak / 0.26;
        const length = 130 * f;
        c.save();
        c.globalAlpha = 0.82 * f;
        for (let k = 0; k < 7; k++) {
          const px = p.x - k % 4 * 18 * p.dir, py = p.y - 47 + k * 6;
          line2(
            c,
            px,
            py,
            px - p.dir * length * (1 - k % 3 * 0.2),
            py - (k - 3) * 1.3,
            k % 2 ? red : gold,
            k % 2 ? 4 : 1
          );
        }
        c.restore();
      }
    }
    paint(c, reduced) {
      const n = this.specks.length;
      for (let j = 0; j < n; j++) {
        const a = this.specks[j];
        if (reduced && a.type !== "ring" && j % 5) continue;
        c.save();
        c.translate(a.x, a.y);
        const f = a.life / a.total, r = a.radius;
        c.globalAlpha = Math.min(1, f * 2.4);
        if (a.type === "ring") {
          c.globalAlpha *= 0.66 * f;
          disc(c, 0, 0, r * (1 - 0.79 * f * f), void 0, a.color, 4 * f);
        } else if (a.type === "star") {
          glow(c, 0, 0, 13, a.color, 0.65 * f);
          star(c, 0, 0, r * f, a.color);
        } else if (a.type === "smoke") {
          c.globalAlpha *= 0.37 * f;
          disc(c, 0, 0, r * (1.6 - f), a.color);
        } else {
          c.rotate(a.angle);
          c.scale(r, r);
          if (a.type === "confetti") {
            c.scale(1, 0.74 * Math.sin(a.angle * 2.1));
            path(c, "M-1 -1L.8 -.85L1 1L-.72 .8Z", a.color);
          } else path(c, "M-1 0L1 -.52L.55 .45Z", a.color);
        }
        c.restore();
      }
    }
    shake(reduced) {
      const n = reduced ? 0 : clamp(this.trauma, 0, 8);
      return n ? { x: randomIn(-n, n), y: randomIn(-n, n) } : { x: 0, y: 0 };
    }
  };

  // src/hud.ts
  function watch(c, x, y, beat, world) {
    const t = beat / 2;
    const p = world.player;
    c.save();
    c.translate(x, y);
    c.lineCap = "round";
    disc(c, 0, -33, 8, ink, dark, 5);
    disc(c, 0, -33, 7, void 0, gold, 2);
    box(c, -6, -37, 12, 6, gold);
    disc(c, 0, 0, 34, ink, dark, 4);
    disc(c, 0, 0, 33, ink, gold, 1.8);
    disc(c, 0, 0, 29, "#143841", dark, 2);
    const amount = clamp(world.history.length * 1 / (120 * SECOND_HAND), 0, 1);
    if (amount > 0) {
      c.beginPath();
      c.arc(0, 0, 26.7, -Math.PI / 2, -Math.PI / 2 + TAU * amount);
      c.strokeStyle = cyan;
      c.lineWidth = 3.5;
      c.stroke();
    }
    disc(c, 0, 0, 23, ramp(c, -25, 22, "#fff1bf", "#f4bf66"), ink, 1.8);
    for (let i = 0; i < 12; i++) {
      line2(c, 0, -21, 0, i % 3 ? -18 : -16, dark, i % 3 ? 1.45 : 2.1);
      c.rotate(TAU / 12);
    }
    c.save();
    c.rotate(0.8 + t * 0.043);
    line2(c, 0, 1, 0, -11, ink, 3.1);
    c.restore();
    c.save();
    c.rotate(-1.1 + t * 0.39);
    line2(c, 0, 1, 0, -17, ink, 2.5);
    c.restore();
    c.save();
    const stroke = Math.floor(beat);
    const f = clamp((beat - stroke) * 5, 0, 1);
    c.rotate((stroke + (f - 1) ** 2 * (2.1 * f - 1)) * TAU / 12);
    line2(c, 0, 5, 0, -19, red, 1.5);
    c.restore();
    disc(c, 0, 0, 3, dark);
    disc(c, 0, 0, 1.4, paper);
    c.translate(0, 38);
    const dashReady = p.cooldown <= 0 && (p.grounded || p.airDash);
    ticket(c, -24, -8, 48, 17, 6, dark, dashReady ? gold : "#756957", 1.6);
    path(c, "M-8 -4L-3 .5L-8 5M2 -4L7 .5L2 5", void 0, dashReady ? paper : "#6b6056", 2.6);
    c.restore();
  }
  function topLeft(c, world, t) {
    c.save();
    c.translate(25, 19);
    ticket(c, 26, 5, 183, 64, 11, "#071822ef", dark, 3);
    ticket(c, 29, 7, 178, 60, 9, void 0, "#d7a85d", 1.15);
    pocket(c, 87, 25, 10.7, 0);
    label(c, pad(world.coins.size), 107, 25, 20, paper, "left");
    label(c, "/ 60", 137, 26, 14, "#d1b68f", "left");
    for (let i = 0; i < 3; i++) crane(c, 91 + i * 36, 52, 27, 0, world.birds.has(i));
    if (world.map.id >= 2) {
      const on = world.player.airStep;
      gem(c, 184, 25, 9, on ? cyan : "#1f4955", on ? paper : "#a7b5a5", 1.2);
      gem(c, 184, 25, 5, dark);
    }
    const live = world.full || world.freeze;
    ticket(c, 56, 68, 131, 24, 6, ink, live ? gold : "#897650", 1.3);
    for (let i = 0; i < PRICE; i++) {
      const x = 69 + 12.5 * i;
      const lit = world.freeze ? i / PRICE < world.stolen : world.charge > i;
      gem(c, x, 80, 4.6, lit ? gold : "#34454f", lit ? paper : "#957548", 0.9);
    }
    label(
      c,
      world.freeze ? world.stolen.toFixed(2) : world.full ? "READY" : "TIME",
      153,
      80,
      12.5,
      world.full ? gold : paper,
      "center",
      900,
      "Dispatch",
      1
    );
    watch(c, 31, 38, t, world);
    c.restore();
  }
  function chapter(c, world, w, timer, slim, race) {
    const map = world.map;
    c.save();
    c.translate(w / 2, slim ? 46 : 36);
    const text = map.name.toUpperCase();
    const size = slim ? 15 : 16;
    c.font = "900 " + size + "px Dispatch, sans-serif";
    const length = c.measureText(text).width + text.length * 2.2;
    const half = Math.max(116, length / 2 + 46);
    ticket(c, -half, -19, 2 * half, 38, 11, "#061823e6", "#edbb64", 1);
    label(c, text, 14, 0, size, paper, "center", 900, "Dispatch", 2.2);
    label(c, roman[map.id], -length / 2 - 15, 0, 17, gold, "center", 700, "Ledger");
    line2(c, -length / 2, -8, -length / 2, 8, "#e3b866", 1);
    const x0 = -half + 16, bar = -x0 * 2;
    line2(c, x0, 25, -x0, 25, ink, 5);
    line2(c, x0, 25, -x0, 25, "#906440", 1.5);
    const x = x0 + bar * clamp(world.player.x / map.goal.x, 0, 1);
    line2(c, x0, 25, x, 25, gold, 2);
    map.checkpoints.forEach(
      (p, i) => gem(c, x0 + bar * p.x / map.goal.x, 25, 4.3, world.checkpoint >= i ? gold : "#423737", ink, 1.2)
    );
    gem(c, -x0, 25, 4.8, gold, ink, 1);
    if (race) {
      const ri = x0 + bar * clamp(race.pose.x / map.goal.x, 0, 1);
      poly(c, [ri - 5, 18, ri + 5, 18, ri, 26], gold, dark, 1);
    }
    gem(c, x, 25, 6, paper, ink, 1.5);
    if (timer || world.assist || race) {
      const s = race ? stopwatch(world.seconds, true) + "   /   BEST  " + stopwatch(race.time, true) : (timer ? stopwatch(world.seconds, true) : "") + (timer && world.assist ? "  ·  " : "") + (world.assist ? "ASSIST" : "");
      const half2 = 10 + s.length * 4.9;
      ticket(c, -half2, 36, half2 * 2, 23, 5, ink);
      label(c, s, 0, 47, 14, world.assist ? cyan : race ? gold : paper, "center", 900, "Dispatch", 0.8);
    }
    c.restore();
  }
  function prompt(c, w, y, text, scheme) {
    const parts = text.split(/(\[[^\]]+\])/);
    const keys2 = parts.map((k) => k.startsWith("["));
    const values = parts.map((k, i) => keys2[i] ? k.slice(1, -1) : k);
    const labels = values.map((k, i) => keys2[i] ? k.toUpperCase() : k);
    const widths = labels.map((s, i) => {
      c.font = keys2[i] ? "900 14px Dispatch, sans-serif" : "700 18px Dispatch, sans-serif";
      return keys2[i] ? Math.max(26, c.measureText(s).width + 17) + 4 : c.measureText(s).width;
    });
    const total = widths.reduce((a, b) => a + b, 0);
    const limit = w - 38;
    const size = Math.min(1, limit / (total + 72));
    c.save();
    c.translate(w / 2, y);
    c.scale(size, size);
    const hw = total / 2 + 31;
    ticket(c, -hw, -24, hw * 2, 48, 10, "#04151df0", dark, 3);
    ticket(c, -hw + 2, -22, hw * 2 - 4, 44, 9, void 0, "#c99f60", 1.2);
    gem(c, -hw + 14, 0, 3, gold);
    gem(c, hw - 14, 0, 3, gold);
    let x = -total / 2;
    for (let i = 0; i < labels.length; i++) {
      const v = widths[i], cx = x + v * 0.5;
      if (keys2[i]) {
        if (scheme === "pad" && labels[i].length === 1) disc(c, cx, 0, 13, paper, gold, 1.5);
        else {
          ticket(c, x + 2, -12, v - 4, 27, 4, "#98642f");
          ticket(c, x + 2, -13, v - 4, 25, 4, paper);
        }
        if (labels[i] === "←" || labels[i] === "→") {
          c.save();
          c.translate(cx, -1);
          c.scale(labels[i] === "←" ? -1 : 1, 1);
          path(c, "M-7 0H7M1 -5L7 0L1 5", void 0, ink, 2.2);
          c.restore();
        } else label(c, labels[i], cx, -0.2, 14, ink);
      } else label(c, labels[i], cx, 0.5, 18, paper, "center", 700);
      x += v;
    }
    c.restore();
  }
  function help(world, scheme) {
    const p = world.player, map = world.map;
    const e = scheme === "keys" ? "[E]" : scheme === "touch" ? "[Echo]" : "[Y]";
    const d = scheme === "keys" ? "[Shift]" : scheme === "touch" ? "[Dash]" : "[X]";
    const swap = scheme === "keys" ? "[Q]" : scheme === "touch" ? "[Swap]" : "[B]";
    if (world.catchTime > 0)
      return world.canSwap ? swap + "  Swap to safety  ·  Hold " + e + " to rewind" : "Hold " + e + " to rewind";
    if (world.freeze) return "Time stopped  ·  Slip past red machinery";
    if (world.arrival) {
      if (map.id === 0 && p.x < 739) return swap + "  Trade places and steal the gold seconds";
      if (map.locks.some((l) => l.plates.length > 1 && l.plates.some((a) => onSwitch(p, a))))
        return swap + "  Trade places to light both switches";
      return swap + "  Swap with the blue echo";
    }
    const target = world.echoTarget;
    for (const [i, def] of map.locks.entries()) {
      const switchAt = def.plates[0], c = world.locks[i];
      if (switchAt.y < 600 || c.fixed || p.x > def.finishX) continue;
      const headedHere = target && onSwitch(target, switchAt);
      if (p.x < switchAt.x - 950 && !headedHere) continue;
      const bridge = map.floors.find((f) => f.lock === i && f.kind === "bridge");
      const low = p.y > bridge.y + 64;
      const onRim = p.grounded && !low && (p.x < bridge.x - 20 || p.x > bridge.x + bridge.w + 20);
      if (world.rewinding && headedHere)
        return onRim ? "Release " + e + " to send your echo down" : "Keep holding " + e + " until you reach the ledge";
      if (world.rewinding) break;
      if (onSwitch(p, switchAt)) return "Hold " + e + " here to rewind up to the ledge";
      if (low) return "Stand on the blue switch below";
      if (headedHere)
        return c.active ? "Bridge ready  ·  Cross to the right" : "Wait for your echo to raise the bridge";
      if (p.x > bridge.x + bridge.w) return "Drop into the well on your left";
      if (p.x >= bridge.x) return "Drop down to the blue switch";
    }
    if (world.rewinding) return "Release " + e + " to send your echo ahead";
    if (world.step && map.id === 2 && p.x < 1350) return "Jump again from your blue step";
    if (map.id === 4 && world.chaseArmed && !world.assist) return "Outrun the stroke of midnight!";
    const locked = map.locks.findIndex(
      (l, i) => !world.locks[i].fixed && p.x < l.finishX && p.x >= l.plates[0].x - 330
    );
    if (locked >= 0) {
      const def = map.locks[locked], c = world.locks[locked];
      const holding = world.echo && def.plates.some((a) => onSwitch(world.echo.pose, a));
      if (c.active && holding) return "Your echo is holding the way open";
      if (c.pads.length === 1 && c.active) return "Tap " + e + " now to leave an echo here";
      else if (c.pads.length === 2 && c.pads.some(Boolean)) {
        if (holding) return "Now stand on the other switch";
        if (map.id === 2 && c.pads[0]) return "Reach the upper switch with a midair step first";
        return "Tap " + e + " here, then reach the other switch";
      }
    }
    if (world.hazards.some(
      (h) => (h.kind === "core" || h.kind === "seal") && !h.broken && Math.abs(h.x - p.x) < 130
    ))
      return d + "  Dash through the red seal";
    if (world.assist && p.x > 7340 && map.id === 4) return "Follow the gold seconds to the bell";
    if (map.id === 0 && p.grounded && p.x < 930 && Math.abs(p.vx) < 20 && !world.rewinding) {
      if (scheme === "touch") return "Move right  ·  Hold [Jump] to leap higher";
      if (scheme === "pad") return "[L]  Move right  ·  Hold [A] to leap higher";
      return "[D] or [→]  Move right  ·  Hold [Space] to leap higher";
    }
    if (world.full && map.id === 0 && p.x > 1370 && p.x < 1935)
      return "Hold " + d + " to dash and stop the city for one second";
    const hint = map.hints.find((a) => p.x >= a.x && p.x < a.end);
    return hint && ((scheme === "touch" ? hint.touch : scheme === "pad" ? hint.pad : "") || hint.message);
  }
  var Hud = class {
    constructor() {
      this.notice = "";
      this.duration = 0;
    }
    receive(s, w) {
      if (s.kind === "swap" && s.value > 0 && this.duration < 0.1) {
        this.notice = s.value + " " + (s.value === 1 ? "second" : "seconds") + " stolen";
        this.duration = 0.88;
      } else if (s.kind === "ready" && this.duration < 0.1) {
        this.notice = "Watch charged";
        this.duration = 1.06;
      } else if (s.kind === "stopped") {
        this.notice = "One stolen second";
        this.duration = 0.96;
      } else if (s.kind === "letter") {
        this.notice = "Letter found   ·   " + letters[w.map.id][s.value][0];
        this.duration = 2.55;
      } else if (s.kind === "counter" && this.duration < 0.2) {
        this.notice = "Beat stolen   ·   Dash ready";
        this.duration = 0.83;
      } else if (s.kind === "check" && this.duration < 0.4) {
        this.notice = "Checkpoint";
        this.duration = 1.05;
      } else if (s.kind === "core") {
        this.notice = "Seals broken   " + w.hazards.filter((h) => h.kind === "core" && h.broken).length + " / 3";
        this.duration = 1.8;
      } else if (s.kind === "respawn" || s.kind === "die") this.duration = 0;
    }
    draw(c, world, w, h, dt, t, scheme, opts, ratio, touch, race) {
      this.duration -= dt;
      const unit = clamp(795 / ratio / h, 0.98, 1.47);
      const portrait = w / h < 1;
      const scale = portrait ? clamp(0.83 / ratio, 1.12, 1.7) : ratio * h < 560 ? Math.max(1.12, Math.min(1.4, unit)) : Math.max(0.91, Math.min(unit, 1.2));
      const sw = w / scale;
      const compact = sw < 760;
      c.save();
      c.scale(scale, scale);
      topLeft(c, world, opts.reduced ? 0 : t);
      if (compact) {
        c.save();
        if (portrait) {
          c.translate(0, 109);
          chapter(c, world, sw, opts.timer, true, race);
        } else {
          c.translate(sw / 2 + 49, 0);
          c.scale(0.87, 0.87);
          if (sw > 610) chapter(c, world, 0, opts.timer, false, race);
        }
        c.restore();
      } else chapter(c, world, sw, opts.timer, false, race);
      if (this.duration > 0) {
        c.save();
        c.globalAlpha = clamp(this.duration * 4, 0, 1);
        const y = (compact && portrait ? 212 : 85) + (opts.timer || world.assist || race ? 26 : 0);
        c.font = "900 15px Dispatch, sans-serif";
        const hw = c.measureText(this.notice).width / 2 + 32;
        ticket(c, sw / 2 - hw, y - 13, hw * 2, 30, 6, ink, gold);
        star(c, sw / 2 - hw + 15, y + 2, 5, gold);
        label(c, this.notice, sw / 2, y + 2, 15, paper);
        star(c, sw / 2 + hw - 15, y + 2, 5, gold);
        c.restore();
      }
      c.restore();
      if (world.finished) return;
      const next = help(world, scheme);
      if (next && (opts.hints || world.rewinding)) {
        const touchSide = touch && !portrait;
        const a = portrait ? Math.min(1.65, Math.max(1, 1 / ratio)) : Math.min(1.26, scale);
        const y = portrait ? h - (touch ? Math.min(0.26 * h, 141 / ratio) : h * 0.1) : h - 44;
        const avail = touchSide ? Math.max(w * 0.45, w - 380 / ratio) : w;
        const dpi = c.getTransform().a;
        const signature = [next, scheme, w, avail, a, dpi, document.fonts.status].join("/");
        if (!this.tip || this.tip.signature !== signature) {
          const g = sheet(Math.ceil(avail * dpi), Math.ceil(56 * a * dpi));
          g.scale(a * dpi, a * dpi);
          g.lineJoin = "round";
          prompt(g, avail / a, 28, next, scheme);
          this.tip = { signature, image: g.canvas };
        }
        c.save();
        c.resetTransform();
        c.drawImage(this.tip.image, Math.round((w - avail) * dpi * 0.5), Math.round((y - 28 * a) * dpi));
        c.restore();
      }
      if (world.rewinding) {
        const y = h * 0.74;
        c.save();
        c.translate(w * 0.5, y);
        const n = clamp(world.history.length / (120 * SECOND_HAND), 0, 1);
        poly(c, [-23, -18, -3, -6, -3, -30], cyan, ink, 2);
        poly(c, [-3, -18, 17, -6, 17, -30], cyan, ink, 2);
        box(c, -76, 0, 152, 6, dark);
        box(c, -75, 1, 150 * n, 4, cyan);
        c.restore();
      }
    }
  };

  // src/scene.ts
  var Stage = class {
    constructor(el2) {
      this.el = el2;
      this.width = 1280;
      this.height = 720;
      this.pixels = 1;
      this.unit = 1;
      this.ratio = 1;
      this.pace = new Pacing();
      this.high = 1;
      this.min = 1;
      this.margin = 0;
      this.viewX = 0;
      this.viewY = 0;
      this.lastX = 0;
      this.ready = false;
      this.borrowed = 0;
      this.lastBeat = 0;
      this.fx = new Effects();
      this.hud = new Hud();
      this.owlArrival = 0;
      this.c = el2.getContext("2d");
      this.resize();
    }
    resize() {
      const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
      const ratio = w / h;
      this.ratio = ratio;
      this.high = Math.min(window.devicePixelRatio || 1, 2, 2240 / w, 1750 / h);
      this.min = Math.min(this.high, Math.max(900 / Math.max(w, h), 500 / Math.min(w, h)));
      this.pace.reset();
      this.resolution(w, h);
      this.width = clamp(720 * ratio, 806, 1990);
      this.unit = w / this.width;
      this.height = h / this.unit;
      if (this.height < 680) {
        this.height = 680;
        this.unit = h / 680;
        this.width = w / this.unit;
      }
      this.margin = (this.height - 720) * (ratio < 1 ? 0.49 : 0.47);
      this.light = void 0;
      this.ready = false;
    }
    resolution(w, h) {
      const next = Math.max(this.min, this.high * this.pace.factor);
      const width = Math.max(1, Math.round(w * next)), height = Math.max(1, Math.round(h * next));
      this.pixels = next;
      if (this.el.width === width && this.el.height === height) return;
      this.el.width = width;
      this.el.height = height;
      this.light = void 0;
    }
    paceFrame(interval) {
      if (this.pace.observe(interval)) this.resolution(this.el.clientWidth, this.el.clientHeight);
    }
    enter(w, rival) {
      this.borrowed = 0;
      this.rival = rival;
      this.city = new City(w.map);
      this.fx = new Effects();
      this.hud = new Hud();
      this.owlArrival = 0;
      this.ready = false;
    }
    event(e, w, reduce) {
      if (e.kind === "respawn") this.ready = false;
      this.fx.receive(e, reduce);
      this.hud.receive(e, w);
      if (e.kind === "bell" && this.rival && w.seconds < this.rival.time && !w.helped) {
        this.hud.notice = "New best   ·   " + (this.rival.time - w.seconds).toFixed(2) + "s faster";
        this.hud.duration = 2;
      }
    }
    camera(w, dt, reduce) {
      const p = w.player;
      const share = this.width < 999 ? 0.295 : 0.345;
      const chased = Number.isFinite(w.chase) && !w.assist;
      this.owlArrival = chased ? reduce ? 1 : Math.min(1, this.owlArrival + dt * 2.8) : 0;
      const lead2 = mix(share * this.width, Math.min(674, this.width * 0.51, this.width - 450), this.owlArrival);
      const target = clamp(p.x - lead2, 0, w.map.width - this.width);
      const up = Math.max(0, clamp((245 - p.y) * 0.62, 0, 196) - Math.max(0, this.margin));
      if (!this.ready || Math.abs(p.x - this.lastX) > (w.exchange && !reduce ? this.width * 0.89 : 470)) {
        this.viewX = target;
        this.viewY = up;
        this.ready = true;
      } else {
        const haste = w.exchange ? 19 : w.rewinding ? 18 : p.dash ? 13 : 9.6;
        this.viewX = mix(this.viewX, target, 1 - Math.exp(-dt * haste));
        this.viewY = mix(this.viewY, reduce ? 0 : up, 1 - Math.exp(-dt * 4));
      }
      this.viewY = Math.max(this.viewY, 135 - p.y - this.margin);
      this.viewX = clamp(
        this.viewX,
        Math.max(0, p.x - this.width * 0.915),
        Math.min(w.map.width - this.width, Math.max(0, p.x - this.width * 0.084))
      );
      this.lastX = p.x;
    }
    menu(time, reduced, beat) {
      const c = this.c, w = this.el.clientWidth, h = this.el.clientHeight;
      c.setTransform(this.pixels, 0, 0, this.pixels, 0, 0);
      c.clearRect(0, 0, w + 1, h + 1);
      if (reduced) return;
      const t = time;
      const rand = random(94);
      const count = this.ratio < 1 ? 37 : 84;
      for (let j = 0; j < count; j++) {
        const scale = 0.45 + rand() * 0.84, speed = rand() * 0.38 + 0.43;
        const x = (w * rand() + 22 * t * speed + 22 * Math.sin(j + t * speed * 0.63)) % (w + 65) - 28;
        const y = (h * 1.5 * rand() - t * speed * 28) % (h + 54);
        const py = (y + h + 54) % (h + 54) - 16;
        c.globalAlpha = clamp(0.47 + 0.31 * Math.sin(t * speed * 2 + j), 0, 1);
        if (j % 10 === 0 && x > w * 0.39) {
          c.save();
          c.translate(x, py);
          c.rotate(Math.sin(t * speed + j) * 1.7);
          c.scale(scale, Math.cos(j + speed * t) * 0.82);
          path(c, "M-10 0L-4 -3L8 -4L4 0L-8 3Z", j % 3 ? paper : "#f33216");
          c.restore();
        } else {
          star(c, x, py, 2.6 * scale, gold);
          if (j % 4 === 1) glow(c, x, py, 8 * scale, gold, 0.43);
        }
      }
      c.globalAlpha = 1;
      const ar = 1672 / 941;
      if (this.ratio >= 1 && this.ratio < 2.3) {
        const drawW = Math.max(w, h * ar), drawH = drawW / ar;
        const x = (w - drawW) * (this.ratio <= 1.2 ? 0.47 : this.ratio <= 1.5 ? 0.48 : 0.5) + drawW * 0.414;
        const y = (h - drawH) * (this.ratio >= 2 ? 0.22 : 0.38) + drawH * 0.638;
        const spark = Math.max(0, Math.cos(beat * TAU / 4)) ** 10;
        glow(c, x, y, h * 0.055, gold, 0.48 + 0.32 * spark);
        star(c, x, y, 1 + spark * h * 0.035, "#fffde1", 1.08);
      }
    }
    crossing(world, t, scheme, reduced) {
      const c = this.c, future = world.arrival, p = world.player, s = world.exchange;
      const guide = future || world.echo?.pose;
      if (!guide && !s) return;
      c.save();
      if (future) {
        const pose = {
          x: future.x,
          y: future.y,
          dir: -1,
          gait: 0,
          grounded: true,
          stretch: 0,
          vx: 0,
          vy: 0,
          dash: 0,
          idle: t
        };
        glow(c, pose.x, pose.y - 43, 87, cyan, 0.44);
        c.globalAlpha = 0.86;
        courier(c, pose, t, true);
        c.globalAlpha = 1;
        oval(c, pose.x, pose.y - 2, 29, 4, cyan);
      }
      if (guide && world.canSwap) {
        const x = guide.x, y = guide.y - 111 + Math.sin(t * 4) * 3;
        if (future) {
          c.save();
          c.lineWidth = 2;
          c.strokeStyle = "#affeebb0";
          c.setLineDash([4, 10]);
          c.lineDashOffset = -t * 38;
          c.beginPath();
          c.moveTo(p.x, p.y - 54);
          c.quadraticCurveTo(mix(x, p.x, 0.5), Math.min(y, p.y - 114) - 85, x, y);
          c.stroke();
          c.restore();
        }
        disc(c, x, y, 17, ink, cyan, 2);
        if (scheme === "touch") {
          c.save();
          c.translate(x, y);
          path(c, "M-9 -4H8L3 -9M9 4H-8L-3 9", void 0, cyan, 2.7);
          c.restore();
        } else label(c, scheme === "keys" ? "Q" : "B", x, y + 1, 18, cyan);
        star(c, x, y + 22, 5, cyan, 1.15);
      }
      if (s && !reduced) {
        const depth = 1 - s.age / 0.45;
        const a = s.from, b = s.to;
        for (let i = 0; i < s.items.length; i++) {
          const item = s.items[i];
          const progress = clamp((s.age - i % 6 * 0.017) / 0.32, 0, 1);
          if (progress >= 1) continue;
          const f = progress * progress * (3 - 2 * progress);
          const tx = mix(item.x, p.x, f), ty = mix(item.y, p.y - 44, f) - Math.sin(progress * Math.PI) * (28 + i % 3 * 18);
          c.globalAlpha = Math.min(1, (1 - progress) * 4);
          line2(c, tx, ty, mix(tx, item.x, 0.075), mix(ty, item.y, 0.076), gold, 2.8);
          glow(c, tx, ty, 26, gold, 0.6);
          disc(c, tx, ty, 8 - progress * 4, gold, ink, 1);
          star(c, tx, ty, 8, paper);
        }
        for (const v of [-1, 1]) {
          const color = v === 1 ? cyan : gold;
          const height = Math.min(119, Math.hypot(a.x - b.x, a.y - b.y) * 0.3);
          c.globalAlpha = depth * 0.88;
          c.beginPath();
          c.moveTo(a.x, a.y - 35);
          c.quadraticCurveTo(mix(a.x, b.x, 0.5), mix(a.y, b.y, 0.5) - 35 + v * height, b.x, b.y - 35);
          c.strokeStyle = color;
          c.lineWidth = 1 + depth * 4;
          c.stroke();
          for (let i = 0; i < 12; i++) {
            const f = (s.age * 3 + i / 12) % 1;
            const x = mix(a.x, b.x, f), y = mix(a.y, b.y, f) - 35 + v * height * 2 * f * (1 - f);
            star(c, x, y, (4 + i % 4) * depth, color);
          }
        }
      }
      c.restore();
    }
    stolenSecond(world, reduced) {
      const c = this.c;
      const left = world.stolen;
      const alpha = Math.min(1, 10 * (1 - left) + 0.14, left * 10);
      c.save();
      c.translate(world.player.x, world.player.y - 42);
      c.globalAlpha = alpha;
      const r = reduced ? 77 : 84 + 38 * (1 - alpha);
      if (!reduced) {
        glow(c, 0, 0, r * 1.75, "#3df9ef", 0.41);
        disc(c, 0, 0, r + 15, "#0417243c", "#93f8dba0", 1.2);
        c.save();
        c.rotate(-TAU * left);
        path(c, "M-4 0L0 -78L4 0Z", "#efffff96");
        c.restore();
      }
      c.beginPath();
      c.arc(0, 0, r, -TAU * 0.25, -TAU * 0.25 + left * TAU);
      c.strokeStyle = gold;
      c.lineWidth = 3.6;
      c.stroke();
      for (let i = 0; i < 60; i++) {
        const strong = i % 5 === 0;
        if (strong || !reduced)
          line2(c, 0, -r - 4, 0, -r - (strong ? 12 : 7), i / 60 < left ? paper : cyan, strong ? 2.6 : 1.2);
        c.rotate(TAU / 60);
      }
      c.restore();
    }
    draw(world, dt, time, opts, scheme, touch, beat) {
      if (!this.city) this.enter(world);
      const city = this.city, p = world.player;
      const reduced = opts.reduced, c = this.c, u = this.pixels * this.unit;
      this.camera(world, dt, reduced);
      this.fx.update(dt, world, reduced);
      const shake = this.fx.shake(reduced);
      const w = this.width, h = this.height;
      const x = Math.floor((this.viewX + shake.x) * u) / u;
      const off = Math.floor((this.margin + this.viewY + shake.y) * u) / u;
      if (world.freeze) {
        this.borrowed += dt;
        beat = this.lastBeat;
      } else this.lastBeat = beat;
      const t = reduced ? 0 : time - this.borrowed;
      c.setTransform(u, 0, 0, u, 0, 0);
      c.globalAlpha = 1;
      c.lineJoin = "round";
      c.lineCap = "butt";
      c.save();
      c.translate(0, off);
      city.backdrop(c, x, w, t, -off, h - off);
      c.save();
      c.translate(-x, 0);
      city.ground(c, world.platforms, x, w, t, h - off);
      city.props(c, x, w, t, world.checkpoint);
      if (world.checkpoint > 0) checkpointBloom(c, world.map.checkpoints[world.checkpoint], t);
      if (x + w > world.map.goal.x - 240) bigBell(c, world.map.goal, time, this.fx.chime);
      clockworks(c, world, x, w, t);
      if (world.freeze) {
        c.save();
        const fade = Math.min(1, 10 * (1 - world.stolen) + 0.13, world.stolen * 8);
        c.globalAlpha = fade * (reduced ? 0.23 : 0.52);
        box(c, x - 1, -off - 1, w + 2, h + 2, "#05233a");
        c.restore();
      }
      hazards(c, world, x, w, world.clock);
      prizes(c, world, x, w, t, reduced, beat);
      if (world.freeze) this.stolenSecond(world, reduced);
      this.fx.trails(c, t, world, reduced);
      let race;
      if (this.rival && opts.race && !world.helped) {
        const best = this.rival.trail.poseAt(world.seconds);
        if (best) {
          race = { pose: best, time: this.rival.time };
          const gap = Math.hypot(best.x - p.x, best.y - p.y);
          if (best.x > x - 130 && best.x < x + w + 130 && gap > 18) {
            c.save();
            c.globalAlpha = clamp((gap - 18) * 0.012, 0, 0.57);
            courier(c, best, t, "best");
            star(c, best.x, best.y - 97, 9, gold);
            c.restore();
          }
        }
      }
      this.crossing(world, t, scheme, reduced);
      const echo = world.echo;
      if (echo) {
        const a = clamp(0.68 + Math.sin(t * 6) * 0.075, 0, 1);
        c.globalAlpha = a;
        courier(c, echo.pose, t, true);
        c.globalAlpha = 1;
        glow(c, echo.pose.x, echo.pose.y - 32, 48, cyan, 0.18);
      }
      if (p.grounded) oval(c, p.x, p.y + 1, 24, 4, "#120f21ad");
      if (world.catchTime <= 0) {
        if (world.rewinding) glow(c, p.x, p.y - 42, 92, cyan, 0.75);
        else glow(c, p.x, p.y - 47, 68, "#ffcf78", 0.23);
        courier(c, p, reduced ? 0 : time, world.rewinding);
      }
      this.fx.paint(c, reduced);
      c.restore();
      city.foreground(c, x, w, t, -off, h - off);
      if (this.owlArrival > 0)
        pursuit(
          c,
          world.chase - x,
          -off,
          h - off,
          t,
          p.y,
          this.owlArrival,
          world.finished ? reduced ? 1 : 1 - this.fx.chime : 0
        );
      c.restore();
      const width = this.el.width, height = this.el.height, edge = Math.ceil(height / 5);
      if (!this.light) {
        const g = sheet(width, edge * 2);
        box(g, 0, 0, width, edge, ramp(g, 0, edge, ink + "44", "#00000000"));
        box(g, 0, edge, width, edge, ramp(g, edge, edge * 2, "#00000000", "#06131fb0"));
        this.light = g.canvas;
      }
      c.save();
      c.resetTransform();
      c.drawImage(this.light, 0, 0, width, edge, 0, 0, width, edge);
      c.drawImage(this.light, 0, edge, width, edge, 0, height - edge, width, edge);
      c.restore();
      if (world.rewinding) box(c, 0, 0, w, h, "#1b7ead50");
      if (this.fx.chroma > 0 && !reduced) {
        c.globalAlpha = this.fx.chroma;
        box(c, 0, 0, w, h, this.fx.color);
        c.globalAlpha = 1;
      }
      this.hud.draw(c, world, w, h, dt, beat, scheme, opts, this.unit, touch, race);
    }
  };

  // src/lines.ts
  var lines = {
    evening: [0, 1.735, "Owl", "Good evening, Meridian."],
    hour: [1.853, 2.11, "Owl", "It is eleven fifty-nine."],
    tax: [4.081, 3.83, "Owl", "Kindly surrender the last minute of your day."],
    taken: [8.029, 1.93, "Owl", "Minute collected."],
    excuse: [10.077, 1.08, "Owl", "Excuse me."],
    kit: [11.275, 2.588, "Nell", "Kit? Kit, it’s Nell."],
    last: [13.981, 2.02, "Nell", "I’m on the last train."],
    sunset: [16.119, 3.41, "Nell", "I’ve seen the sun go down a thousand times."],
    station: [19.647, 2.852, "Nell", "We haven’t left the station."],
    did: [22.617, 1.87, "Nell", "Oh, you did it!"],
    ring: [24.605, 3.94, "Nell", "Ring the five bells. They’ll bring us back."],
    sister: [28.663, 4.92, "Nell", "And Kit? I’m your sister."],
    night: [33.701, 4.5, "Nell", "Every midnight, the city takes a minute of your life."],
    tonight: [38.319, 3.59, "Nell", "Tonight, I need you to steal it back."],
    blue: [42.027, 4.12, "Nell", "See the blue one? That’s you, a little early."],
    trade: [46.265, 2.12, "Nell", "Trade places."],
    switch: [48.503, 3.35, "Nell", "Leave your shadow on the switch."],
    wind: [51.971, 2.4, "Nell", "You can always wind it back."],
    ear: [54.489, 3.88, "Nell", "Oh, Kit. One ear’s still crooked."],
    fix: [58.487, 3.715, "Nell", "I tried to fix it, but you wouldn’t let me."],
    listen: [62.32, 2.6, "Nell", "Listen. Inside those watches."],
    million: [65.038, 4.135, "Nell", "A million people, working an extra minute."],
    pram: [69.291, 3.58, "Nell", "I held the doors for a woman with a pram."],
    stole: [72.989, 4.28, "Nell", "Midnight struck, and they took the whole train."],
    box: [77.387, 2.3, "Nell", "Can you get to the signal box?"],
    track: [79.805, 4.015, "Nell", "Send your shadow down one track. I’ll take the other."],
    step: [83.938, 3.97, "Nell", "Kit! Try stepping on your shadow."],
    fall: [88.026, 2.75, "Nell", "Let your shadow take the fall."],
    drawer: [90.894, 1.84, "Nell", "Open the drawer."],
    wish: [92.852, 4.64, "Nell", "Could I have one more minute with my sister?"],
    granted: [97.61, 5.44, "Nell", "They’ve been granting your wish. Every single night."],
    goodbye: [103.168, 3.78, "Nell", "All this for one lousy goodbye."],
    come: [107.066, 4.33, "Nell", "Kit, I asked you to come with me."],
    withdraw: [111.514, 2.62, "Nell", "Tell that bird you take it back."],
    ago: [114.252, 4.8, "Nell", "One minute ago? I think we can manage that."],
    run: [119.17, 2.28, "Nell", "Go, Kit! Run!"],
    watch: [121.568, 3.16, "Nell", "It’s all in your watch."],
    crown: [124.846, 5.69, "Nell", "Turn the crown, and everyone gets their minute back, one by one."],
    break: [130.654, 5.11, "Nell", "Or break it, and give it all back at once."],
    write: [135.882, 1.82, "Nell", "You’ll write, won’t you?"],
    mayor: [137.82, 6.35, "Nell", "Look at the mayor! Only half his moustache went grey."],
    breakfast: [144.288, 3.86, "Nell", "We have time for breakfast, don’t we?"],
    stay: [148.266, 3.85, "Nell", "Stay a little longer, Kit. Just one minute."],
    hands: [152.234, 3.34, "Owl", "Please keep your hands inside your watch."],
    punctual: [155.692, 3.76, "Owl", "The last train is on time. As always."],
    denied: [159.57, 2.33, "Owl", "Request denied."],
    stop: [162.018, 1.99, "Owl", "Stop that thief!"],
    deadline: [164.126, 4.676, "Owl", "Withdrawals must be submitted one minute ago."]
  };

  // src/radio.ts
  var music = ["sky", "brass", "train", "glass", "midnight"];
  var duration = {
    overture: 48,
    sky: 72,
    brass: 64,
    train: 164 * 60 / 140,
    glass: 72,
    midnight: 64,
    morning: 48,
    radio: 168.92
  };
  function lead(buffer, key2) {
    return buffer.duration - duration[key2] > 0.02 ? 1105 / (key2 === "radio" ? 24e3 : 44100) : 0;
  }
  var mod = (t, span) => (t % span + span) % span;
  function beats(id2, seconds) {
    return id2 === "train" ? (seconds - 0.045) * 140 / 60 : seconds * 2;
  }
  function recordTravel(age, rate, initial, tau) {
    return age * rate + (tau ? (initial - rate) * tau * -Math.expm1(-age / tau) : 0);
  }
  var Radio = class {
    constructor(options) {
      this.options = options;
      this.loading = /* @__PURE__ */ new Map();
      this.records = /* @__PURE__ */ new Map();
      this.bad = /* @__PURE__ */ new Set();
      this.now = 0;
      this.startAt = 0;
      this.speed = 1;
      this.initial = 1;
      this.tau = 0;
      this.base = 0;
      this.under = false;
      this.frozen = false;
      this.hidden = false;
      this.turning = false;
      this.slowed = false;
      this.parked = false;
      this.hushed = false;
      this.lastMix = "";
    }
    get asleep() {
      return this.frozen || this.hidden;
    }
    connect(a, bus) {
      this.a = a;
      a.addEventListener("statechange", () => {
        if (a.state === "running") {
          this.resumeMusic();
          this.resumeLine();
        }
      });
      this.voice = a.createGain();
      this.voice.connect(bus);
      this.orchestra = a.createGain();
      this.filter = a.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 18400;
      this.filter.Q.value = -4;
      this.filter.connect(this.orchestra);
      this.orchestra.connect(bus);
      this.mix(true);
      void this.warm(this.cue || "overture").then(() => {
        this.resumeMusic();
        this.resumeLine();
      });
    }
    async load(id2) {
      if (this.records.has(id2) || this.bad.has(id2) || !this.a) return;
      const inflight = this.loading.get(id2);
      if (inflight) return inflight;
      const job = (async () => {
        try {
          const encoded = window.recordings?.[id2];
          if (!encoded || !this.a) return;
          const raw = atob(encoded);
          const bits = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) bits[i] = raw.charCodeAt(i);
          const buffer = await this.a.decodeAudioData(bits.buffer);
          this.records.set(id2, buffer);
          if (this.records.size > 3) {
            for (const key2 of this.records.keys()) {
              if (key2 !== "radio" && key2 !== this.cue && key2 !== id2) this.records.delete(key2);
            }
          }
        } catch {
          this.bad.add(id2);
        }
      })();
      this.loading.set(id2, job);
      await job;
      this.loading.delete(id2);
    }
    async warm(id2) {
      await Promise.all([this.load("radio"), this.load(id2)]);
    }
    get primed() {
      return !!this.tune && this.records.has("radio");
    }
    get speaking() {
      return this.said?.name;
    }
    get supported() {
      return !this.bad.size;
    }
    get audible() {
      return this.a?.state === "running" && !this.options.mute;
    }
    get position() {
      if (!this.tune) return this.now;
      const age = (this.a?.currentTime ?? this.startAt) - this.startAt;
      return this.base + recordTravel(age, this.speed, this.initial, this.tau);
    }
    get beat() {
      return beats(this.cue, this.position);
    }
    stop(handle, fade = 0.036) {
      const a = this.a;
      if (!handle || !a) return;
      const t = a.currentTime;
      const vol = handle.fade.gain;
      vol.cancelScheduledValues(t);
      vol.setValueAtTime(vol.value, t);
      vol.linearRampToValueAtTime(0, t + fade);
      try {
        handle.source.stop(t + fade + 5e-3);
      } catch {
      }
    }
    play(buffer, destination, offset, rate = 1, fadeIn = 0.015, span, loop = true, reel) {
      const a = this.a;
      const t = a.currentTime;
      const source = a.createBufferSource();
      const fade = a.createGain();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      source.loop = loop;
      if (reel) {
        const skip = lead(buffer, reel);
        offset += skip;
        if (loop) {
          source.loopStart = skip;
          source.loopEnd = Math.min(buffer.duration, skip + duration[reel]);
        }
      }
      source.connect(fade);
      fade.connect(destination);
      fade.gain.setValueAtTime(0, t);
      fade.gain.linearRampToValueAtTime(1, t + fadeIn);
      if (span !== void 0) source.start(t, offset, span);
      else source.start(t, offset);
      return { source, fade };
    }
    // Reverse only the few seconds the watch can reach. This keeps a rewind
    // cheap on phones and preserves the playhead across repeated short pulls.
    reverse(buffer, position) {
      const n = Math.floor(7 * buffer.sampleRate);
      const clip = this.a.createBuffer(buffer.numberOfChannels, n, buffer.sampleRate);
      const id2 = this.cue;
      const n0 = Math.round(lead(buffer, id2) * buffer.sampleRate);
      const count = Math.min(buffer.length - n0, Math.round(duration[id2] * buffer.sampleRate));
      const end = Math.floor(mod(position, count / buffer.sampleRate) * buffer.sampleRate);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const input = buffer.getChannelData(ch), output = clip.getChannelData(ch);
        let j = end;
        for (let i = 0; i < n; i++) {
          if (--j < 0) j = count - 1;
          output[i] = input[n0 + j];
        }
      }
      return clip;
    }
    resumeMusic(fade = 0.05) {
      const buffer = this.cue && this.records.get(this.cue);
      if (!buffer || !this.a || !this.filter || this.tune || this.parked || !this.cue || this.asleep || this.a.state !== "running")
        return;
      this.startAt = this.a.currentTime;
      this.base = this.now;
      this.tau = 0;
      this.speed = this.turning ? -1.96 : this.slowed ? 0.083 : 1;
      if (this.turning) {
        this.tune = this.play(this.reverse(buffer, this.base), this.filter, 0, -this.speed, 0.04);
      } else {
        const repeat = this.cue !== "morning";
        if (!repeat && this.now >= duration[this.cue]) return;
        this.tune = this.play(
          buffer,
          this.filter,
          mod(this.now, duration[this.cue]),
          this.speed,
          fade,
          void 0,
          repeat,
          this.cue
        );
      }
      this.mix(true);
    }
    score(id2, offset = 0, restart = false, fade = 0.32) {
      this.stopClock(false);
      if (!restart && this.cue === id2 && !this.parked) return;
      const same = id2 === this.cue;
      this.stop(this.tune, same ? 0.06 : fade);
      this.cue = id2;
      this.tune = void 0;
      this.parked = false;
      this.now = this.base = offset;
      this.turning = false;
      this.hushed = false;
      this.startAt = this.a?.currentTime ?? 0;
      if (this.records.has(id2)) this.resumeMusic(same ? 0.032 : Math.min(0.132, fade));
      else void this.load(id2).then(() => this.resumeMusic());
    }
    // Web Audio can play through a stalled frame. In an encounter the keys,
    // cards and echo share a fixed clock, so bring the record back to them.
    follow(at2) {
      if (!this.tune || !this.a || this.asleep || this.parked || this.turning || this.slowed) return;
      if (this.a.currentTime - this.startAt < 0.25 || Math.abs(this.position - at2) < 0.09) return;
      this.stop(this.tune, 0.048);
      this.tune = void 0;
      this.now = at2;
      this.resumeMusic(0.048);
    }
    hold() {
      if (this.parked) return;
      this.parked = true;
      this.now = this.position;
      this.stop(this.tune, 0.14);
      this.tune = void 0;
    }
    stopClock(on) {
      if (this.slowed === on) return;
      this.slowed = on;
      if (!this.turning && this.tune && this.a) {
        const age = this.a.currentTime - this.startAt;
        const speed = this.speed + (this.tau ? (this.initial - this.speed) * Math.exp(-age / this.tau) : 0);
        this.now = this.base = this.position;
        this.startAt = this.a.currentTime;
        this.initial = speed;
        this.tau = on ? 0.043 : 0.025;
        this.speed = on ? 0.083 : 1;
        const rate = this.tune.source.playbackRate;
        rate.cancelScheduledValues(this.startAt);
        rate.setTargetAtTime(this.speed, this.startAt, this.tau);
      }
      this.mix();
    }
    reverseTime(on) {
      if (on === this.turning || this.parked || !this.cue) return;
      this.turning = on;
      if (this.tune) {
        this.now = this.position;
        this.stop(this.tune, 0.085);
        this.tune = void 0;
        this.resumeMusic(0.064);
      }
    }
    resumeLine() {
      const s = this.said, buffer = this.records.get("radio");
      if (!s || s.handle || !this.voice || !buffer || this.under || this.hidden || this.a?.state !== "running")
        return;
      const [offset, duration2] = lines[s.name];
      if (s.elapsed >= duration2 - 0.02) return;
      s.handle = this.play(
        buffer,
        this.voice,
        lead(buffer, "radio") + offset + s.elapsed,
        1,
        8e-3,
        duration2 - s.elapsed,
        false
      );
    }
    say(name, elapsed = 0) {
      this.stop(this.said?.handle, 0.06);
      this.said = { name, elapsed };
      this.mix();
      if (this.records.has("radio")) this.resumeLine();
      else void this.load("radio").then(() => this.resumeLine());
    }
    clear() {
      this.stop(this.said?.handle);
      this.said = void 0;
      this.mix();
    }
    step(dt) {
      if (this.asleep) return;
      if (!this.parked && !this.tune && this.cue)
        this.now += dt * (this.turning ? -1.96 : this.slowed ? 0.083 : 1);
      if (this.said && !this.under) {
        this.said.elapsed += dt;
        if (this.said.elapsed > lines[this.said.name][1]) {
          this.said = void 0;
          this.mix();
        }
      }
    }
    menu(on, freeze = false) {
      if (on === this.under && this.frozen === freeze) return;
      this.under = on;
      this.frozen = freeze;
      this.transport();
    }
    visibility(hidden) {
      if (this.hidden === hidden) return;
      this.hidden = hidden;
      this.transport();
    }
    transport() {
      if (this.asleep && this.tune) {
        this.now = this.position;
        this.stop(this.tune, 0.135);
        this.tune = void 0;
      } else if (!this.asleep) this.resumeMusic(0.06);
      if (this.said) {
        if (this.hidden || this.under) {
          this.stop(this.said.handle);
          this.said.handle = void 0;
        } else this.resumeLine();
      }
      this.mix();
    }
    intimate(on) {
      this.hushed = on;
      this.mix();
    }
    mix(force = false) {
      if (!this.a || !this.orchestra || !this.voice || !this.filter) return;
      const state = [
        this.options.music,
        this.options.voices,
        !!this.said,
        this.under,
        this.turning,
        this.slowed,
        this.hushed
      ].join(":");
      if (!force && this.lastMix === state) return;
      this.lastMix = state;
      const t = this.a.currentTime, quiet = !!this.said && this.options.voices > 0;
      const announcing = !!this.said && this.cue === "overture" && lines[this.said.name][2] === "Owl";
      const gain = this.options.music ** 1.36 * (this.under ? 0.29 : this.slowed ? 0.37 : quiet ? announcing ? 0.84 : this.cue === "overture" ? 0.66 : 0.54 : this.hushed ? 0.7 : 1);
      this.orchestra.gain.setTargetAtTime(gain, t, force ? 0.011 : quiet ? 0.055 : 0.196);
      this.voice.gain.setTargetAtTime(this.options.voices ** 1.34, t, 0.024);
      this.filter.frequency.setTargetAtTime(
        this.under ? 1100 : this.slowed ? 1250 : this.turning ? 4600 : this.hushed ? 8900 : 18100,
        t,
        0.08
      );
    }
  };

  // src/sound.ts
  var Sound = class {
    constructor(settings2) {
      this.settings = settings2;
      this.toneBase = 420;
      this.lastTick = 0;
      this.lastBeat = -1;
      this.nextAir = 0;
      this.nextMachine = 0;
      this.nextGust = 0;
      this.behind = false;
      this.lastHover = -1;
      this.mood = -1;
      this.paused = false;
      this.disabled = false;
      this.hidden = false;
      this.radio = new Radio(settings2);
    }
    prime() {
      if (this.disabled || this.settings.mute || this.context) return;
      try {
        this.open();
      } catch {
        this.disabled = true;
      }
    }
    get blocked() {
      return !this.settings.mute && this.context?.state === "suspended";
    }
    unlock() {
      if (this.disabled || this.settings.mute) return;
      try {
        if (!this.context) this.open();
        if (this.context?.state === "suspended") this.context.resume().catch(() => {
        });
      } catch {
        this.disabled = true;
      }
    }
    open() {
      const a = this.context = new AudioContext({ latencyHint: "interactive" });
      const max = a.createDynamicsCompressor();
      max.threshold.value = -8;
      max.knee.value = 7;
      max.ratio.value = 6;
      max.release.value = 0.12;
      max.attack.value = 7e-3;
      max.connect(a.destination);
      this.output = a.createGain();
      this.output.gain.value = 0;
      this.output.connect(max);
      this.radio.connect(a, this.output);
      this.effects = a.createGain();
      this.effects.connect(this.output);
      this.city = a.createGain();
      this.city.gain.value = 0;
      this.city.connect(this.output);
      this.wind = a.createGain();
      this.wind.gain.value = 0;
      this.wind.connect(this.city);
      const n = this.noise = a.createBuffer(1, a.sampleRate * 3, a.sampleRate);
      const arr = n.getChannelData(0);
      for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
      for (let i = 0; i < 2; i++) {
        const wind = a.createBufferSource();
        wind.buffer = n;
        wind.loop = true;
        const f = a.createBiquadFilter();
        f.type = i ? "bandpass" : "lowpass";
        f.frequency.value = i ? 420 : 165;
        f.Q.value = i ? 1.6 : 0.65;
        const g = a.createGain();
        g.gain.value = i ? 0.36 : 0.86;
        wind.connect(f);
        f.connect(g);
        g.connect(this.wind);
        if (a.state === "running") wind.start(0, i);
        else {
          const start = () => {
            if (a.state !== "running") return;
            a.removeEventListener("statechange", start);
            wind.start(0, i);
          };
          a.addEventListener("statechange", start);
        }
        if (i) this.toneFilter = f;
      }
      this.mix();
    }
    screen(district, paused = false) {
      if (this.mood !== district) {
        this.nextMachine = (this.context?.currentTime || 0) + 1;
        this.nextGust = 0;
        this.behind = false;
        this.lastBeat = -1;
      }
      this.mood = district;
      this.paused = paused;
      this.toneBase = [420, 760, 3200, 850, 245][district] || 460;
      this.mix();
    }
    visibility(hidden) {
      this.hidden = hidden;
      this.radio.visibility(hidden);
      this.mix();
      if (!hidden) this.lastTick = 0;
    }
    mix() {
      this.radio.mix(true);
      if (!this.context || !this.output || !this.wind || !this.effects || !this.city) return;
      const t = this.context.currentTime;
      this.output.gain.setTargetAtTime(this.settings.mute || this.hidden ? 0 : 0.76, t, 0.02);
      this.effects.gain.setTargetAtTime(this.settings.volume ** 1.6, t, 0.015);
      this.city.gain.setTargetAtTime(this.settings.ambience ** 1.45 * (this.paused ? 0.18 : 1), t, 0.065);
      this.wind.gain.setTargetAtTime(this.mood === 2 ? 0.52 : 0.44, t, 0.22);
    }
    // Pass through the stereo field without changing the position of the
    // dialogue or the accessibility of any cue on a mono device.
    pan(from, to, length, delay = 0, bus = this.effects) {
      const a = this.context;
      if (!a?.createStereoPanner || !bus) return bus;
      const sweep = a.createStereoPanner();
      const when = a.currentTime + delay;
      sweep.pan.setValueAtTime(from, when);
      sweep.pan.linearRampToValueAtTime(to, when + length);
      sweep.connect(bus);
      return sweep;
    }
    ping(freq, length, vol, end = freq, delay = 0, kind = "sine", bus = this.effects) {
      const a = this.context;
      if (!a || !bus || a.state !== "running") return;
      const at2 = a.currentTime + delay;
      const voice = a.createOscillator(), gain = a.createGain();
      voice.type = kind;
      voice.frequency.setValueAtTime(freq, at2);
      voice.frequency.exponentialRampToValueAtTime(end, at2 + length);
      gain.gain.setValueAtTime(1e-4, at2);
      gain.gain.linearRampToValueAtTime(vol, at2 + 4e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, at2 + length);
      voice.connect(gain);
      gain.connect(bus);
      voice.start(at2);
      voice.stop(at2 + length + 8e-3);
    }
    hiss(start, end, length, vol, delay = 0, peak = 0.013, bus = this.effects) {
      const a = this.context;
      if (!a || !this.noise || !bus || a.state !== "running") return;
      const at2 = a.currentTime + delay;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), gain = a.createGain();
      s.buffer = this.noise;
      f.type = "bandpass";
      f.Q.value = 0.85;
      f.frequency.setValueAtTime(start, at2);
      f.frequency.exponentialRampToValueAtTime(end, at2 + length);
      gain.gain.setValueAtTime(1e-4, at2);
      gain.gain.linearRampToValueAtTime(vol, at2 + peak);
      gain.gain.exponentialRampToValueAtTime(1e-4, at2 + length);
      s.connect(f);
      f.connect(gain);
      gain.connect(bus);
      s.start(at2, Math.random());
      s.stop(at2 + length + 5e-3);
    }
    bell(f, length, vol) {
      for (const [ratio, loud, time] of [
        [1, 1, 1],
        [2.014, 0.51, 0.88],
        [2.71, 0.28, 0.4],
        [3.92, 0.22, 0.57],
        [5.23, 0.085, 0.34]
      ]) {
        this.ping(f * ratio, length * time, vol * loud, f * ratio * 0.999);
      }
      this.hiss(2100, 530, 0.1, vol * 0.85);
    }
    ui(kind) {
      if (!this.context || this.settings.mute || this.context.state !== "running") return;
      if (kind === "hover") {
        if (this.context.currentTime - this.lastHover < 0.065) return;
        this.lastHover = this.context.currentTime;
        this.ping(720, 0.058, 0.045, 510);
        this.hiss(3589, 1200, 0.05, 0.045);
      } else if (kind === "page") {
        this.hiss(1700, 5400, 0.31, 0.27, 0, 0.073);
        this.hiss(2e3, 810, 0.28, 0.22, 0.09, 0.057);
      } else {
        this.ping(kind === "select" ? 390 : 530, 0.09, 0.118, kind === "select" ? 595 : 210);
        this.hiss(440, 155, 0.125, 0.4);
        this.hiss(3180, 1200, 0.085, 0.18, 0.076);
      }
    }
    step(w) {
      const a = this.context;
      if (!a || !this.city || this.settings.mute || this.hidden || a.state !== "running" || w?.freeze) return;
      const t = a.currentTime;
      if (t < this.nextAir) return;
      this.nextAir = t + 0.048;
      const high = w ? clamp((460 - w.player.y) / 330, 0, 1) : 0;
      const speed = w ? clamp(Math.abs(w.player.vx) / 480, 0, 1) : 0;
      const focus = this.toneBase * (1 + 0.17 * Math.sin(t * 0.81) + 0.37 * high + 0.22 * speed);
      this.toneFilter?.frequency.setTargetAtTime(focus, t, 0.25);
      if (!w || this.paused || this.settings.ambience < 0.01 || w.finished) return;
      const reversed = w.rewinding;
      const pursuit2 = w.chaseArmed && !w.assist && Number.isFinite(w.chase);
      const pressure = pursuit2 ? clamp(1 - (w.player.x - w.chase) / 700, 0, 1) : 0;
      if (this.behind !== pursuit2) {
        this.behind = pursuit2;
        this.nextMachine = t;
      }
      const pair = Math.floor(this.radio.beat / 2);
      const downbeat = pair !== this.lastBeat;
      this.lastBeat = pair;
      if (reversed ? t - this.lastTick >= 0.164 : pursuit2 ? t - this.lastTick >= 0.58 - 0.31 * pressure : downbeat) {
        this.lastTick = t;
        const f = pair % 2 ? 1412 : 1742;
        this.ping(f, 0.048, 0.081, f * 0.78, 0, "sine", this.city);
        this.hiss(
          reversed ? 940 : 3700,
          reversed ? 5600 : 1480,
          0.058,
          0.18,
          0,
          reversed ? 0.045 : 0.014,
          this.city
        );
      }
      if (t >= this.nextGust) {
        this.nextGust = t + 5 + Math.random() * 5;
        this.hiss(116, 527, 1.78, 0.18 + 0.25 * high, 0, 0.76, this.city);
        this.hiss(820, 160, 1.4, 0.16, 0.48, 0.25, this.city);
      }
      if (t < this.nextMachine) return;
      if (pursuit2) {
        this.nextMachine = t + 1.23 - pressure * 0.46;
        this.hiss(725, 94, 0.64, 0.63 + pressure * 0.35, 0, 0.066, this.pan(-0.78, -0.48, 0.56, 0, this.city));
        this.hiss(2600, 220, 0.32, 0.21, 0.15, 0.014, this.city);
        this.ping(102, 0.46, 0.17, 38, 0.02, "triangle", this.city);
      } else if (this.mood === 1) {
        this.nextMachine = t + 3.1 + Math.random() * 1.2;
        this.hiss(582, 5200, 0.81, 0.16, 0, 0.22, this.city);
        this.hiss(610, 71, 0.68, 0.74, 0.67, 0.012, this.city);
        this.ping(109, 0.63, 0.19, 47, 0.677, "triangle", this.city);
        this.hiss(4100, 924, 0.64, 0.116, 0.79, 0.047, this.city);
      } else if (this.mood === 2) {
        const rider = w.platforms[w.player.on]?.kind === "train";
        this.nextMachine = t + 0.48 + Math.random() * 0.035;
        const proximity = rider ? 1 : 0.23;
        for (const delay of [0, 0.115]) {
          this.hiss(436, 106, 0.154, 0.38 * proximity, delay, 7e-3, this.city);
          this.hiss(2400, 670, 0.11, 0.2 * proximity, delay, 6e-3, this.city);
        }
      } else if (this.mood === 3) {
        this.nextMachine = t + 4.7 + Math.random() * 2.3;
        this.hiss(256, 670, 0.47, 0.23, 0, 0.1, this.city);
        this.hiss(291, 150, 0.18, 0.42, 0.33, 0.014, this.city);
        for (let i = 0; i < 4; i++) this.hiss(3680, 925, 0.18, 0.105, 0.53 + i * 0.094, 0.04, this.city);
      } else if (this.mood === 4) {
        this.nextMachine = t + 2;
        this.hiss(1860, 166, 0.52, 0.24, 0, 0.021, this.city);
        this.hiss(150, 69, 1, 0.57, 0.06, 0.038, this.city);
      } else {
        this.nextMachine = t + 6.4;
        this.hiss(123, 730, 1.5, 0.186, 0, 0.266, this.city);
      }
    }
    // Short, non-musical sounds on scene cuts. These live on the effects
    // channel so a player can listen to the broadcast on its own.
    film(kind) {
      if (!this.context || this.settings.mute || this.hidden || this.context.state !== "running") return;
      switch (kind) {
        case "air":
          this.hiss(4810, 445, 0.26, 0.23, 0, 7e-3);
          this.hiss(180, 3200, 0.45, 0.12, 0, 0.075);
          this.ping(810, 0.15, 0.028, 803);
          break;
        case "call":
          this.hiss(3700, 213, 0.079, 0.32);
          this.ping(1795, 0.26, 0.046, 1340);
          this.ping(1021, 0.24, 0.035, 730, 0.068);
          this.hiss(615, 3110, 0.11, 0.19, 0.22);
          break;
        case "brake":
          this.hiss(2700, 437, 0.98, 0.25, 0, 0.176, this.pan(0.63, -0.31, 0.83));
          this.hiss(118, 68, 1.25, 0.5, 0, 0.18);
          this.ping(2590, 0.91, 0.018, 1182, 0.13);
          break;
        case "punch":
          this.hiss(4230, 240, 0.157, 0.46);
          this.hiss(497, 68, 0.32, 0.78, 0, 0.015);
          this.ping(123, 0.33, 0.156, 40, 0.022, "triangle");
          this.hiss(3400, 745, 0.116, 0.31, 0.181, 4e-3);
          break;
        case "paper":
          this.ui("page");
          break;
        case "whistle":
          this.hiss(181, 2671, 0.88, 0.23, 0, 0.32);
          this.ping(721, 0.72, 0.05, 640, 0.14, "triangle");
          this.ping(981, 0.71, 0.029, 841, 0.14);
          break;
        case "drawer":
          this.hiss(812, 144, 0.33, 0.39);
          this.hiss(320, 1671, 0.49, 0.19, 0.25, 0.16);
          this.hiss(804, 109, 0.16, 0.59, 0.72, 7e-3);
          this.ping(168, 0.19, 0.089, 52, 0.72, "triangle");
          break;
        case "flight":
          this.hiss(345, 6210, 0.25, 0.21, 0, 0.12, this.pan(-0.78, 0.17, 0.22));
          this.hiss(3720, 790, 0.19, 0.2, 0.16, 0.065, this.pan(0.17, 0.61, 0.19, 0.16));
          break;
        case "chime":
          this.bell(535, 0.91, 0.025);
          break;
      }
    }
    cue(kind, count = 0) {
      if (kind === "reverse" || kind === "forward") {
        this.radio.reverseTime(kind === "reverse");
        return;
      }
      if (!this.context || this.settings.mute || this.hidden) return;
      switch (kind) {
        case "tick":
          this.dial();
          break;
        case "gear":
          this.dial(true);
          this.hiss(312, 111, 0.154, 0.27);
          break;
        case "flip":
          this.action("swap");
          break;
        case "collect":
          this.action("second", count % 8);
          break;
        case "stamp":
          this.action("unlock");
          break;
        case "train":
          this.hiss(216, 3255, 0.46, 0.47, 0, 0.12, this.pan(-0.71, 0.34, 0.435));
          this.hiss(2760, 320, 0.5, 0.23, 0.12, 0.038);
          this.ping(471, 0.5, 0.081, 455, 0.03, "triangle");
          this.ping(688, 0.5, 0.046, 680, 0.03, "triangle");
          break;
        case "punch":
        case "copy": {
          const ghost = kind === "copy";
          const b = this.pan(ghost ? -0.51 : 0.16, ghost ? -0.35 : 0.41, 0.17);
          this.hiss(ghost ? 3900 : 2200, 158, 0.13, ghost ? 0.35 : 0.61, 0, 9e-3, b);
          this.hiss(1025, 276, 0.08, ghost ? 0.19 : 0.27, 0.045, 9e-3, b);
          this.ping(ghost ? 484 : 277, 0.125, 0.133, ghost ? 240 : 81, 3e-3, "triangle", b);
          this.ping(ghost ? 1512 : 941, 0.22, 0.063, ghost ? 1432 : 927, 0.024, "sine", b);
          break;
        }
        case "unison":
          this.ping(1180, 0.31, 0.107, 1176, 0.019);
          this.ping(2389, 0.18, 0.057, 2373, 0.019);
          this.hiss(4270, 2320, 0.18, 0.151, 0.027, 0.032);
          break;
        case "knock":
        case "reply": {
          const reply = kind === "reply";
          this.hiss(reply ? 2230 : 1490, 200, 0.081, 0.57, 0, 4e-3);
          for (const [r, g] of [
            [1, 0.21],
            [1.72, 0.098],
            [2.73, 0.06]
          ]) {
            const f = (reply ? 341 : 254) * r;
            this.ping(f, 0.14, g, f * 0.68, 0, "triangle");
            this.ping(f, 0.15, g * 0.14, f * 0.75, 0.084, "triangle");
          }
          break;
        }
        case "back":
          this.hiss(5700, 235, 0.48, 0.41);
          this.ping(920, 0.52, 0.112, 128, 0, "triangle");
          break;
        case "complete":
          this.action("bell");
          this.hiss(158, 5389, 0.94, 0.3, 0.21, 0.41);
          break;
        case "hit":
        case "catch":
          this.action("die");
          break;
        case "clink":
          this.action("clink");
          break;
        case "warning":
          this.hiss(2640, 171, 0.52, 0.34, 0, 0.124);
          this.ping(182, 0.51, 0.119, 49, 0.02, "triangle");
          break;
      }
    }
    action(kind, value = 1) {
      this.event({ kind, value, x: 0, y: 0 });
    }
    dial(heavy = false) {
      if (!this.context || this.settings.mute || this.hidden) return;
      this.hiss(heavy ? 2e3 : 4800, heavy ? 180 : 1120, heavy ? 0.122 : 0.065, heavy ? 0.38 : 0.22);
      this.ping(heavy ? 390 : 1170, heavy ? 0.113 : 0.055, heavy ? 0.133 : 0.072, heavy ? 85 : 810);
    }
    event(e) {
      if (e.kind === "stopped") this.radio.stopClock(true);
      if (e.kind === "restore") this.radio.stopClock(false);
      if (e.kind === "rewind") this.radio.reverseTime(true);
      else if (e.kind === "release" || e.kind === "respawn" || e.kind === "bell") this.radio.reverseTime(false);
      if (!this.context || this.settings.mute || this.hidden) return;
      switch (e.kind) {
        case "run":
          this.hiss(310 + Math.random() * 150, 130, 0.099, 0.21);
          this.ping(138, 0.075, 0.044, 70);
          break;
        case "jump":
          this.hiss(440, 2400, 0.23, 0.224);
          this.ping(145, 0.16, 0.076, 400);
          break;
        case "land":
          this.hiss(620, 125, 0.17, 0.31);
          this.ping(156, 0.124, clamp(e.value / 5700, 0.04, 0.16), 62);
          break;
        case "dash":
          this.hiss(
            750,
            6100,
            0.21,
            0.35,
            0,
            0.048,
            this.pan(-0.46 * Math.sign(e.value), 0.45 * Math.sign(e.value), 0.154)
          );
          this.hiss(1135, 110, 0.32, 0.5, 0.035);
          this.ping(255, 0.17, 0.1, 44, 0, "triangle");
          break;
        case "stopped":
          this.hiss(6060, 130, 0.22, 0.27);
          this.ping(281, 0.21, 0.109, 81, 0, "triangle");
          this.bell(1724, 0.98, 0.047);
          this.ping(80, 0.8, 0.158, 42);
          break;
        case "restore":
          this.hiss(150, 4800, 0.14, 0.3, 0, 0.04);
          this.bell(918, 0.45, 0.058);
          break;
        case "ready":
          this.hiss(3020, 670, 0.119, 0.14, 0.074);
          this.bell(1571, 0.39, 0.048);
          break;
        case "snatch":
          if (e.value === 1) this.hiss(4800, 864, 0.27, 0.22, 0.024);
          break;
        case "swap":
          this.hiss(270, 4100, 0.16, 0.4, 0, 0.075, this.pan(-0.84, 0.72, 0.16));
          this.hiss(3500, 180, 0.29, 0.33, 0.089, 0.012, this.pan(0.78, -0.83, 0.22, 0.089));
          this.ping(314, 0.17, 0.12, 1130, 0, "triangle");
          this.ping(1160, 0.27, 0.098, 212, 0.072);
          this.bell(868, 0.58, 0.049);
          break;
        case "counter":
          this.hiss(1090, 6950, 0.27, 0.24, 0.04, 0.025);
          this.ping(532, 0.19, 0.122, 1682);
          break;
        case "echo":
          this.hiss(570, 4306, 0.37, 0.17, 0, 0.1, this.pan(0.31, -0.72, 0.24));
          this.ping(1374, 0.5, 0.055, 580);
          this.ping(567, 0.56, 0.09, 882);
          break;
        case "rewind":
          this.hiss(5400, 178, 0.48, 0.39);
          this.ping(990, 0.61, 0.09, 139, 0, "triangle");
          break;
        case "release":
          this.hiss(135, 2700, 0.27, 0.29, 0, 0.035);
          this.ping(110, 0.2, 0.08, 602);
          break;
        case "step":
          this.bell(877, 0.31, 0.056);
          break;
        case "plate":
          this.hiss(710, 225, 0.13, 0.27);
          this.ping(193, 0.176, 0.1, 60);
          break;
        case "unlock":
          this.hiss(1400, 320, 0.34, 0.4);
          this.bell(670, 0.76, 0.094);
          break;
        case "spring":
          this.ping(96, 0.31, 0.19, 790, 0, "triangle");
          this.hiss(220, 2950, 0.41, 0.33);
          break;
        case "die":
          this.hiss(2200, 98, 0.5, 0.46);
          this.ping(350, 0.4, 0.104, 48, 0, "triangle");
          break;
        case "respawn":
          this.hiss(300, 4400, 0.32, 0.2, 0, 0.1);
          this.bell(436, 0.58, 0.074);
          break;
        case "second":
          this.bell(1050 + clamp(e.value, 1, 9) * 66, 0.32, 0.058);
          break;
        case "letter":
          this.bell(1336, 1.18, 0.084);
          this.ui("page");
          break;
        case "check":
          this.ping(332, 0.25, 0.06, 311);
          this.bell(781, 1.5, 0.095);
          break;
        case "break":
        case "core":
          this.hiss(4150, 122, 0.65, 0.43);
          this.ping(147, 0.36, 0.18, 47, 0, "triangle");
          for (let j = 0; j < 9; j++)
            this.ping(1480 + Math.random() * 1700, 0.31, 0.04, 721 + Math.random() * 2200, j * 0.035);
          if (e.kind === "core") this.bell(148, 1.6, 0.18);
          break;
        case "clink":
          this.hiss(250, 178, 0.25, 0.36);
          this.ping(174, 0.2, 0.09, 75);
          break;
        case "drop":
          this.hiss(1700, 377, 0.17, 0.2);
          this.hiss(1174, 740, 0.13, 0.121, 0.12);
          break;
        case "bell":
          this.bell(219, 3.5, 0.24);
          this.bell(110, 3.8, 0.106);
          this.hiss(415, 2750, 1.9, 0.137, 0.17, 0.24);
          break;
      }
    }
  };

  // src/director.ts
  var films = [
    {
      score: "overture",
      duration: 19.85,
      sounds: [
        [0, "air"],
        [7.72, "call"],
        [12.67, "brake"],
        [18.49, "air"],
        [19.78, "punch"]
      ],
      cues: [
        [0.08, "evening"],
        [1.89, "hour"],
        [4.01, "tax"],
        [7.97, "kit"],
        [10.59, "last"],
        [12.62, "sunset"],
        [16.04, "station"],
        [18.66, "taken"]
      ],
      shots: [
        [0, "broadcast", 0.5, 0.36],
        [4, "broadcast", 0.5, 0.28, 1.39],
        [7.96, "post", 0.53, 0.45],
        [10.5, "linecall", 0.44, 0.42],
        [12.65, "line", 0.48, 0.52],
        [15.96, "linecall", 0.44, 0.39, 1.35],
        [18.52, "broadcast", 0.5, 0.3, 1.2]
      ]
    },
    {
      score: "brass",
      duration: 15.96,
      sounds: [
        [3.96, "paper"],
        [8.02, "punch"],
        [10.77, "whistle"],
        [15.58, "punch"]
      ],
      cues: [
        [0.23, "ear"],
        [4.28, "fix"],
        [8.24, "listen"],
        [11, "million"]
      ],
      shots: [
        [0, "kitchen", 0.5, 0.5],
        [4.1, "kitchen", 0.5, 0.59, 1.34],
        [8, "press", 0.57, 0.52],
        [11, "press", 0.705, 0.57, 1.36]
      ]
    },
    {
      score: "train",
      duration: 15.43,
      sounds: [
        [3.85, "brake"],
        [8.12, "call"],
        [14.96, "drawer"]
      ],
      cues: [
        [0.13, "pram"],
        [3.95, "stole"],
        [8.34, "box"],
        [10.85, "track"]
      ],
      shots: [
        [0, "platform", 0.636, 0.46],
        [3.93, "line", 0.58, 0.48],
        [8.15, "platform", 0.73, 0.46, 1.31],
        [10.84, "linecall", 0.44, 0.44]
      ]
    },
    {
      score: "glass",
      duration: 8,
      sounds: [
        [0.63, "drawer"],
        [3.88, "paper"]
      ],
      cues: [[2.16, "drawer"]],
      shots: [
        [0, "files", 0.5, 0.42],
        [2.06, "files", 0.69, 0.53, 1.51],
        [4.12, "kitchen", 0.5, 0.49]
      ]
    },
    {
      score: "midnight",
      duration: 19.74,
      sounds: [
        [0, "brake"],
        [7.18, "air"],
        [9.51, "punch"],
        [14.54, "flight"]
      ],
      cues: [
        [0, "come"],
        [4.47, "withdraw"],
        [7.34, "denied"],
        [9.75, "deadline"],
        [14.63, "ago"]
      ],
      shots: [
        [0, "platform", 0.652, 0.448],
        [4.41, "linecall", 0.44, 0.4],
        [7.24, "vault", 0.5, 0.36],
        [9.62, "vault", 0.5, 0.286, 1.48],
        [14.58, "post", 0.51, 0.46]
      ]
    },
    { score: "midnight", duration: 2.4, cues: [], shots: [[0, "vault", 0.5, 0.328]] }
  ];
  var stolen = {
    score: "overture",
    duration: 12,
    sounds: [
      [2.5, "chime"],
      [3, "chime"],
      [3.5, "chime"],
      [4, "chime"],
      [4.5, "chime"],
      [5.88, "paper"],
      [11, "flight"],
      [11.59, "flight"]
    ],
    cues: [
      [0, "did"],
      [1.91, "ring"],
      [6.08, "sister"]
    ],
    shots: [
      [0, "linecall", 0.44, 0.43],
      [1.85, "quay", 0.52, 0.48],
      [5.86, "post", 0.55, 0.423],
      [8.18, "linecall", 0.442, 0.39, 1.25],
      [10.92, "line", 0.53, 0.51]
    ]
  };
  var restored = {
    score: "glass",
    duration: 15.153,
    sounds: [
      [0, "paper"],
      [2.75, "punch"],
      [5.01, "punch"],
      [10.76, "paper"]
    ],
    cues: [
      [0.18, "wish"],
      [5.14, "granted"],
      [10.93, "goodbye"]
    ],
    shots: [
      [0, "files", 0.44, 0.414],
      [5.06, "press", 0.54, 0.51],
      [10.81, "kitchen", 0.5, 0.49]
    ]
  };
  var chapterNames = [
    "A letter for Kit",
    "The night shift",
    "Tickets, please",
    "Lost property",
    "Request denied",
    "The last hand"
  ];
  var firstArt = films.map((f) => f.shots[0][1]);
  var openingScore = films.map((f) => f.score);
  var location = (chapter3, phase = "film") => ({
    chapter: chapter3,
    phase,
    stage: 0,
    faults: 0,
    helped: false
  });
  var Director = class {
    constructor(mark, sound, solo = false, toTitle = false) {
      this.sound = sound;
      this.solo = solo;
      this.toTitle = toTitle;
      this.phase = "film";
      this.elapsed = 0;
      this.age = 0;
      this.lever = 0;
      this.holding = false;
      this.finished = false;
      this.changed = false;
      this.next = 0;
      this.soundIndex = 0;
      this.timer = 0;
      this.strike = 0;
      this.lastStage = 0;
      this.lastFaults = 0;
      this.postponed = 0;
      this.downbeat = 0;
      this.marked = false;
      this.chapter = mark.chapter;
      this.sound.radio.clear();
      const f = films[mark.chapter];
      const next = mark.chapter === 0 ? stolen : mark.chapter === 3 ? restored : null;
      const needed = new Set([...f.shots, ...next?.shots || []].map((s) => s[1]));
      for (const asset of needed) picture(asset);
      if (isAttraction(this.chapter))
        picture(["quay", "press", "line", "archive", "vault", "engine"][this.chapter]);
      this.cut(mark.phase, mark);
    }
    get film() {
      return this.phase === "release" ? stolen : this.phase === "memory" ? restored : films[this.chapter];
    }
    get shot() {
      const list = this.film.shots;
      let i = list.length - 1;
      while (i > 0 && list[i][0] > this.elapsed) --i;
      return list[i];
    }
    get title() {
      return this.phase === "encounter" && this.act ? attractions[this.act.id] : chapterNames[this.chapter];
    }
    get stage() {
      switch (this.act?.id) {
        case 1:
          return this.act.recording ? 0 : 1;
        case 2:
        case 3:
          return this.act.stage;
        case 5:
          return this.act.chapter;
        default:
          return 0;
      }
    }
    get mark() {
      return {
        chapter: this.chapter,
        phase: this.phase === "encounter" ? "encounter" : this.phase === "memory" ? "memory" : "film",
        stage: this.stage,
        punches: this.act?.id === 1 && !this.act.recording ? this.act.save() : void 0,
        faults: this.act?.faults || 0,
        helped: this.act?.helped || false
      };
    }
    get earned() {
      if (!this.marked || !this.act?.done) return 0;
      if (this.act.id === 1 && this.act.score !== this.act.total) return 0;
      return !this.act.faults && !this.act.helped ? 2 : 1;
    }
    get caption() {
      if (this.chapter === 3 && this.phase === "film" && this.elapsed > 4.21)
        return "Two knocks, a pause, one knock. That was our front door.";
      if (this.chapter === 5 && this.phase === "film") return "The owl still has sixty seconds. Take them all.";
      return "";
    }
    cut(phase, mark) {
      this.changed = true;
      this.phase = phase;
      this.soundIndex = this.next = this.elapsed = this.timer = this.strike = 0;
      const radio = this.sound.radio;
      if (phase !== "wind") radio.clear();
      switch (phase) {
        case "film":
          radio.score(this.film.score, 0, true, 0.23);
          break;
        case "wind":
          radio.hold();
          this.sound.cue("gear");
          break;
        case "release":
          radio.score("overture", 20, true, 0.065);
          this.sound.action("release");
          break;
        case "encounter":
          if (!isAttraction(this.chapter)) {
            this.finished = true;
            return;
          }
          this.act = encounter(this.chapter, mark?.stage, this.solo);
          if (this.act.id === 1 && mark?.stage && mark.punches) this.act.resume(mark.punches);
          this.act.faults = mark?.faults || 0;
          this.act.helped = mark?.helped || false;
          this.lastStage = this.stage;
          this.lastFaults = this.act.faults;
          if (this.chapter === 0) {
            if (mark || Math.abs(radio.position - 32) > 0.086) radio.score("overture", 32, true, 0.15);
          } else if (this.chapter === 1) {
            this.downbeat = this.solo ? 0 : this.stage ? 26 : 16;
            if (mark || Math.abs(radio.position - this.downbeat) > 0.09)
              radio.score("brass", this.downbeat, true, 0.16);
          } else if (this.chapter === 5) {
            radio.score("midnight", 0, true, 0.15);
          } else {
            this.downbeat = this.chapter === 3 ? 8 : 15.42857;
            if (mark || Math.abs(radio.position - this.downbeat) > 0.09)
              radio.score(music[this.chapter], this.downbeat, true, 0.13);
            radio.intimate(true);
          }
          break;
        case "memory":
          radio.score("glass", 17.98, true, 0.23);
          break;
      }
    }
    skipFilm() {
      if (this.phase === "encounter") return;
      this.sound.radio.clear();
      if (this.phase !== "memory" && isAttraction(this.chapter))
        this.cut("encounter", location(this.chapter, "encounter"));
      else this.finished = true;
    }
    turn(fraction) {
      if (this.phase === "wind") this.lever = clamp(this.lever + fraction, 0, 1);
    }
    spin(k, dt) {
      const pull = k.echoDown || k.jumpDown || k.echo || k.jump || k.swap || k.dash;
      if (pull !== this.holding && pull) this.sound.cue("gear");
      this.holding = pull;
      this.lever = clamp(this.lever + dt * (pull ? 1.065 : -0.51), 0, 1);
      if (Math.floor(this.lever * 17) > this.strike) {
        this.strike = Math.floor(this.lever * 17);
        this.sound.dial(this.strike % 5 === 0);
      } else this.strike = Math.floor(this.lever * 17);
      if (this.lever >= 0.999) this.cut("release");
    }
    update(dt, sample, assist) {
      if (this.finished) return;
      this.age += dt;
      this.elapsed += dt;
      const a = this.act;
      if (this.phase === "encounter" && a) {
        if (a.id !== 0) this.sound.radio.follow(this.downbeat + this.elapsed);
        a.assist = assist;
        this.timer += dt;
        while (this.timer >= STEP) {
          a.tick(sample());
          this.timer -= STEP;
        }
        for (const s of a.signals) {
          const n = a.id === 0 ? a.seals : a.id === 5 ? a.collected : 0;
          this.sound.cue(s, n);
          if (a.id === 0 && s === "flip" && a.seals > 0 && !this.postponed) {
            this.sound.radio.say("excuse");
            this.postponed = 1;
          }
        }
        a.signals.length = 0;
        if (a.id === 0 && a.distance >= 15.9 && this.postponed < 2) {
          this.sound.radio.score("sky", 0, true, 0.175);
          this.postponed = 2;
        }
        if (a.done && !this.marked) {
          this.marked = true;
          this.changed = true;
        }
        if (this.stage !== this.lastStage || a.faults !== this.lastFaults) {
          this.changed = true;
          this.lastStage = this.stage;
          this.lastFaults = a.faults;
        }
        if (a.done > (a.id === 1 && a.encore ? 2.9 : 1.62)) {
          if (a.id === 3 && !this.solo) this.cut("memory");
          else this.finished = true;
        }
        return;
      }
      const k = sample();
      if (this.phase === "wind") {
        this.spin(k, dt);
        return;
      }
      const f = this.film;
      const noise = f.sounds;
      while (noise && this.soundIndex < noise.length && noise[this.soundIndex][0] <= this.elapsed) {
        this.sound.film(noise[this.soundIndex++][1]);
      }
      while (this.next < f.cues.length && f.cues[this.next][0] <= this.elapsed) {
        const [at2, line3] = f.cues[this.next++];
        this.sound.radio.say(line3, this.elapsed - at2);
      }
      if (this.elapsed >= f.duration) {
        if (this.chapter === 0 && this.phase === "film") this.cut("wind");
        else if (isAttraction(this.chapter) && this.phase !== "memory") this.cut("encounter");
        else this.finished = true;
      }
    }
  };

  // src/storage.ts
  var saveKey = "minute-thief.progress.v1";
  var optionsKey = "minute-thief.preferences.v1";
  function fresh() {
    return {
      current: 0,
      unlocked: 0,
      begun: false,
      opened: false,
      endings: [],
      choice: false,
      scene: null,
      shiftBest: 0,
      duetBest: 0,
      stamps: Array.from({ length: 6 }, () => 0),
      runs: districts.map(() => null),
      archive: districts.map(() => []),
      best: districts.map(() => 0),
      trails: districts.map(() => ""),
      medals: districts.map(() => []),
      done: districts.map(() => false)
    };
  }
  var safeNumber = (a, max) => typeof a === "number" && Number.isFinite(a) ? clamp(a, 0, max) : 0;
  var array = (a, max) => Array.isArray(a) ? Array.from(new Set(a.filter((v) => Number.isInteger(v) && v >= 0 && v < max))) : [];
  var chapter2 = (v) => Math.floor(safeNumber(v, districts.length - 1));
  function read(key2) {
    try {
      const value = JSON.parse(localStorage.getItem(key2) || "null");
      if (value && typeof value === "object") return value;
    } catch {
    }
    return {};
  }
  function load() {
    const obj = read(saveKey);
    const data = fresh();
    data.unlocked = chapter2(obj.unlocked);
    data.current = Math.min(data.unlocked, chapter2(obj.current));
    data.begun = !!obj.begun;
    data.opened = !!obj.opened;
    data.endings = ["share", "smash"].filter(
      (e) => Array.isArray(obj.endings) && obj.endings.includes(e)
    );
    data.choice = !!obj.choice && data.unlocked === districts.length - 1;
    data.stamps = data.stamps.map((_, i) => Math.floor(safeNumber(obj.stamps?.[i], 2)));
    data.shiftBest = Math.floor(safeNumber(obj.shiftBest, 60));
    data.duetBest = Math.floor(safeNumber(obj.duetBest, Math.floor(data.shiftBest / 2)));
    const s = obj.scene;
    if (s && Number.isInteger(s.chapter) && s.chapter >= 0 && (s.chapter <= data.unlocked || s.chapter === 5 && obj.done?.[4])) {
      const phase = s.phase === "encounter" && isAttraction(s.chapter) ? "encounter" : s.phase === "memory" && s.chapter === 3 ? "memory" : "film";
      data.scene = {
        chapter: s.chapter,
        phase,
        stage: Math.floor(safeNumber(s.stage, 2)),
        punches: s.chapter === 1 && phase === "encounter" && Array.isArray(s.punches) ? array(s.punches, 4804) : void 0,
        faults: Math.floor(safeNumber(s.faults, 999999)),
        helped: !!s.helped
      };
    }
    districts.forEach((d, i) => {
      data.best[i] = safeNumber(obj.best?.[i], 999999);
      data.trails[i] = safeTrail(obj.trails?.[i]);
      data.medals[i] = array(obj.medals?.[i], d.count);
      data.archive[i] = array(obj.archive?.[i], 3);
      data.done[i] = !!obj.done?.[i];
      const r = obj.runs?.[i];
      if (r && typeof r === "object") {
        data.runs[i] = {
          checkpoint: Math.floor(safeNumber(r.checkpoint, d.checkpoints.length - 1)),
          coins: array(r.coins, d.count),
          charge: r.charge === void 0 ? void 0 : Math.floor(safeNumber(r.charge, PRICE)),
          birds: array(r.birds, 3),
          tries: Math.floor(safeNumber(r.tries, 999999)),
          seconds: safeNumber(r.seconds, 999999),
          helped: !!r.helped,
          trail: safeTrail(r.trail)
        };
      }
    });
    return data;
  }
  function defaults() {
    const s = read(optionsKey);
    return {
      mute: !!s.mute,
      music: s.music === void 0 ? 0.8 : safeNumber(s.music, 1),
      voices: s.voices === void 0 ? 0.95 : safeNumber(s.voices, 1),
      subtitles: s.subtitles !== false,
      volume: s.volume === void 0 ? 0.74 : safeNumber(s.volume, 1),
      ambience: s.ambience === void 0 ? 0.48 : safeNumber(s.ambience, 1),
      reduced: typeof s.reduced === "boolean" ? s.reduced : !!globalThis.matchMedia?.("(prefers-reduced-motion:reduce)").matches,
      assist: !!s.assist,
      hints: s.hints !== false,
      timer: !!s.timer,
      race: !!s.race
    };
  }
  var Notebook = class {
    constructor() {
      this.data = load();
      this.options = defaults();
      this.persistent = true;
    }
    saveOptions() {
      try {
        localStorage.setItem(optionsKey, JSON.stringify(this.options));
      } catch {
        this.persistent = false;
      }
    }
    persist() {
      try {
        localStorage.setItem(saveKey, JSON.stringify(this.data));
      } catch {
        try {
          const slim = JSON.stringify(
            this.data,
            (key2, value) => key2 === "trails" || key2 === "trail" ? void 0 : value
          );
          localStorage.setItem(saveKey, slim);
        } catch {
          this.persistent = false;
        }
      }
    }
    rival(i) {
      const s = this.data.trails[i];
      if (this.data.best[i] > 0 && s.length > 8) return { trail: new Trail(s), time: this.data.best[i] };
    }
    get hasRaces() {
      return this.data.trails.some((s) => s.length > 8);
    }
    get birdCount() {
      return this.data.archive.reduce((n, b) => n + b.length, 0);
    }
    get tickCount() {
      return this.data.medals.reduce((n, b) => n + b.length, 0);
    }
    scene(mark) {
      this.data.begun = true;
      if (!mark.chapter && mark.phase === "film") this.data.opened = true;
      this.data.current = Math.min(mark.chapter, 4);
      this.data.choice = false;
      this.data.scene = mark;
      this.persist();
    }
    finishShift(points, duets) {
      if (points > this.data.shiftBest || duets > this.data.duetBest) {
        this.data.shiftBest = Math.max(this.data.shiftBest, points);
        this.data.duetBest = Math.max(this.data.duetBest, duets);
        this.persist();
      }
    }
    stamp(id2, quality) {
      if (quality > this.data.stamps[id2]) {
        this.data.stamps[id2] = quality;
        this.persist();
      }
    }
    record(w) {
      if (w.finished) return;
      const i = w.map.id, d = this.data;
      d.begun = true;
      d.current = i;
      d.choice = false;
      d.scene = null;
      d.runs[i] = w.save();
      this.storeFinds(w);
      this.persist();
    }
    storeFinds(w) {
      const i = w.map.id, d = this.data;
      d.archive[i] = Array.from(/* @__PURE__ */ new Set([...d.archive[i], ...w.birds])).sort();
      d.medals[i] = Array.from(/* @__PURE__ */ new Set([...d.medals[i], ...w.coins])).sort((a, b) => a - b);
    }
    finish(w) {
      const i = w.map.id, d = this.data;
      this.storeFinds(w);
      d.done[i] = true;
      if (!w.helped && (!d.best[i] || w.seconds < d.best[i])) {
        d.best[i] = w.seconds;
        d.trails[i] = w.trail.count > 1 ? w.trail.data : "";
      }
      d.runs[i] = null;
      d.scene = location(i + 1);
      d.choice = false;
      if (i === districts.length - 1) {
        d.current = i;
      } else {
        d.unlocked = Math.max(d.unlocked, i + 1);
        d.current = i + 1;
      }
      this.persist();
    }
    slot(i) {
      return this.data.runs[i] ?? emptySlot();
    }
    conclude(e) {
      const d = this.data;
      d.choice = false;
      d.scene = null;
      if (!d.endings.includes(e)) d.endings.push(e);
      this.persist();
    }
  };

  // src/afterword.ts
  var Afterword = class {
    constructor(art2, ending2) {
      this.ending = ending2;
      this.choice = "";
      this.last = -1;
      const leaf = document.createElement("canvas");
      leaf.setAttribute("aria-hidden", "true");
      art2.append(leaf);
      this.c = leaf.getContext("2d");
      const options = art2.parentElement.querySelectorAll('[data-do^="end-"]');
      for (const b of options) {
        const preview = () => {
          this.choice = b.dataset.do.slice(4);
        };
        b.addEventListener("pointerenter", preview);
        b.addEventListener("focus", preview);
        b.addEventListener("pointerleave", () => {
          this.choice = "";
        });
        b.addEventListener("blur", () => {
          this.choice = "";
        });
      }
    }
    paint(t, quiet) {
      const c = this.c, canvas = c.canvas;
      if (quiet) {
        canvas.hidden = true;
        return;
      }
      if (this.last >= 0 && t - this.last < 0.027 && t >= this.last && t > 1.4) return;
      this.last = t;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const side = Math.max(w, h);
      if (!side) return;
      const px = Math.min(1.4, window.devicePixelRatio || 1, 1600 / side);
      if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
        canvas.width = Math.round(w * px);
        canvas.height = Math.round(h * px);
      }
      c.resetTransform();
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.save();
      const dy = matchMedia("(max-aspect-ratio:6/5)").matches ? 0.38 : 0.5;
      c.translate((w - side) * px * 0.5, (h - side) * px * dy);
      c.scale(side * px / 720, side * px / 720);
      c.lineJoin = c.lineCap = "round";
      const rand = random(21);
      if (!this.ending) {
        c.save();
        c.translate(377, 362);
        const crack = this.choice === "smash", cold = this.choice === "share";
        const color = cold ? cyan : crack ? "#ff612a" : gold;
        const beat = (1 - t % 1) ** 3;
        glow(c, 0, 0, 36 + beat * 36, color, 0.54 + beat * 0.26);
        glow(c, 0, -250, 68, color, 0.27 + beat * 0.46);
        if (crack) {
          c.globalAlpha = 0.56;
          this.glass(c, 0);
        } else {
          const pos = (cold ? -1.7 : 0.26) * t;
          for (let i = 0; i < 12; i++) {
            const a = pos - i * (cold ? -0.067 : 0.039);
            c.globalAlpha = (1 - i / 12) ** 2 * 0.96;
            const x = Math.sin(a) * 203, y = -Math.cos(a) * 203;
            if (!i) glow(c, x, y, 34, color, 0.78);
            star(c, x, y, i === 0 ? 14 : 7 - i * 0.37, color);
          }
        }
        c.restore();
      } else {
        const fast = this.ending === "smash";
        glow(c, fast ? 588 : 177, fast ? 134 : 158, 142 + Math.sin(t) * 28, gold, 0.36);
        if (t < (fast ? 1.43 : 2.75)) {
          c.save();
          c.translate(377, 362);
          if (fast) this.glass(c, t);
          else {
            for (let i = 0; i < 60; i++) {
              const age = clamp((t - i * 0.018) / 1.49, 0, 1);
              if (age >= 1) continue;
              const angle = TAU * i / 60 - age * (1.72 + i % 4 * 0.2), r = 201 + age ** 2 * 516;
              const x = Math.sin(angle) * r, y = -Math.cos(angle) * r;
              c.globalAlpha = (1 - age) ** 0.61;
              star(c, x, y, i % 5 === 0 ? 16 : 5.4, i % 5 === 0 ? paper : gold);
              if (i % 5 === 0) glow(c, x, y, 42, gold, 0.69);
            }
          }
          c.restore();
        }
      }
      for (let i = 0; i < 42; i++) {
        const x = rand() * 730 + Math.sin(t * 0.87 + i * 2) * 13;
        const speed = rand() + 0.27;
        const y = 740 - (rand() * 760 + speed * t * 18) % 760;
        c.globalAlpha = 0.58 + 0.36 * Math.cos(t * 2.1 + i);
        if (i % 6 === 0) {
          glow(c, x, y, 22, gold, 0.6);
          star(c, x, y, 5.5 * speed, paper);
        } else disc(c, x, y, speed * 1.64, gold);
      }
      c.restore();
    }
    glass(c, t) {
      const rand = random(7824);
      c.save();
      c.globalAlpha *= 1 - clamp(t * 0.99, 0, 1);
      for (let j = 0; j < 17; j++) {
        c.rotate(TAU / 17);
        const a = t * (130 + rand() * 260);
        c.save();
        c.translate(a, Math.cos(j * 1.6) * t * 186 + t * t * 340);
        c.rotate((rand() - 0.5) * t * 4);
        if (t) {
          poly(c, [0, 0, 66, 10, 122, -6, 200, 4, 187, 76, 125, 39, 72, 35], "#ffe3ac42", "#fffad6a6", 1.4);
        }
        let x = 15, y = 0;
        for (let k = 0; k < 5; k++) {
          const dx = 35 + rand() * 6, dy = (rand() - 0.5) * 31;
          line2(c, x, y, x + dx, y + dy, ink, 3);
          line2(c, x, y - 1, x + dx, y + dy - 1, paper, 1.6);
          if (k === 2) line2(c, x, y, x + 22, y - 24, paper, 1.3);
          x += dx;
          y += dy;
        }
        c.restore();
      }
      c.restore();
    }
  };

  // src/cinema.ts
  var ivory = "#fff5d2";
  var bronze = "#ae6132";
  function viewport(stage, t, quiet) {
    const c = stage.c, w = stage.el.clientWidth, h = stage.el.clientHeight;
    const unit = Math.max(1, Math.min(w, h)) / 720;
    const scale = stage.pixels * unit;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.globalAlpha = 1;
    c.lineJoin = "round";
    c.lineCap = "round";
    return { c, w: w / unit, h: h / unit, portrait: w < h, t: quiet ? 0 : t, quiet, unit };
  }
  function still(v, name, x = 0.5, y = 0.5, scale = 1, shot = false) {
    const { w, h, c, portrait } = v, img = picture(name);
    box(c, -1, -1, w + 2, h + 2, "#04121c");
    if (!loaded(img)) return;
    const height = shot && portrait ? Math.min(h, Math.max(w * 1.08, h * 0.68)) : h;
    const top = (h - height) * 0.43;
    const s = Math.max(w / img.naturalWidth, height / img.naturalHeight) * scale;
    const pw = img.naturalWidth * s, ph = img.naturalHeight * s;
    const px = clamp(w * 0.5 - pw * x, w - pw, 0), py = top + clamp(height * 0.485 - ph * y, height - ph, 0);
    c.save();
    c.beginPath();
    c.rect(0, top, w + 1, height + 1);
    c.clip();
    c.drawImage(img, px, py, pw, ph);
    if (shot && portrait) {
      box(
        c,
        0,
        top,
        w,
        height,
        ramp(c, top, top + height, "#04121c", "#04121c00", "#04121c00", "#04121c00", "#04121c00", "#04121c")
      );
    }
    c.restore();
    return { w: pw, h: ph, x: px, y: py, top, height };
  }
  var print;
  function releasePrint() {
    if (print) print.paper.canvas.width = 0;
    print = void 0;
  }
  function fixed(v, name, variant, draw) {
    const { c, w, h } = v;
    const { width, height } = c.canvas;
    const key2 = [name, variant, w, h, width, height].join(":");
    if (print?.key !== key2) {
      if (!loaded(picture(name))) return draw(v);
      let paper2 = print?.paper;
      if (!paper2 || paper2.canvas.width !== width || paper2.canvas.height !== height) {
        releasePrint();
        paper2 = sheet(width, height, false);
      }
      paper2.save();
      paper2.setTransform(c.getTransform());
      paper2.lineJoin = paper2.lineCap = "round";
      const frame = draw({ ...v, c: paper2 });
      paper2.restore();
      print = { key: key2, paper: paper2, frame };
    }
    c.save();
    c.resetTransform();
    c.drawImage(print.paper.canvas, 0, 0);
    c.restore();
    return print.frame;
  }
  function skyline(v, x) {
    const img = picture("line"), c = v.c;
    const { width, height } = c.canvas;
    const s = Math.max(width / img.naturalWidth, height / img.naturalHeight) * 1.16;
    const w = Math.ceil(img.naturalWidth * s), h = img.naturalHeight * s;
    const tint = "#0c0d2659";
    if (!loaded(img) || w > 6144 || w * height > 72e5) {
      still(v, "line", x, 0.52, 1.16);
      box(c, 0, 0, v.w, v.h, tint);
      shade(v, 0.87);
      return;
    }
    const key2 = "track:" + width + ":" + height;
    if (print?.key !== key2) {
      releasePrint();
      const paper2 = sheet(w, height, false);
      paper2.drawImage(img, 0, clamp(height * 0.485 - h * 0.52, height - h, 0), w, h);
      box(paper2, 0, 0, w, height, tint);
      shade({ ...v, c: paper2, w, h: height }, 0.87);
      print = { key: key2, paper: paper2, frame: void 0 };
    }
    const left = (w - width) * x;
    c.save();
    c.resetTransform();
    c.drawImage(print.paper.canvas, width < v.w * 0.85 ? -Math.round(left) : -left, 0);
    c.restore();
  }
  function shade(v, amount = 0.86) {
    const { c, w, h } = v;
    c.save();
    c.globalAlpha = amount;
    box(c, 0, 0, w, h * 0.32, ramp(c, 0, h * 0.32, "#010914ef", "#06131e5c", "#07172300"));
    box(c, 0, h * 0.62, w, h * 0.38 + 1, ramp(c, h * 0.62, h, "#01101a00", "#020e1b9e", "#010815"));
    c.restore();
  }
  function sparks(v, seed, count = 50, drift = 1, col = gold) {
    const rand = random(seed), { c, t, w, h } = v;
    c.save();
    for (let i = 0; i < count; i++) {
      const r = rand(), x = (rand() * w + t * drift * (13 + 24 * r)) % (w + 64) - 30, y = ((rand() + 2 - (1 + 2 * r) * t * 0.035) % 1 + 1) % 1 * h;
      c.globalAlpha = 0.5 + 0.32 * Math.cos(i * 1.3 + t * 3);
      if (i % 4 === 0) {
        glow(c, x, y, r * 24, col, 0.5);
        star(c, x, y, r * 7, col);
      } else disc(c, x, y, 0.6 + 1.65 * r, col);
    }
    c.restore();
  }
  function cog(c, x, y, r, n, angle, light2 = gold, low = bronze) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const points = [];
    for (let i = 0; i < n; i++) {
      for (const [f, m] of [
        [0, 0.86],
        [0.14, 1],
        [0.58, 1],
        [0.67, 0.86]
      ]) {
        const a = TAU * (i + f) / n;
        points.push(r * m * Math.cos(a), r * m * Math.sin(a));
      }
    }
    poly(c, points, ramp(c, -r, r, low, light2, low), ink, r * 0.034);
    disc(c, 0, 0, r * 0.75, ink, low, r * 0.037);
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      poly(c, [-0.1 * r, 0, -0.064 * r, -0.73 * r, 0.064 * r, -0.73 * r, 0.1 * r, 0], light2, low, r * 0.027);
    }
    disc(c, 0, 0, r * 0.3, low, light2, r * 0.056);
    disc(c, 0, 0, r * 0.1, ink);
    c.restore();
  }
  var romanHours = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  function hand(c, angle, len, width, fill, edge) {
    c.save();
    c.rotate(angle);
    poly(
      c,
      [
        -width * 0.55,
        24,
        -width,
        -3,
        -width * 0.31,
        -len + 23,
        -width * 1.1,
        -len + 19,
        0,
        -len,
        width * 1.1,
        -len + 19,
        width * 0.31,
        -len + 23,
        width,
        -3,
        width * 0.55,
        24,
        0,
        34
      ],
      fill,
      edge,
      1.7
    );
    line2(c, 0, 6, 0, -len + 19, edge, 1);
    c.restore();
  }
  function clockFace(c, x, y, r, seconds, t, pressure) {
    c.save();
    c.translate(x, y);
    c.scale(r / 200, r / 200);
    const metal2 = ramp(c, -185, 188, bronze, gold, ivory, "#b96d33", "#eeb360", paper, "#c16d2b");
    disc(c, 0, -233, 35, ink, bronze, 14);
    disc(c, 0, -233, 34, void 0, gold, 6);
    ticket(c, -26, -230, 52, 31, 6, metal2, ink, 4);
    for (let j = -16; j <= 16; j += 8) line2(c, j, -225, j, -205, ink, 3);
    disc(c, 0, 6, 202, ink, ink, 6);
    disc(c, 0, 0, 200, metal2, ivory, 2);
    disc(c, 0, 0, 192, ink, bronze, 3);
    for (let j = 0; j < 96; j++) {
      c.rotate(TAU / 96);
      line2(c, 0, -190, 0, -183, j % 4 === 0 ? paper : bronze, j % 4 === 0 ? 3.1 : 1.8);
    }
    disc(c, 0, 0, 179, metal2, ink, 4);
    disc(c, 0, 0, 168, ramp(c, -165, 155, "#b97a39", "#f7ce80", "#fff1bd", "#fbe4a7", "#b98140"), ink, 3);
    disc(c, 0, 0, 163, void 0, bronze, 1.3);
    for (let i = 0; i < 60; i++) {
      line2(c, 0, -159, 0, i % 5 === 0 ? -145 : -152, ink, i % 5 === 0 ? 3 : 1.7);
      if (!(i % 5)) label(c, romanHours[i / 5], 0, -127, i % 15 === 0 ? 29 : 23, ink, "center", 700, "Ledger");
      c.rotate(TAU / 60);
    }
    disc(c, 0, 0, 103, void 0, "#945426", 1.3);
    disc(c, 0, 0, 98, ramp(c, -97, 93, "#151722", "#0a3035", "#051420"), bronze, 3);
    c.save();
    c.beginPath();
    c.arc(0, 0, 94, 0, TAU);
    c.clip();
    const angle = t * 0.17 + seconds * 0.064;
    cog(c, -27, 47, 64, 18, angle, "#de9e50", "#8f4725");
    cog(c, 55, 17, 36, 11, -angle * 18 / 11, "#e8be73", "#8f5729");
    cog(c, 24, -51, 47, 14, angle * 18 / 14, "#b48e58", "#82401b");
    cog(c, -48, -30, 32, 9, -angle * 2, "#fbd584", "#9b5b25");
    c.restore();
    disc(c, 0, 0, 61, "#092432f0", gold, 2);
    star(c, 0, 0, 55, bronze, 1);
    const a = seconds * TAU / 60;
    hand(c, a / 720, 103, 10, ink, ivory);
    hand(c, a / 60, 139, 6, ink, gold);
    hand(c, a, 161, 3.2, red, "#941a14");
    disc(c, 0, 0, 14, metal2, ink, 2.4);
    disc(c, 0, 0, 7, "#791515", paper, 1.6);
    if (pressure > 0) {
      c.beginPath();
      c.arc(0, 0, 211, -TAU / 4, -TAU / 4 - TAU * pressure, true);
      c.lineWidth = 7;
      c.strokeStyle = cyan;
      c.stroke();
      const x2 = -211 * Math.sin(TAU * pressure), y2 = -211 * Math.cos(TAU * pressure);
      glow(c, x2, y2, 44, cyan, 0.89);
      star(c, x2, y2, 21, ivory);
    }
    c.restore();
  }
  function waiting(v, d) {
    const { w, h, c, portrait, t } = v;
    fixed(v, "broadcast", "crown", (b) => {
      const pos = still(b, "broadcast", 0.5, 0.34, 1.22);
      box(b.c, 0, 0, w, h, "#01101bdc");
      return pos;
    });
    const x = w * 0.5, y = h * (portrait ? 0.43 : 0.457), r = Math.min(h * 0.263, w * 0.323), f = d.lever;
    for (let i = -1; i <= 1; i += 2) {
      const dx = x + i * (r + 64);
      for (let j = -2; j <= 2; j++) {
        const end = dx + i * (124 - 34 * Math.abs(j));
        line2(c, dx, y + j * 7.4, end, y + j * 7.4, bronze, 1.55);
        if (!j) gem(c, end, y, 6, gold);
      }
      star(c, dx, y, 14, gold, 0.77);
    }
    glow(c, x, y, r * 2.3, f > 0 ? cyan : gold, 0.3 + f * 0.38);
    sparks(v, 41, 76, 1, f > 0 ? cyan : gold);
    clockFace(c, x, y, r, -60 * f, t, f);
    c.save();
    c.translate(x, y + r + Math.min(47, h * 0.063));
    const n = Math.round(f * 60);
    const text = n > 0 ? "11:59:" + String(60 - n).padStart(2, "0") : "12:00:00";
    label(c, text, 0, 0, portrait ? 40 : 31, f ? cyan : paper, "center", 700, "Ledger", 3);
    c.restore();
    shade(v, 0.58);
  }
  function rain(v, start = 0, end = v.w) {
    const { c, t, h } = v;
    if (!t) return;
    const rand = random(75);
    c.save();
    c.lineWidth = 1.2;
    c.strokeStyle = "#cef5ff6b";
    c.beginPath();
    for (let i = 0; i < 112; i++) {
      const s = rand(), f = (rand() + t * (0.42 + s * 0.29)) % 1;
      const x = start + (end - start) * rand() - 15 * f, y = (h + 100) * f - 75;
      c.moveTo(x, y);
      c.lineTo(x - 3, y + 15 + 23 * s);
    }
    c.stroke();
    c.restore();
  }
  function fiveBells(v, dt) {
    const { c, w, h, portrait, quiet } = v;
    const yp = portrait ? 0.47 : 0.462;
    const size = Math.min(w / 940, 1.2);
    const gap = Math.min(w * 0.171, 213);
    for (let i = 0; i < 5; i++) {
      const age = dt - 2.5 - i * 0.5;
      if (age < 0) break;
      const f = quiet ? 1 : clamp(age / 0.39, 0, 1);
      const x = w * 0.5 + (i - 2) * gap;
      const y = h * yp - (i === 2 ? 67 : i % 2 === 1 ? 31 : 0) * size;
      c.save();
      c.translate(x, y + 33 * (1 - f));
      c.scale(size, size);
      const swing = quiet ? 0 : Math.cos(age * 14) * 0.32 * Math.exp(-age * 2.36);
      c.globalAlpha = 0.52 + f * 0.48;
      glow(c, 0, 0, 128, "#f9bf43", 0.91);
      disc(c, 0, 0, 48, "#08151ef3", ink, 6);
      disc(c, 0, 0, 46, void 0, gold, 2.31);
      disc(c, 0, 0, 41, void 0, bronze, 1);
      if (f < 1) {
        c.save();
        c.globalAlpha = 1 - f;
        disc(c, 0, 0, 51 + 60 * f, void 0, ivory, 4);
        c.restore();
      }
      c.translate(0, -24);
      c.rotate(swing);
      c.translate(0, 24);
      disc(c, 0, -22, 5, bronze, paper, 2);
      path(c, "M-28 17Q-17 11 -18 -4C-18 -27 18 -27 18 -4Q17 11 28 17Z", gold, ink, 2.7);
      path(c, "M-14 10C-9 -1 -16 -13 -4 -14L-7 10Z", ivory);
      path(c, "M9 -12Q13 9 16 11H9Z", bronze);
      line2(c, -26, 15, 26, 15, bronze, 3);
      disc(c, -swing * 20, 23, 5, ivory);
      star(c, 24, -23, 8, paper);
      c.restore();
    }
  }
  function receipt(v, dt) {
    const { c, w, h, quiet } = v;
    const a = quiet ? 1 : clamp(dt * 3.1, 0, 1);
    c.save();
    box(c, 0, 0, w, h, "#031622ad");
    c.translate(w * 0.5, h * (v.portrait ? 0.45 : 0.443) + (1 - a) * 142);
    c.rotate(-0.042);
    const u = Math.min((w - 58) / 655, h / 720);
    c.scale(u, u);
    ticket(c, -317, -187, 634, 389, 17, "#040b12");
    ticket(c, -321, -199, 634, 389, 17, ramp(c, -202, 204, "#fcdf98", "#fff1cb", "#f6d89a"), ink, 4.5);
    grain(c, -311, -192, 607, 371, 0.24);
    ticket(c, -304, -183, 600, 356, 10, void 0, bronze, 1.5);
    label(c, "OFFICE OF CIVIC COMFORT", -4, -142, 17, ink, "center", 900, "Dispatch", 3.6);
    line2(c, -275, -113, 267, -113, bronze, 1.8);
    label(c, "Request for additional time", -5, -83, 22, bronze, "center", 700, "Ledger");
    for (const [i, text] of ["Could I have one more", "minute with my sister?"].entries()) {
      c.font = "italic 39px Letter, serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = ink;
      c.fillText(text, -5, -20 + 54 * i);
    }
    label(c, "Kit", 188, 112, 43, ink, "center", 700, "Ledger");
    if (dt >= 2.75) {
      c.save();
      c.translate(-155, 119);
      c.rotate(-0.099);
      const f = 1 + clamp(1 - (dt - 2.75) * 9, 0, 1) * 0.58;
      c.scale(f, f);
      ticket(c, -102, -25, 204, 50, 5, void 0, "#b4231b", 3.5);
      label(c, "GRANTED", 0, 0, 27, "#b4231b", "center", 900, "Dispatch", 3.4);
      c.restore();
    }
    c.restore();
  }
  function film(v, d) {
    if (d.phase === "wind") {
      waiting(v, d);
      return;
    }
    const { c, w, h, t, quiet } = v;
    const [cursor, name, x, y, scale] = d.shot;
    const age = d.elapsed - cursor;
    const pos = fixed(v, name, [x, y, scale].join(","), (b) => still(b, name, x, y, scale, true));
    if (pos) {
      const px = (u) => pos.x + u * pos.w, py = (p) => pos.y + p * pos.h;
      if (name === "broadcast") {
        const pulse = (0.5 + 0.5 * Math.cos(t * TAU * 2)) ** 2;
        c.save();
        c.beginPath();
        c.rect(0, pos.top, w, pos.height);
        c.clip();
        for (const direction of [-1, 1]) {
          const a = px(0.5 + direction * 0.06), b = py(0.222);
          glow(c, a, b, pos.w * 0.047, "#ff3c19", 0.3 + pulse * 0.4);
          if (!quiet)
            for (let j = 0; j < 4; j++) {
              const f = (j * 0.25 + t * 0.495) % 1;
              c.globalAlpha = (1 - f) ** 1.8 * 0.7;
              c.save();
              c.translate(px(0.5 + direction * 0.266), py(0.321));
              c.rotate(-0.39 * direction);
              c.beginPath();
              c.ellipse(0, 0, (0.061 + f * 0.21) * pos.w, (0.069 + f * 0.22) * pos.w, 0, 0, TAU);
              c.strokeStyle = ivory;
              c.lineWidth = 2.8 * (1 - f) + 0.8;
              c.stroke();
              c.restore();
            }
          c.globalAlpha = 1;
        }
        c.restore();
      }
      if (name === "linecall") {
        rain(v, px(0.735), w);
        glow(c, px(0.739), py(0.395), pos.w * 0.128, gold, 0.27);
      }
      if (name === "platform") rain(v);
      if (name === "line") {
        rain(v);
        if (d.phase === "film") {
          const u = (age * 0.84 % 1 + 1) % 1;
          const b = quiet ? 0.5 : 0.5 - 0.5 * Math.cos(TAU * u);
          const x2 = w * (0.28 + 0.26 * b), y2 = h * (0.21 + 0.37 * b);
          glow(c, x2, y2, 238, "#ff9853", 0.39);
          box(c, 0, 0, w, h, "rgba(255,83,32," + (0.066 + b * 0.15) + ")");
        }
      }
      if (name === "kitchen") {
        glow(c, px(0.5), py(0.139), 161, gold, 0.32 + Math.cos(t * 7.1) * 0.038);
      }
      if (name === "post") {
        glow(c, px(0.759), py(0.51), 89, gold, 0.41);
      }
      if (name === "vault") {
        for (const k of [-1, 1])
          glow(c, px(0.5 + 0.172 * k), py(0.217), pos.w * 0.083, "#ff3314", 0.46 + 0.21 * Math.cos(t * 9));
      }
      sparks(v, 69, 45, name === "press" ? 2.1 : 0.49);
    }
    if (d.phase === "release" && name === "quay") fiveBells(v, d.elapsed);
    if (d.phase === "memory" && cursor === 0) receipt(v, d.elapsed);
    shade(v);
    if (!quiet && age < 0.145) {
      c.save();
      c.globalAlpha = 0.56 * (1 - age / 0.145) ** 2;
      box(c, 0, 0, w, h, ink);
      c.restore();
    }
    if (d.phase === "release" && d.elapsed < 0.47 && !quiet) {
      c.save();
      c.globalAlpha = (1 - d.elapsed / 0.47) ** 2 * 0.58;
      box(c, 0, 0, w, h, cyan);
      c.restore();
    }
  }
  function trainBody(c, x, y, s, blue2 = false) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const light2 = blue2 ? cyan : gold;
    const dark2 = blue2 ? "#124a54" : "#882915";
    oval(c, -14, 21, 60, 6, "#05101c99");
    for (const dx of [-35, -13, 9, 32]) {
      disc(c, dx, 16, 7, ink, light2, 1.5);
      disc(c, dx, 16, 3, light2);
    }
    path(c, "M-48 14V-19H6Q30 -19 45 7L48 14Z", dark2, ink, 3);
    path(c, "M-51 -22L-42 -27H4Q16 -27 24 -18H-50Z", light2, ink, 2.3);
    box(c, -46, -13, 50, 14, ink);
    for (let i = 0; i < 3; i++) box(c, -42 + 16 * i, -11, 10, 10, light2);
    path(c, "M7 -14H23L33 -3H9Z", ivory, ink, 2.2);
    line2(c, -48, 5, 40, 5, light2, 2.5);
    line2(c, -48, 10, 42, 10, light2, 2);
    disc(c, 40, 5, 4, ivory);
    glow(c, 46, 5, 24, light2);
    c.restore();
  }

  // src/press.ts
  var black2 = "#0d1222";
  var copper = "#a46635";
  var beam = "#ffb525";
  var soot = "#46201e";
  function platen(v) {
    const { w, h, portrait } = v;
    const step = Math.min(w * 0.198, h * 0.224, 169), width = step * 4;
    const start = h * (portrait ? 0.162 : 0.113), end = h * (portrait ? 0.794 : 0.854);
    const cap = Math.min(step * 0.65, h * 0.121);
    const strike = end - cap - 43, keyY = end - cap * 0.52 - 12;
    const top = start + (portrait ? 94 : 69);
    const x = w * 0.5 - width * 0.5;
    const pin = (i) => x + (i + 0.5) * step;
    const speed = (strike - top) / 2.245;
    return { width, step, start, end, x, pin, strike, top, keyY, cap, speed };
  }
  function touchDie(v, px, py) {
    const { x, step, start, end } = platen(v);
    const i = Math.floor((px / v.unit - x) / step);
    return i < 0 || i >= 4 || py / v.unit < start || py / v.unit > end + 25 ? null : dies[i];
  }
  function screw(c, x, y) {
    disc(c, x, y, 7, "#8e4726", black2, 2.7);
    disc(c, x, y - 1, 5, gold, ivory, 1.2);
    line2(c, x - 3, y + 2, x + 3, y - 4, black2, 2);
  }
  function chassis(v) {
    const { c, w, h, portrait } = v;
    const frame = still(v, "press", 0.5, 0.46, 1.08);
    box(c, 0, 0, w, h, "#0e091ca6");
    shade(v, 0.84);
    const { width, step, start, end, x, strike, top } = platen(v);
    const mid = w * 0.5, ht = end - start;
    const metal2 = ramp(c, start, end, "#fdce7c", "#aa4824", "#7c3021", gold, "#f5ce89", "#73302c", "#e79d44");
    if (w > width + 377) {
      for (const side of [-1, 1]) {
        c.save();
        c.translate(mid, (start + end) * 0.5);
        c.scale(side, 1);
        c.translate(width * 0.5, 0);
        ticket(c, 2, -71, 243, 142, 17, metal2, black2, 6);
        ticket(c, 8, -58, 222, 116, 14, "#281d2a", black2, 3);
        for (let i = 0; i < 5; i++) line2(c, 57, -35 + i * 17, 208, -35 + i * 17, "#ac7137", 3.4);
        path(c, "M0 -132L184 -67V67L0 132Z", "#422125", ink, 7);
        path(c, "M15 -113L174 -59V59L15 113Z", "#1b1825", copper, 3);
        c.restore();
      }
    }
    ticket(c, x - 35, start - 12, width + 70, ht + 37, 25, "#080d19", ink, 6);
    ticket(c, x - 34, start - 15, width + 68, ht + 30, 23, metal2, black2, 4);
    ticket(c, x - 29, start - 10, width + 58, ht + 20, 22, void 0, "#ffe7ac", 2);
    ticket(c, x - 21, start, width + 42, ht, 15, "#121627", black2, 3);
    grain(c, x - 19, start + 8, width + 38, ht - 16, 0.06);
    for (const side of [x - 22, x + width + 22]) {
      for (const y of [start + 12, end - 12]) screw(c, side, y);
    }
    const sh = top - start - 14;
    ticket(c, x + 11, start + 5, width - 22, sh, 13, "#341f23", copper, 2.3);
    ticket(c, x + 18, start + 11, width - 36, sh - 12, 9, "#0b1924", gold, 1.3);
    const spool = top + 17;
    for (let i = 0; i < 4; i++) {
      const lane = x + step * i;
      const panel2 = portrait ? "#172438" : i % 2 ? "#182538" : "#1c293c";
      box(c, lane + 1, spool, step - 2, strike + 19 - spool, panel2);
      line2(c, lane, spool, lane, strike + 20, "#885736", 3);
      line2(c, lane + 3, spool, lane + 3, strike + 20, "#070e19", 2);
      for (const side of [lane + 9, lane + step - 9]) line2(c, side, spool, side, strike + 13, "#e8b36025", 2);
      line2(c, lane + step * 0.5, spool, lane + step * 0.5, strike, "#031421", 5);
    }
    line2(c, x + width, spool, x + width, strike + 12, copper, 2);
    box(
      c,
      x,
      spool,
      width,
      strike + 16 - spool,
      ramp(c, top, strike, "#020816f0", "#04132500", "#0c162100", "#06122064")
    );
    const roller = ramp(c, top, top + 23, "#70331d", "#ffc86e", "#e5984b", "#3a1822");
    ticket(c, x - 8, top, width + 16, 23, 6, roller, black2, 3.5);
    for (let i = 0; i <= 4; i++) {
      const j = x + i * step;
      ticket(c, j - 8, top - 1, 16, 26, 3, roller, black2, 2.4);
      line2(c, j - 6, top + 4, j + 6, top + 4, ivory, 2);
    }
    const apron = ramp(c, strike + 19, end, "#9d6336", "#4f2730", "#341621", "#070e1d");
    ticket(c, x - 11, strike + 19, width + 22, end - strike - 19, 8, apron, black2, 3);
    return frame;
  }
  function wheel(c, x, y, t) {
    c.save();
    c.translate(x, y);
    disc(c, 0, 0, 83, black2, copper, 6);
    cog(c, 0, 0, 75, 17, t * 0.43, "#ffb856", "#8a4329");
    disc(c, 0, 0, 42, "#231524", gold, 1.9);
    for (let i = 0; i < 16; i++) {
      c.rotate(TAU / 16);
      line2(c, 0, -38, 0, -33, i % 4 ? copper : ivory, 2);
    }
    c.rotate(t * 2.4);
    path(c, "M-3 3L-2 -22L-6 -20L0 -34L6 -20L2 -22L3 3Z", paper);
    disc(c, 0, 0, 7, black2, gold, 2.1);
    c.restore();
  }
  function capName(i, scheme) {
    return scheme === "keys" ? keycaps[i] : scheme === "pad" ? padcaps[i] : String(i + 1);
  }
  function key(c, i, x, y, w, h, a, s) {
    const row = a.focus;
    const armed = row && a.isLive(row, i);
    const strike = a.pressed[i] > 0, copy = a.copy[i] > 0, miss = a.wrong[i] > 0;
    const ghost = copy || !!(row && row.first === i && !a.recording && !a.repair && !row.played);
    const amount = Math.max(a.pressed[i], a.copy[i], a.wrong[i]);
    const f = clamp(amount / 0.28, 0, 1);
    const col = miss ? "#ff7359" : ghost ? cyan : strike ? ivory : armed ? gold : "#9c6942";
    const fill = miss ? "#93261d" : ghost ? "#165265" : strike ? "#ddb575" : armed ? "#ca6c29" : "#252839";
    c.save();
    c.translate(x, y);
    if (armed || f > 0) glow(c, 0, 3, 105, col, 0.46 + f * 0.37);
    c.translate(0, 9 * f);
    ticket(c, -w / 2, -h / 2 + 7, w, h, 12, black2, ink, 3);
    ticket(c, -w / 2, -h / 2, w, h, 12, fill, black2, 3.2);
    ticket(c, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 9, void 0, col, 2.5);
    const face = armed ? ramp(c, -h * 0.41, h * 0.41, ivory, "#ffd675", "#e89b38") : ghost ? cyan : strike ? ivory : miss ? "#5c1014" : "#0d1726";
    ticket(c, -w / 2 + 10, -h / 2 + 9, w - 20, h - 18, 7, face, ink, 1.9);
    const hue = armed || ghost || strike ? black2 : paper;
    if (armed || ghost) {
      for (const side of [-1, 1]) gem(c, side * w * 0.302, 0, 4.8, hue);
    }
    label(c, capName(i, s), 0, 2, Math.min(h * 0.445, 41), hue, "center", 900, "Dispatch");
    c.restore();
  }
  function card(c, x, y, width, height, echo, hole, lit, mark, dim) {
    c.save();
    c.translate(x, y);
    const col = echo ? cyan : gold;
    if (dim) c.globalAlpha = 0.38;
    if (lit && !hole) glow(c, 0, 0, width * 0.79, col, 0.56);
    const w = width * 0.5, h = height * 0.5;
    const fill = echo ? "#8df3dd" : hole ? "#ffc068" : lit ? "#fff6c9" : "#fec769";
    ticket(c, -w, -h + 4, width, height, 7, "#0a0f19c3", black2, 2.1);
    ticket(c, -w, -h, width, height, 7, fill, black2, 3);
    ticket(c, -w + 4, -h + 4, width - 8, height - 8, 4, void 0, echo ? "#11858f" : "#aa6023", 1.5);
    for (const k of [-1, 1]) {
      disc(c, w * k, 0, 5, black2);
      line2(c, k * w * 0.75, -h + 5, k * w * 0.75, h - 5, echo ? "#158487" : "#98451b", 1.5);
      for (const i of [-1, 0, 1]) disc(c, k * w * 0.57, i * h * 0.43, 1.8, soot);
    }
    const l = height * 0.332;
    if (hole) {
      disc(c, 0, 0, l, black2, "#a15529", 2.1);
      path(c, "M-7 0L-2 5L8 -6", void 0, echo ? cyan : gold, 3.3);
    } else if (echo) {
      c.save();
      c.scale(l / 17, l / 17);
      path(c, "M-18 -10L-8 -6Q0 -10 8 -6L18 -10L14 2L0 12L-14 2Z", ink);
      for (const d of [-1, 1]) gem(c, d * 8, -0.5, 3.3, cyan);
      c.restore();
    } else label(c, mark, 0, 1, height * 0.503, ink);
    c.restore();
  }
  function press(v, a, scheme) {
    const { c, w, h, t, quiet, portrait } = v;
    const { x, step, width, start, end, strike, top, keyY, cap, speed, pin } = platen(v);
    fixed(v, "press", "keys", chassis);
    if (w > width + 377) {
      for (const side of [-1, 1]) {
        wheel(c, w * 0.5 + (width * 0.5 + 134) * side, (start + end) * 0.5, t * side);
      }
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.rect(x - 35, start - 14, width + 70, end - start + 29);
      c.clip("evenodd");
      sparks(v, 27, 51, 1.62);
      c.restore();
    }
    const playing = !a.recording;
    const color = playing ? cyan : gold;
    const middle = (start + top - 6) / 2;
    const letter = portrait ? 24 : 18;
    const stage = a.repair ? "OVERTIME" : playing ? a.encore ? "DUET  " + pad(a.duets) + "/30" : "II   /   DUET" : "I   /   RECORD";
    label(c, stage, x + 42, middle, letter, color, "left", 900, "Dispatch", 2.4);
    const clock = Math.ceil(a.remaining);
    label(
      c,
      Math.floor(clock / 60) + ":" + pad(clock % 60),
      x + width - 39,
      middle + 1,
      letter * 1.25,
      ivory,
      "right",
      900,
      "Ledger",
      2
    );
    const active = Math.floor(a.count / 60) % 8;
    for (let i = 0; i < 8; i++) {
      const j = w * 0.5 + step * 0.32 + (i - 3.5) * step * 0.108;
      const on = i === active;
      disc(c, j, middle, 5.4, on ? color : "#1f313b", on ? ivory : copper, 1);
      if (on) glow(c, j, middle, 26, color, 0.81);
    }
    const ht = Math.min(speed * 0.384, step * 0.53, portrait ? 82 : 56);
    c.save();
    c.beginPath();
    c.rect(x - 9, top + 19, width + 18, strike - top + 2);
    c.clip();
    const jump = quiet ? 0 : Math.max(0, a.change - 0.31) ** 3 * 1300;
    const dy = quiet ? 0 : a.count * STEP * speed - jump;
    for (let i = 0; i < 4; i++) {
      const cx = pin(i);
      for (let p = (dy % 27 + 27) % 27 + top + 18; p < strike + 28; p += 27) {
        for (const d of [-1, 1]) box(c, cx + d * (step * 0.5 - 15) - 1.8, p, 3.6, 7, "#a6895961");
      }
      const live = a.focus && a.isLive(a.focus, i);
      if (live)
        box(
          c,
          cx - step * 0.5 + 6,
          top + 23,
          step - 12,
          strike - top,
          ramp(c, top, strike, "#f8af2a00", "#f8af2a23", "#ffb62caa")
        );
    }
    box(c, x, strike - 4, width, 9, "#090b14");
    line2(c, x, strike, x + width, strike, ivory, 4.2);
    for (let i = 0; i < a.rows.length; i++) {
      const row = a.rows[i];
      const y = strike - (row.at - a.count) * STEP * speed - jump;
      if (y < top - ht * 0.5 || y > strike + ht * 0.5 + 23) continue;
      const focused = row === a.focus;
      const lo = pin(row.pair[0]), hi = pin(row.pair[1]);
      line2(c, lo, y, hi, y, black2, 6.5);
      c.save();
      c.setLineDash([9, 6]);
      line2(c, lo, y, hi, y, focused ? ivory : copper, 3);
      c.restore();
      for (const lane of row.pair) {
        const echo = playing && row.first === lane;
        const hole = echo ? row.played : !!(row.stamps & 1 << lane);
        const dim = a.recording && row.first >= 0 && row.first !== lane;
        card(c, pin(lane), y, step * 0.735, ht, echo, hole, focused, capName(lane, scheme), dim);
      }
    }
    if (a.encore && playing) {
      for (const row of a.rows) {
        if (!row.firstAt || row.played || row.closed) continue;
        const cx = (pin(row.pair[0]) + pin(row.pair[1])) / 2;
        const y = strike - (row.firstAt - a.count) * STEP * speed - jump;
        if (y < top || y > strike + 19) continue;
        const tail = y + (row.firstAt - row.at) * STEP * speed;
        const r = portrait ? 16 : 13;
        line2(c, cx, tail, cx, y, black2, 6);
        line2(c, cx, tail, cx, y, cyan, 2.7);
        if (a.focus === row) glow(c, cx, y, 43, cyan, 0.81);
        gem(c, cx, y, r, cyan, black2, 3.1);
        gem(c, cx, y, r * 0.54, ink);
        disc(c, cx, y, 2.5, ivory);
      }
    }
    box(c, x, top + 18, width, 25, ramp(c, top + 18, top + 44, "#080d1ed8", "#080d1e00"));
    c.restore();
    for (const side of [-1, 1]) {
      c.save();
      c.translate(w * 0.5 + side * (width * 0.5 + 13), strike);
      c.scale(side, 1);
      path(c, "M-9 0L10 -10V10Z", beam, black2, 2.1);
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      const cx = pin(i);
      key(c, i, cx, keyY, step - 8, cap * 0.92, a, scheme);
      const f = Math.max(a.copy[i], a.pressed[i]) / 0.29;
      if (f && !quiet) {
        const col = a.copy[i] ? cyan : gold;
        c.save();
        c.globalAlpha = f;
        disc(c, cx, strike, 27 + (1 - f) * 33, void 0, col, 3.2);
        for (let j = 0; j < 9; j++) {
          const u = j * 2 * Math.PI / 9, r = 19 + (1 - f) * (40 + 19 * (j % 3));
          star(c, cx + Math.cos(u) * r, strike - 17 + Math.sin(u) * r - (1 - f) * 25, 3 + j % 4, col);
        }
        c.restore();
      }
    }
    if (a.link && a.time - a.link.time < 0.4) {
      const middle2 = (pin(a.link.pair[0]) + pin(a.link.pair[1])) / 2;
      const age = (a.time - a.link.time) / 0.4;
      c.save();
      c.globalAlpha = Math.min(1, (1 - age) * 1.7);
      const reach = quiet ? 1 : Math.min(1, age * 5);
      for (const lane of a.link.pair) {
        const side = pin(lane);
        const end2 = side + (middle2 - side) * reach;
        line2(c, side, strike, end2, strike, ink, 9);
        line2(c, side, strike, end2, strike, lane === a.link.echo ? cyan : gold, 5);
      }
      glow(c, middle2, strike, 54, ivory, 0.63);
      disc(c, middle2, strike, 17, ink, cyan, 3);
      star(c, middle2, strike, quiet ? 13 : 13 + Math.sin(age * Math.PI) * 9, ivory, 0.95);
      c.restore();
    }
    if (a.change > 0 && !a.done) {
      c.save();
      c.globalAlpha = clamp(a.change * 4, 0, 1);
      c.translate(w * 0.5, (top + strike) * 0.5);
      c.rotate(quiet ? 0 : -0.038);
      ticket(c, -202, -41, 404, 82, 11, color, black2, 5);
      ticket(c, -194, -33, 388, 66, 8, void 0, ink, 1.8);
      label(c, a.repair ? "MISSED CARDS" : "YOUR ECHO JOINS", 0, 1, 27, ink, "center", 900, "Dispatch", 3);
      c.restore();
    }
  }

  // src/post.ts
  function letterBird(c, x, y, size, t, blue2 = false, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size / 90, size / 90);
    const f = Math.sin(t * 8.15), stroke = blue2 ? "#082b42" : "#2d1520";
    const lit = blue2 ? cyan : ivory, mid = blue2 ? "#259aa6" : "#f7c471", deep = blue2 ? "#22758e" : "#9c5427";
    glow(c, -3, 0, 71, blue2 ? cyan : gold, blue2 ? 0.52 : 0.64);
    for (let strand = 0; strand < 2; strand++) {
      const top = [], bottom = [];
      for (let k = 0; k <= 17; k++) {
        const x3 = -10 - (6.1 + strand * 2.36) * k;
        const y3 = 10 + (8 + 5 * strand) * Math.sin(k * 0.57 - t * 7 + strand) * Math.min(1, k * 0.2) + k * 0.5;
        const v = 4.8 - k * 0.17;
        top.push(x3, y3 - v);
        bottom.unshift(x3, y3 + v);
      }
      poly(
        c,
        top.concat(bottom),
        blue2 ? strand ? "#2899a5" : "#5adcd7" : strand ? "#9c1527" : "#f82f1b",
        stroke,
        1.3
      );
    }
    const y1 = f * 35 - 18;
    poly(c, [0, 5, -38, y1 - 17, -7, y1 * 0.48 - 11, 21, 1], mid, stroke, 2);
    poly(c, [0, 5, -38, y1 - 17, 4, 0], deep);
    path(c, "M-1 10L33 -24L51 -13L34 -15L19 7L4 14Z", lit, stroke, 2.15);
    path(c, "M33 -23L34 -15L19 7L24 -13Z", mid);
    path(c, "M-15 10L-64 -16L-23 -12L23 3L-8 16Z", lit, stroke, 2.22);
    path(c, "M-52 -13L-14 9L14 5L-27 -6Z", mid);
    path(c, "M-10 15L24 2L14 13Z", deep);
    const x2 = -32 + 13 * Math.cos(t * 8.15), y2 = -17 - 37 * f;
    poly(c, [-11, 11, -37, -4, x2, y2, 13, 4], lit, stroke, 2.05);
    poly(c, [-11, 11, x2, y2, -2, 1], mid);
    line2(c, -11, 11, x2, y2, deep, 1.24);
    if (blue2) gem(c, -9, 10, 6, cyan, stroke, 1.2);
    else {
      disc(c, -9, 10, 6.5, red, "#681126", 1.5);
      star(c, -9, 10, 4.8, paper);
    }
    c.restore();
  }
  var teeth = (() => {
    const points = [];
    for (let i = 0; i < 14; i++) {
      const first = i * TAU / 14;
      for (const [u, r] of [
        [0, 36],
        [0.095, 48],
        [0.32, 35]
      ]) {
        points.push(r * Math.cos(first + u), r * Math.sin(first + u));
      }
    }
    return points;
  })();
  function dispatchSeal(c, x, y, s, t, hazard) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (hazard) {
      glow(c, 0, 0, 69, red, 0.66);
      c.save();
      c.rotate(-t * 2.3);
      poly(c, teeth, "#c52527", ink, 4.7);
      disc(c, 0, 0, 33, "#35172a", "#ff9664", 2.44);
      for (let k = 0; k < 8; k++) {
        c.rotate(TAU / 8);
        gem(c, 0, -28, 3.5, "#f54939");
      }
      c.restore();
      path(c, "M-12 -12L12 12M-12 12L12 -12", void 0, red, 10);
      path(c, "M-12 -12L12 12M-12 12L12 -12", void 0, "#fff0cf", 3.5);
    } else {
      glow(c, 0, 0, 80, "#ffab00", 0.67);
      disc(c, 0, 0, 35, "#512329", ink, 4.3);
      disc(c, 0, 0, 33, ramp(c, -34, 32, ivory, gold, "#e98a15", ivory), paper, 2.3);
      disc(c, 0, 0, 25, "#8d3a1e", ink, 2.1);
      disc(c, 0, 0, 21, "#ffc23c", "#ff9a25", 1.5);
      star(c, 0, 0, 19, "#8d3a1e", 0.87);
      star(c, 0, 0, 14, ivory, 0.83);
      c.save();
      c.rotate(t * 1.05);
      for (let j = 0; j < 4; j++) {
        c.rotate(TAU / 4);
        gem(c, 0, -41, 5, ivory, "#a5551a", 1.5);
      }
      c.restore();
    }
    c.restore();
  }
  function railway(w, h, unit, pixels) {
    const c = sheet(Math.ceil((w + unit + 4) * pixels), Math.ceil((h + 47) * pixels));
    c.scale(pixels, pixels);
    c.lineJoin = c.lineCap = "round";
    c.translate(2, 43);
    for (let x = -unit; x < w + unit + 3; x += unit) {
      c.save();
      c.translate(x, 0);
      c.scale(unit / 180, 1.4);
      path(c, "M-0.5 0H180.5V20Q96 22 96 132V800H84V132Q84 21 -0.5 20Z", "#0f1429");
      path(c, "M0 14Q90 18 90 128Q90 17 180 14", void 0, "#c67743", 2);
      for (let a = 0; a < 12; a++) line2(c, a * 15, -15, a * 15, 1, "#151324", 3.4);
      line2(c, 0, -15, 180, -15, "#0b1226", 5);
      c.restore();
    }
    line2(c, -2, 0, w + unit + 2, 0, "#bf7142", 4);
    c.globalCompositeOperation = "source-atop";
    box(c, -2, 0, w + unit + 4, h, ramp(c, 0, h, "#030e1b33", "#010815d6"));
    const cars = sheet(Math.ceil(836 * pixels), Math.ceil(64 * pixels));
    cars.scale(pixels, pixels);
    cars.translate(764, 32);
    cars.lineJoin = cars.lineCap = "round";
    const rand = random(853);
    for (let j = 1; j <= 9; j++) {
      cars.save();
      cars.translate(-j * 79, 0);
      for (const x of [-27, -18, 18, 27]) disc(cars, x, 14, 6, ink, "#a6633d", 1.5);
      box(cars, -40, 4, 80, 6, ink);
      path(cars, "M-37 12V-15L-31 -20H31L37 -15V12Z", "#421f30", ink, 2.6);
      path(cars, "M-38 -15L-31 -21H31L38 -15Z", gold, ink, 1.8);
      line2(cars, -36, 5, 36, 5, "#dc8d46", 2.8);
      for (let k = -2; k <= 2; k++) {
        const x = 13 * k;
        box(cars, x - 5, -11, 10, 12, rand() < 0.15 ? "#ab6041" : gold);
        if (rand() < 0.7) {
          disc(cars, x, -4, 2.9, ink);
          oval(cars, x, 1, 5.4, 3.7, ink);
        }
      }
      cars.restore();
    }
    trainBody(cars, 0, 0, 0.86);
    return { w, h, pixels, bridge: c.canvas, cars: cars.canvas };
  }
  var rail;
  function releaseRail() {
    if (rail) rail.cars.width = rail.bridge.width = 0;
    rail = void 0;
  }
  function parapet2(v, f) {
    const { w, h, c, t, portrait } = v;
    const y = h * (portrait ? 0.744 : 0.781);
    const unit = portrait ? 147 : 192;
    const d = (f * 232 % unit + unit) % unit;
    const px = c.getTransform().a;
    if (!rail || rail.w !== w || rail.h !== h - y || rail.pixels !== px) {
      releaseRail();
      rail = railway(w, h - y, unit, px);
    }
    c.save();
    c.resetTransform();
    if (f > 5 && f < 18.4) {
      const tr = -180 + (f - 5) * w / 6;
      c.drawImage(rail.cars, (tr - 764) * px, (y - 57) * px);
    }
    c.drawImage(rail.bridge, (-d - 2) * px, (y - 43) * px);
    c.restore();
    for (let k = 0; k < 2; k++) {
      const x = w + 640 - (f * (v.portrait ? 245 : 423) + k * (w + 690)) % (2 * w + 1380);
      const y0 = y - 71;
      box(c, x - 5, y0, 10, h * 0.44, "#150f24");
      line2(c, x + 3, y0, x + 3, h, "#e2a86a", 2);
      c.save();
      c.translate(x, y0);
      path(c, "M0 -75L8 -46L20 -34H13L8 -4H-8L-13 -34H-20L-8 -46Z", ink);
      path(c, "M-9 -33H9L6 -8H-6Z", ivory);
      glow(c, 0, -19, 52, gold, 0.65 + 0.08 * Math.sin(t * 9));
      c.restore();
    }
  }
  function dispatch(v, f) {
    const { w, h, c, t, quiet, portrait } = v;
    skyline(v, quiet ? 0.5 : 0.18);
    if (!quiet) sparks(v, 62, 50, 1.3, ivory);
    parapet2(v, quiet ? 0 : f - 1);
    const g = quiet ? 1 : 1 - (1 - f) ** 3;
    const branch = quiet ? 1 : clamp((f - 0.28) * 1.4, 0, 1);
    const bx = (portrait ? 0.229 : 0.245) * w;
    const horizon = h * (portrait ? 0.47 : 0.447);
    const gap = portrait ? Math.min(0.145 * h, 245) : 106;
    const x = mix(-115, bx, g);
    const y = horizon - gap * (quiet ? 1 : 0.82) * branch - Math.sin(f * Math.PI) * 55;
    const below = horizon + gap * (quiet ? 1 : 1 + 0.18 * Math.cos(1) + 0.12 * Math.sin(1));
    const k = portrait ? 1.29 : 1;
    c.save();
    c.globalAlpha = branch * 0.7;
    letterBird(c, x - 13, mix(y, below, branch), k * 82, t + 0.26, true);
    c.restore();
    letterBird(c, x, y, k * (99 + 92 * (1 - g)), t, false, -0.09 + 0.05 * Math.sin(t * 4));
  }
  function post(v, a) {
    const { c, w, h, t, quiet, portrait } = v;
    const f = a.distance;
    const p = clamp(f / a.finishTime, 0, 1);
    skyline(v, quiet ? 0.5 : 0.18 + 0.62 * p);
    if (!quiet) sparks(v, 62, 50, 1.3, ivory);
    parapet2(v, quiet ? 0 : f);
    const horizon = h * (portrait ? 0.47 : 0.447);
    const gap = portrait ? Math.min(0.145 * h, 245) : 106;
    const bx = (portrait ? 0.229 : 0.245) * w;
    const rate = (w - bx) / (portrait ? 2.38 : 3.13);
    const lane = (i, x2) => {
      const ph = f + (x2 - bx) / rate;
      return horizon + gap * (i ? 1 : -1) + (quiet ? 0 : gap * (0.18 * Math.cos(ph * 1.84 + i) + 0.12 * Math.sin(ph * 3.27 + i)));
    };
    const scale = portrait ? 1.29 : 1;
    for (let i = 0; i < 2; i++) {
      c.save();
      c.globalAlpha = a.road === i ? 0.84 : 0.62;
      c.beginPath();
      for (let x2 = -40; x2 < w + 45; x2 += 17) c.lineTo(x2, lane(i, x2));
      c.strokeStyle = "#09142faa";
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = a.road === i ? "#ffde8a" : "#86ffe7";
      c.lineWidth = 1.9;
      c.setLineDash([9, 8]);
      c.lineDashOffset = f * rate;
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < a.posts.length; i++) {
      const mark = a.posts[i];
      const x2 = bx + (mark.at - f) * rate;
      if (x2 < -70 || x2 > w + 90 || i < a.seals) continue;
      const live = i === a.seals;
      const right = lane(mark.road, x2), wrong = lane(1 - mark.road, x2);
      c.save();
      c.globalAlpha = live ? 1 : 0.71;
      const r = live ? scale : scale * 0.83;
      const s = mark.road === 0 ? 1 : -1;
      const start = wrong + s * 35;
      line2(c, x2, start, x2, wrong + s * 500, ink, 9);
      line2(c, x2, start, x2, wrong + s * 500, "#ab6338", 3.4);
      for (let n = 0; n < 12; n++) {
        const y2 = start + s * (n * 26 + 22);
        if (y2 < -12 || y2 > h + 12) break;
        oval(c, x2, y2, 7, 15, ink);
        oval(c, x2, y2, 4, 12, "#b67c42");
        oval(c, x2, y2, 2, 9, ink);
      }
      dispatchSeal(c, x2, wrong, r, t + i, true);
      dispatchSeal(c, x2, right, r, t - i, false);
      if (live) {
        const needSwap = a.road !== mark.road;
        c.save();
        c.translate(x2, right - s * (54 + r * 6 + 3 * Math.sin(t * 6)));
        c.scale(1, s);
        path(c, "M-11 -4L0 5L11 -4", void 0, ink, 7);
        path(c, "M-11 -4L0 5L11 -4", void 0, needSwap ? cyan : paper, 3.6);
        c.restore();
      }
      c.restore();
    }
    const end = clamp(a.done / 1.34, 0, 1);
    const x = bx + (w + 198 - bx) * end ** 2;
    const top = lane(0, bx), low = lane(1, bx);
    const cross = quiet ? 0 : (a.turn / 0.18) ** 2;
    const y = mix(top, low, mix(a.road, 1 - a.road, cross)), sy = low + top - y;
    if (!quiet && (a.turn > 0 || a.returning > 0)) {
      c.save();
      c.globalAlpha = 0.69;
      c.beginPath();
      c.moveTo(bx, top);
      c.quadraticCurveTo(bx - 91, horizon, bx, low);
      c.strokeStyle = cyan;
      c.lineWidth = 2.7;
      c.stroke();
      c.restore();
    }
    c.save();
    c.globalAlpha = 0.7 * (1 - end);
    letterBird(c, bx - 13, sy, scale * 82, t + 0.26, true);
    c.restore();
    if (a.success && !quiet) {
      const s = 1 - a.success / 0.4;
      c.save();
      c.globalAlpha = 1 - s;
      disc(c, bx - 99 * s, y, 31 + 84 * s, void 0, paper, 3.5 * (1 - s));
      for (let i = 0; i < 13; i++) {
        star(c, bx - 145 * s + Math.cos(i * 2.4) * s * 105, y + Math.sin(i * 2.4) * s * 105, 9 * (1 - s), gold);
      }
      c.restore();
    }
    letterBird(c, x, y - end * 119, scale * 99, t, false, -0.09 + 0.05 * Math.sin(t * 4));
    if (!quiet) {
      const rand = random(192);
      c.save();
      c.globalAlpha = 0.56;
      for (let j = 0; j < 30; j++) {
        const x2 = w - (w + 160) * ((rand() + f * (0.34 + 0.25 * rand())) % 1);
        const y2 = rand() * h;
        line2(c, x2, y2, x2 + 11 + rand() * 55, y2, "#ffe6bba1", 1.05);
      }
      c.restore();
    }
    if (a.returning > 0) {
      box(c, 0, 0, w, h, "#376dca46");
      for (let i = 0; i < 2; i++) {
        const ox = w * 0.5 + i * 34;
        poly(c, [ox, horizon, ox - 26, horizon - 16, ox - 26, horizon + 16], cyan, ink, 3);
      }
    }
  }

  // src/yard.ts
  function railLayout(v, a) {
    const { w, h, portrait } = v;
    const width = Math.min(1490, w * 0.936);
    const height = portrait ? Math.min(h * 0.49, w * 0.99) : h * 0.496;
    const x = (w - width) * 0.5, y = h * (portrait ? 0.459 : 0.455) - height * 0.5;
    const n = a.map.points.length, dx = (width - (portrait ? 60 : 80)) / (n + 1.21);
    const origin = x + (width - dx * (n + 0.95)) * 0.5;
    const rowHeight = height * (a.map.lines === 2 ? 0.41 : 0.262);
    const mid = y + height * 0.5;
    const at2 = (i) => origin + dx * i;
    const lane = (row) => mid + rowHeight * (row - (a.map.lines - 1) / 2);
    const lever2 = (i) => at2(i + 0.54);
    return { width, height, x, y, dx, rowHeight, at: at2, lane, lever: lever2 };
  }
  function touchLever(v, a, screenX, screenY) {
    const L = railLayout(v, a);
    const x = screenX / v.unit, y = screenY / v.unit;
    const i = Math.round((x - L.lever(0)) / L.dx);
    if (i < 0 || i >= a.map.points.length || y < L.y - 13 || y > L.y + L.height + 13) return -1;
    return i;
  }
  var blue = "#5effec";
  var light = "#ffcb62";
  var base = "#071a27";
  function platform(c, x, y, color, live, blueprint, r, done) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    if (live) glow(c, 0, 0, 43, color, 0.56);
    if (blueprint) gem(c, 0, 0, 18, live ? color : base, ink, 6);
    else disc(c, 0, 0, 14, live ? color : base, ink, 6);
    if (blueprint) gem(c, 0, 0, 18, live ? color : base, color, 2.7);
    else disc(c, 0, 0, 14, void 0, color, 2.7);
    if (done || live) path(c, "M-6 0L-1 5L7 -6", void 0, ink, 3.3);
    else star(c, 0, 0, 8, color, 1);
    c.restore();
  }
  function lever(c, x, y, crossed, selected, assist, t, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    if (selected || assist) {
      glow(c, 0, 0, 62, assist ? cyan : gold, 0.64);
      const r = 32 + 1.5 * Math.cos(t * 6);
      disc(c, 0, 0, r, void 0, assist ? cyan : paper, 2.4);
      for (let j = 0; j < 4; j++) {
        c.rotate(TAU / 4);
        gem(c, 0, -r, 4, assist ? cyan : gold, ink, 1.55);
      }
    }
    disc(c, 0, 3, 25, ink, ink, 3);
    disc(c, 0, 0, 24, ramp(c, -24, 24, ivory, gold, bronze, light), ink, 3.3);
    disc(c, 0, 0, 19, selected ? "#a52019" : "#142936", ink, 1.5);
    const col = selected ? paper : gold;
    if (crossed) {
      path(c, "M-11 8Q-4 8 0 0T11 -8M-11 -8L-6 -7M6 7L11 8", void 0, col, 3.6);
    } else {
      line2(c, -11, -6, 11, -6, col, 3.6);
      line2(c, -11, 6, 11, 6, col, 3.6);
    }
    c.restore();
  }
  function yard(v, a) {
    const { c, w, h, t, portrait } = v;
    const { width, height, x, y, dx, at: at2, lane, lever: point2 } = railLayout(v, a);
    const plan = a.plan;
    const col = a.first ? blue : light;
    const last = a.map.points.length;
    const k = clamp(dx / 92, 0.86, 1.15);
    const small = portrait ? 22 : 17;
    c.save();
    const rail2 = (c2, i, row, next) => {
      const xa = at2(i), xb = at2(i + 1), ya = lane(row), yb = lane(next);
      c2.moveTo(xa, ya);
      c2.lineTo(xa + dx * 0.23, ya);
      c2.bezierCurveTo(xa + dx * 0.476, ya, xa + dx * 0.595, yb, xa + dx * 0.844, yb);
      c2.lineTo(xb, yb);
    };
    const stroke = (c2, width2, color) => {
      c2.lineWidth = width2;
      c2.strokeStyle = color;
      c2.stroke();
    };
    fixed(v, "line", "station" + a.stage, (b) => {
      const c2 = b.c;
      const frame = still(b, "line", 0.46, 0.54, 1.1);
      box(c2, 0, 0, w, h, "#030e22bd");
      ticket(c2, x + 3, y + 7, width, height, 22, "#030919", ink, 6);
      ticket(c2, x, y, width, height, 23, ramp(c2, y, y + height, "#29515e", "#102c3d", "#0a1e30"), ink, 8);
      ticket(c2, x, y, width, height, 23, void 0, gold, 2.7);
      ticket(c2, x + 7, y + 7, width - 14, height - 14, 19, void 0, "#c78d54", 1.2);
      grain(c2, x + 10, y + 12, width - 20, height - 24, 0.075);
      for (let i = x + 33; i < x + width - 25; i += 26) line2(c2, i, y + 16, i, y + height - 16, "#bbe3df14");
      for (let i = y + 22; i < y + height - 20; i += 26) line2(c2, x + 16, i, x + width - 16, i, "#bbe3df14");
      for (const xx of [x + 26, x + width - 26]) {
        for (const yy of [y + 26, y + height - 26]) {
          disc(c2, xx, yy, 6.3, bronze, gold, 1.6);
          line2(c2, xx - 3, yy + 3, xx + 3, yy - 3, ink, 2.6);
        }
      }
      for (let row = 0; row < a.map.lines; row++) {
        const yy = lane(row);
        line2(c2, x + 20, yy, x + width - 20, yy, "#08141d", 16);
        for (let q = x + 28; q < x + width - 20; q += 12) line2(c2, q, yy - 5, q, yy + 5, "#385368", 3.6);
        for (const s of [-1, 1]) line2(c2, x + 20, yy + s * 5, x + width - 20, yy + s * 5, "#8397a3", 1.35);
      }
      a.map.points.forEach((low, i) => {
        for (let j = 0; j <= 1; j++) {
          c2.beginPath();
          rail2(c2, i, low + j, low + 1 - j);
          stroke(c2, 10.4, "#081622");
          stroke(c2, 2.1, "#7b8c9d");
        }
      });
      return frame;
    });
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.rect(x, y, width, height);
    c.clip("evenodd");
    sparks(v, 98, 31);
    c.restore();
    let text = a.first ? "SHADOW" : "NIGHT EXPRESS";
    if (a.journey) text = a.first ? "RECORDING" : "BOTH TRAINS MOVING";
    if (a.win || a.done) text = "LINE CLEAR";
    const n = a.goals.filter((g) => g >= 0).length;
    const hits = a.goals.filter((g, i) => g >= 0 && plan[i] === g).length;
    label(
      c,
      text + "    /    " + hits + " OF " + n + " SIGNALS",
      w * 0.5,
      y + 34,
      small,
      col,
      "center",
      900,
      "Dispatch",
      1.9
    );
    const pathRail = (route, color, ghost) => {
      let row = a.map.start;
      c.beginPath();
      c.moveTo(x + 24, lane(row));
      c.lineTo(at2(0), lane(row));
      for (let i = 0; i < last; i++) {
        rail2(c, i, row, route[i]);
        row = route[i];
      }
      c.lineTo(x + width - 23, lane(row));
      stroke(c, ghost ? 8 : 11.5, "#021620cd");
      stroke(c, ghost ? 4 : 6, color);
      c.save();
      c.setLineDash([14, 21]);
      c.lineDashOffset = -t * 37;
      stroke(c, ghost ? 1.5 : 2.5, paper);
      c.restore();
    };
    if (!a.first) pathRail(a.shadow, "#32cabf", true);
    pathRail(plan, col, false);
    for (let i = 0; i < last; i++) {
      const x2 = at2(i + 1);
      for (const [goal, color, actual, locked] of [
        [a.map.blue[i], blue, a.first ? plan : a.shadow, !a.first],
        [a.map.gold[i], gold, plan, a.first]
      ]) {
        if (goal < 0) continue;
        const source = color === blue;
        const live = actual[i] === goal && (source || !a.first);
        if (locked && a.first) c.globalAlpha = 0.37;
        if (a.blocked === i && !locked) {
          const r = 26 + Math.sin(t * 10) * 2.5;
          disc(c, x2, lane(goal), r, void 0, red, 3.5);
        }
        platform(c, x2, lane(goal), color, live, source, k, source && !a.first);
        c.globalAlpha = 1;
      }
      const lo = a.map.points[i], sel = i === a.selected && a.canEdit;
      lever(c, point2(i), lane(lo + 0.5), !!a.toggles[i], sel, i === (a.assist ? a.suggest() : -1), t, k);
      const centered = point2(i);
      const y0 = y + height - 34;
      ticket(c, centered - 17, y0 - 15, 34, 30, 4, sel ? light : ink, sel ? paper : "#627481", 1.6);
      label(c, String(i + 1), centered, y0, small, sel ? ink : ivory);
    }
    const car = (route, blueprint) => {
      const u = a.win || a.done ? last + 0.85 : a.journey;
      const i = Math.min(last, Math.floor(u));
      const r = i === 0 ? a.map.start : route[i - 1], b = i < last ? route[i] : r;
      const q = clamp((u - i - 0.23) / 0.614, 0, 1);
      const fall = q * q * (3 - 2 * q);
      const yy = lane(mix(r, b, fall));
      const xx = at2(Math.min(last + 0.6, u));
      c.save();
      c.translate(xx, yy - 4);
      if (a.journey && i < last && r !== b) c.rotate(Math.sin(q * Math.PI) * Math.sign(b - r) * 0.49);
      trainBody(c, 0, 0, k * (portrait ? 0.61 : 0.74), blueprint);
      c.restore();
    };
    if (!a.first && a.journey) car(a.shadow, true);
    car(plan, a.first);
    c.restore();
    shade(v, 0.6);
  }

  // src/dials.ts
  function dialFit(v) {
    return {
      x: v.w * 0.5,
      y: v.h * (v.portrait ? 0.457 : 0.459),
      scale: Math.min(v.w * 0.362, v.h * 0.299) / 222
    };
  }
  function fixedDial(v, scene) {
    const { c, w, h, portrait } = v;
    const warm = scene === "engine";
    const frame = still(v, scene, 0.5, 0.51, 1.05);
    box(c, 0, 0, w, h, warm ? "#2709149b" : "#03192a9b");
    shade(v, 0.85);
    const { x, y, scale } = dialFit(v);
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    if (!portrait) {
      for (let s = -1; s <= 1; s += 2) {
        c.save();
        c.scale(s, 1);
        const metal2 = ramp(c, -64, 60, "#491d20", "#edc073", "#763a28", "#eb9745", "#2c1320");
        path(c, "M99 -129L300 -81L379 -22H800V22H379L300 81L99 129Z", metal2, ink, 5);
        path(c, "M100 -98L273 -76L371 -13H800V13H371L273 76L100 98Z", "#132632", ink, 3);
        line2(c, 317, 0, 770, 0, "#c9813c", 3.8);
        for (let i = 0; i < 10; i++) gem(c, 390 + 41 * i, 0, 5, gold, ink, 1.25);
        c.restore();
      }
    }
    const copper2 = ramp(c, -228, 224, "#8f4527", paper, "#eda44e", "#713b2a", "#f2ba65", "#b7672c", "#ffd486");
    disc(c, 0, 6, 232, "#0d111e", ink, 7);
    disc(c, 0, 0, 230, copper2, ink, 3.3);
    disc(c, 0, 0, 219, "#142232", "#734128", 3);
    for (let i = 0; i < 72; i++) {
      c.rotate(TAU / 72);
      line2(c, 0, -211, 0, -216, i % 3 === 0 ? ivory : "#9a653a", i % 3 === 0 ? 3.4 : 2);
    }
    disc(c, 0, 0, 207, ramp(c, -210, 202, warm ? "#471325" : "#17414c", "#061d2c", "#080e1c"), gold, 2.8);
    disc(c, 0, 0, 202, void 0, "#b67d42", 1);
    c.save();
    c.beginPath();
    c.arc(0, 0, 199, 0, TAU);
    c.clip();
    grain(c, -205, -205, 410, 410, 0.084);
    c.restore();
    if (warm) {
      for (let i = 0; i < 60; i++) {
        c.save();
        c.rotate(i * TAU / 60);
        line2(
          c,
          0,
          -199,
          0,
          i % 5 === 0 ? -161 : -185,
          i % 5 === 0 ? "#eeba62" : "#8d6d5c",
          i % 5 === 0 ? 3.2 : 1.45
        );
        c.restore();
        if (i % 5 === 0) {
          const p = point(139, i * TAU / 60);
          label(c, romanHours[i / 5], p.x, p.y, 18, "#f2c58d", "center", 700, "Ledger");
        }
      }
      arc(c, 181, 0, TAU, "#090b19", 23);
      arc(c, 180, 0, TAU, "#954f33", 1.7);
    }
    c.restore();
    return frame;
  }
  function backdrop(v, scene) {
    const { c, w, h, t, portrait } = v;
    const { x, y, scale } = dialFit(v);
    fixed(v, scene, "escapement", (b) => fixedDial(b, scene));
    c.save();
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.moveTo(x + 232 * scale, y);
    c.arc(x, y, 232 * scale, 0, TAU);
    c.clip("evenodd");
    sparks(v, 32, 59, 1.24, scene === "engine" ? "#ff9b53" : gold);
    if (!portrait) {
      c.translate(x, y);
      c.scale(scale, scale);
      for (let s = -1; s <= 1; s += 2) {
        c.save();
        c.scale(s, 1);
        cog(c, 251, 0, 79, 18, t * 0.24, "#c58642", "#5d3524");
        cog(c, 353, 0, 37, 12, -t * 0.36, "#e8c27e", "#654124");
        cog(c, 262, -95, 30, 10, -t * 0.43, "#f1be6a", "#7b442e");
        c.restore();
      }
    }
    c.restore();
    c.translate(x, y);
    c.scale(scale, scale);
  }
  function point(r, a) {
    return { x: r * Math.sin(a), y: -r * Math.cos(a) };
  }
  function arc(c, r, from, to, color, width) {
    c.beginPath();
    c.arc(0, 0, r, from - TAU / 4, to - TAU / 4);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function knock(v, a) {
    const { c, t } = v;
    backdrop(v, "archive");
    const cc = a.listening ? cyan : gold;
    const angle = a.phase * TAU / 8;
    for (let i = 0; i < 8; i++) {
      const hit = a.lit.has(i), lit = a.pattern.includes(i);
      const alpha = (i + 0.5) * TAU / 8;
      c.save();
      c.rotate(i * TAU / 8);
      line2(c, 0, -98, 0, -195, "#659190", 1.3);
      c.restore();
      const glowNow = i === a.last ? Math.max(a.struck / 0.28, a.spark / 0.32) : 0;
      const col = hit ? cyan : lit ? cc : "#6a8697";
      const p = point(159, alpha);
      const live = a.step === i;
      if (lit) {
        arc(c, 192, i * TAU / 8 + 0.092, (i + 1) * TAU / 8 - 0.092, col, live ? 5 : 2.5);
        arc(c, 117, i * TAU / 8 + 0.1, (i + 1) * TAU / 8 - 0.1, col, 2.4);
        if (live && !a.listening || glowNow) {
          glow(c, p.x, p.y, 77, col, 0.64 + 0.32 * glowNow);
        }
        if (glowNow > 0) {
          c.save();
          c.globalAlpha = glowNow;
          disc(c, p.x, p.y, 30 + 30 * (1 - glowNow), void 0, col, 4 * glowNow);
          c.restore();
        }
        disc(c, p.x, p.y, 28.4, "#031722", ink, 3.5);
        disc(c, p.x, p.y, 26, hit || live && lit ? col : "#172837", col, 2.77);
        const pen = hit || live && lit ? ink : col;
        if (hit) {
          c.save();
          c.translate(p.x, p.y);
          path(c, "M-10 1L-2 9L12 -9", void 0, ink, 4);
          c.restore();
        } else {
          star(c, p.x, p.y, 16, pen, 0.92);
          disc(c, p.x, p.y, 3, lit ? ink : ivory);
        }
      } else {
        disc(c, p.x, p.y, 13, ink, col, 1.4);
        disc(c, p.x, p.y, 5, live ? ivory : "#5c7b80");
      }
      const u = point(101, alpha);
      label(c, String(i + 1), u.x, u.y, 15, lit ? ivory : "#638388");
    }
    c.save();
    c.rotate(angle);
    path(c, "M0 -191L16 -110H-16Z", "#fff2bd39");
    hand(c, 0, 197, 6, ivory, ink);
    c.restore();
    const pointer = point(192, angle);
    glow(c, pointer.x, pointer.y, 27, ivory, 0.76);
    disc(c, pointer.x, pointer.y, 7.55, ivory, ink, 2.6);
    disc(c, 0, 0, 84, "#0d1722", gold, 2.3);
    disc(c, 0, 0, 77, ink, "#956431", 1.5);
    const face = a.wrong ? "#fc7657" : a.spark || a.closing ? cyan : cc;
    label(
      c,
      a.closing ? "OPEN" : a.listening ? "LISTEN" : a.wrong ? "WAIT" : "ANSWER",
      0,
      -22,
      17.2,
      face,
      "center",
      900,
      "Dispatch",
      1.14
    );
    label(c, a.lit.size + " / " + a.pattern.length, 0, 9, 26, ivory, "center", 700, "Ledger");
    for (let i = 0; i < 3; i++)
      gem(
        c,
        -21 + 21 * i,
        44,
        5.3,
        i < a.stage || a.closing && i === a.stage ? gold : i === a.stage ? cyan : ink,
        gold,
        1.4
      );
    if (a.wrong > 0) disc(c, 0, 0, 89, void 0, red, 4 * a.wrong / 0.36);
    c.restore();
    if (v.w / v.h > 1.21) {
      const offset = Math.min(v.w * 0.234, 320);
      const words = ["Could I have", "one more minute", "with my sister?"];
      for (let i = 0; i < 3; i++)
        if (i < a.stage + (a.closing ? 1 : 0)) {
          c.save();
          c.translate(v.w * 0.5 + offset + 89, v.h * 0.31 + i * 69 + Math.sin(t + i) * 2);
          c.rotate(-0.062 + 0.05 * i);
          const scale = Math.min((v.w * 0.5 - offset - 30) / 221, 1);
          c.scale(scale, scale);
          ticket(c, -110, -24, 220, 48, 5, "#ffe4a9", ink, 3);
          label(c, words[i], 0, 1, 20, ink, "center", 700, "Ledger");
          c.restore();
        }
    }
  }
  function marker(c, a, angle, ghost, t) {
    const p = point(182, angle);
    const tint = ghost ? cyan : paper;
    c.save();
    c.translate(p.x, p.y);
    if (ghost) c.globalAlpha = 0.76;
    if (!ghost && a.grace > 0 && t) c.globalAlpha = 0.86 + Math.cos(t * 31) * 0.14;
    glow(c, 0, 0, 62, ghost ? cyan : red, 0.62);
    disc(c, 0, 0, 25, ghost ? "#083340" : "#94192b", ink, 5);
    disc(c, 0, 0, 24, void 0, tint, 1.8);
    c.scale(0.627, 0.627);
    courier(
      c,
      {
        x: 0,
        y: 38,
        vx: a.speed * 123,
        vy: 0,
        gait: a.time * 18,
        idle: t,
        grounded: true,
        stretch: 0,
        dash: 0,
        dir: a.speed < 0 ? -1 : 1
      },
      t,
      ghost
    );
    c.restore();
  }
  function duel(v, a) {
    const { c, t, quiet } = v;
    backdrop(v, "engine");
    if (a.collected) arc(c, 218, 0, TAU * a.collected / 12, cyan, 5);
    if (a.destination !== void 0 && !a.done) {
      const dest = point(181, a.destination);
      disc(c, dest.x, dest.y, 31, void 0, ivory, 1.7);
    }
    const locked = a.latch > 0;
    const jaws = locked || a.strike > 0;
    const caught = !!a.flinch;
    const trapped = a.lured || a.strike > 0 && !caught;
    const focus = trapped ? cyan : red;
    const pulse = 1 - a.beat;
    if (!a.done) {
      const setup = !locked && (a.chapter === 1 || a.warning);
      c.save();
      c.rotate(a.hand);
      const wide = jaws ? 0.35 : setup ? 0.17 : 0.115;
      c.lineCap = "butt";
      if (jaws || setup || a.close < 0.63) {
        const half = wide + 0.12;
        for (let i = 0; i < 4; i++) arc(c, 132 + i * 22, -half, half, trapped ? "#35ffea32" : "#eb352d38", 24);
      }
      arc(c, 183, -wide, wide, trapped ? "#02efcf8a" : "#ff201d9a", 45);
      arc(c, 206, -wide, wide, trapped ? cyan : "#ff7760", 4.2);
      hand(c, 0, 229, 10, focus, trapped ? "#165a5e" : "#6c1721");
      line2(c, 0, -64, 0, -213, "#fff0b0", 2.6);
      glow(c, 0, -205, 57 + pulse * 22, focus, 0.75);
      star(c, 0, -197, 10 + pulse * 3, paper);
      c.restore();
      if (a.onWatch) {
        const target = point(180, a.goal);
        const lift = a.active ? 1 : 1 - a.countdown;
        c.save();
        c.translate(target.x, target.y);
        if (a.active) glow(c, 0, 0, 61 + pulse * 18, gold, 0.55);
        disc(c, 0, 0, 32, "#351420", a.active ? gold : "#926447", 3);
        c.globalAlpha = 0.44 + 0.56 * lift;
        pocket(c, 0, 0, 23, t * 4);
        c.restore();
        const spark = point(239 + Math.sin(t * 9) * 4, a.goal);
        c.save();
        c.translate(spark.x, spark.y);
        c.rotate(a.goal);
        path(c, "M-9 -8H9L0 6Z", gold, ink, 2.8);
        c.restore();
        if (!a.active) {
          c.save();
          c.translate(target.x, target.y);
          arc(c, 32, 0, TAU * lift, ivory, 4);
          c.restore();
        }
      }
      if (locked) {
        const span = a.latch / a.duration;
        arc(c, 108, -Math.PI * span, Math.PI * span, focus, 6);
        arc(c, 100, -Math.PI * span, Math.PI * span, ivory, 1.4);
        const p = point(183, a.aim);
        if (!trapped) {
          const shade3 = point(178, a.shadow);
          c.save();
          c.translate(shade3.x, shade3.y);
          disc(c, 0, 0, 33 + pulse * 8, void 0, cyan, 3.3);
          glow(c, 0, 0, 87, cyan, 0.64);
          c.restore();
        }
        glow(c, p.x, p.y, 91, focus, 0.58);
      }
    }
    c.save();
    c.translate(0, -18);
    const scale = 0.525 - Math.min(0.15, a.spark * 0.3) + (locked && !trapped ? 0.04 * pulse : 0);
    c.scale(scale, scale);
    owl(c, t * 0.64, -10 * Math.cos(a.pos), true);
    c.restore();
    ticket(c, -91, 23, 182, 67, 14, "#081520", gold, 2.6);
    label(c, String(5 * a.collected).padStart(2, "0") + " / 60", 0, 46, 29, ivory, "center", 700, "Ledger");
    const state = caught ? "CAUGHT" : locked ? trapped ? "DECOY" : "SWAP NOW" : a.spark ? "+5 SEC" : a.chapter === 1 || a.warning ? "GET READY" : "SECONDS";
    label(
      c,
      state,
      0,
      73,
      13.5,
      trapped || a.spark ? cyan : caught || locked ? "#ff8760" : gold,
      "center",
      900,
      "Dispatch",
      2.1
    );
    const flash2 = Math.max(a.swap / 0.24, a.spark / 0.4);
    if (flash2 && !quiet) {
      const p = point(180, a.pos);
      c.save();
      c.globalAlpha = flash2 * 0.71;
      if (a.swap) line2(c, p.x, p.y, -p.x, -p.y, cyan, 5 * flash2);
      disc(c, p.x, p.y, 32 + (1 - flash2) * 42, void 0, cyan, 4 * flash2);
      c.restore();
    }
    marker(c, a, a.shadow, true, t);
    marker(c, a, a.pos, false, t);
    if (jaws) {
      const opening = locked ? a.latch / a.duration : 0;
      const kick = a.strike ? Math.sin(a.strike / 0.36 * Math.PI) : 0;
      c.save();
      c.rotate(a.aim);
      c.translate(0, -182);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.translate(27 + opening * 29 - kick * 10, 0);
        path(c, "M-6 -40 L16 -28 L19 -17 V18 L16 28 L-6 40 L4 20 L8 0 L4 -20 Z", gold, ink, 3.5);
        path(c, "M-4 -13L10 -7L11 0L10 7L-4 13L1 0Z", focus, ink, 2.2);
        disc(c, 15, 0, 4, ivory, ink, 2);
        c.restore();
      }
      if (a.strike) {
        c.globalAlpha = a.strike / 0.36;
        disc(c, 0, 0, 32 + 55 * (1 - c.globalAlpha), void 0, focus, 4);
        for (let i = 0; i < 8; i++) {
          c.rotate(TAU / 8);
          line2(c, 0, 44, 0, 62 + 16 * kick, ivory, 3);
        }
      }
      c.restore();
    }
    c.restore();
    if (a.flinch && !quiet) box(c, 0, 0, v.w, v.h, "#f8442624");
  }
  function stamp(v, a) {
    const { w, h, c, t, quiet } = v;
    const scale = quiet ? 1 : 1 + 0.36 * clamp(1 - a.done * 6, 0, 1);
    const m = clamp(a.done * 8, 0, 1);
    c.save();
    c.globalAlpha = m;
    box(c, 0, 0, w, h, "#06131e83");
    c.translate(w * 0.5, h * 0.46);
    c.rotate(-0.074);
    c.scale(scale, scale);
    const text = {
      0: "Delivered",
      1: a.id === 1 && a.encore ? a.score + " / 60" : "Off duty",
      2: "Line clear",
      3: "Unsealed",
      5: "Withdrawn"
    }[a.id];
    ticket(c, -218, -77, 436, 154, 18, "#ffedbc", ink, 6);
    ticket(c, -207, -66, 414, 132, 12, void 0, "#aa341f", 2.8);
    label(c, text.toUpperCase(), 0, -11, 42, "#a91e19", "center", 900, "Dispatch", 3.7);
    const quality = a.id === 1 && a.encore ? a.helped ? "ASSISTED SHIFT" : a.duets === 30 ? "PERFECT DUET" : a.duets + " / 30 IN UNISON" : a.helped || a.faults ? "POSTMARK EARNED" : "PERFECT POSTMARK";
    label(c, quality, 0, 34, 17, ink, "center", 900, "Dispatch", 1.5);
    for (const s of [-1, 1]) star(c, 133 * s, 33, 9, "#ac2018", 1);
    c.restore();
    if (!quiet) {
      c.save();
      c.globalAlpha = 1 - clamp(a.done / 1.5, 0, 1);
      for (let i = 0; i < 58; i++) {
        const x = w * 0.5 + Math.cos(i * 3.061) * a.done * (i * 7 + 135);
        const y = h * 0.45 + a.done * Math.sin(i * 3.061) * (i * 7 + 135) + 110 * a.done * a.done;
        star(c, x, y, 4 + i % 9, gold, 0.69 + 0.27 * Math.sin(t * 2));
      }
      c.restore();
    }
  }
  function paintEncounter(v, a, scheme) {
    switch (a.id) {
      case 0:
        post(v, a);
        break;
      case 1:
        press(v, a, scheme);
        break;
      case 2:
        yard(v, a);
        break;
      case 3:
        knock(v, a);
        break;
      case 5:
        duel(v, a);
        break;
    }
    if (a.done > 0) stamp(v, a);
  }

  // src/theatre.ts
  var el = (name) => document.getElementById(name);
  var keys = {
    dash: ["Shift", "X"],
    echo: ["E", "Y"],
    jump: ["Space", "A"],
    swap: ["Q", "B"],
    left: ["←", "←"],
    right: ["→", "→"]
  };
  function control(op, name, scheme, pic, secondary = false) {
    return '<button type="button" data-hold="' + op + '" aria-label="' + name + '" class="play-key' + (secondary ? " minor" : "") + '">' + (scheme === "touch" ? pic ? icon(pic) : "" : "<kbd>" + keys[op][Number(scheme === "pad")] + "</kbd>") + (op === "left" || op === "right" ? "" : "<span>" + name + "</span>") + "</button>";
  }
  var Theatre = class {
    constructor(stage) {
      this.stage = stage;
      this.root = el("transmission");
      this.title = el("scene-label");
      this.desk = el("desk");
      this.strip = el("stage-strip");
      this.hint = el("direction");
      this.captions = el("subtitles");
      this.lastCaption = "";
      this.last = "";
      this.lastTitle = "";
      this.lastHint = "";
    }
    bindCaption(panel2) {
      if (this.captions.parentElement !== panel2) panel2.append(this.captions);
    }
    set(d) {
      if (!d) {
        releasePrint();
        releaseRail();
      }
      this.director = d;
      this.turnAngle = void 0;
      this.root.hidden = !d;
      this.last = this.lastTitle = this.lastHint = "";
      this.title.textContent = this.desk.textContent = this.hint.textContent = "";
      this.captions.hidden = true;
      this.lastCaption = "";
    }
    point(x, y, drag = false) {
      const d = this.director;
      if (!d) return null;
      if (d.phase === "wind") {
        const v = this.view;
        if (v) {
          const dx = x / v.unit - v.w / 2, dy = y / v.unit - v.h * (v.portrait ? 0.43 : 0.457);
          const angle = Math.atan2(dx, -dy);
          if (Math.hypot(dx, dy) > 58) {
            if (drag && this.turnAngle !== void 0) {
              const turned = distance(this.turnAngle, angle);
              if (turned > 0 && turned < 1.7) d.turn(turned / TAU);
            }
            this.turnAngle = angle;
          } else this.turnAngle = void 0;
        }
        return "echo";
      }
      if (d.phase !== "encounter" || !d.act) return null;
      const a = d.act;
      if (a.id === 1 && this.view) return drag ? null : touchDie(this.view, x, y);
      if (a.id === 2 && this.view) {
        const i = touchLever(this.view, a, x, y);
        if (i >= 0) a.change(i);
        return null;
      }
      if (a.id === 5 && this.view) {
        const v = this.view;
        const fit = dialFit(v);
        const dx = (x / v.unit - fit.x) / fit.scale, dy = (y / v.unit - fit.y) / fit.scale;
        const r = Math.hypot(dx, dy);
        if (a.latch || a.warning || a.chapter === 1) return drag ? null : "swap";
        if (r > 104 && r < 271) {
          const angle = Math.atan2(dx, -dy);
          if (!drag && Math.abs(distance(a.goal, angle)) > 0.29 && Math.abs(distance(angle, a.shadow)) < 0.24)
            return "swap";
          a.steer(angle);
          return "rim";
        }
        const f = x / this.view.unit / this.view.w;
        if (f < 0.31) return "left";
        if (f > 0.69) return "right";
      }
      return drag ? null : "jump";
    }
    paint(d, o, scheme) {
      const v = this.view = viewport(this.stage, d.age, o.reduced);
      const c = v.c;
      c.save();
      if (d.phase === "release" && d.elapsed >= 10.92) dispatch(v, (d.elapsed - 10.92) / 1.08);
      else if (d.phase === "encounter" && d.act) paintEncounter(v, d.act, scheme);
      else film(v, d);
      c.restore();
      this.interface(d, scheme);
    }
    interface(d, scheme) {
      const a = d.act, game = d.phase === "encounter" && !!a, active = game || d.phase === "wind";
      const signature = d.phase + "-" + d.chapter + "-" + scheme + (game && a.id === 2 ? "-" + a.first : "") + (game && a.id === 1 ? "-" + this.view?.w + "-" + this.view?.h : "");
      const show = signature !== this.last;
      let heading = d.title;
      let info = game ? "HEIST" : d.chapter === 0 ? "PROLOGUE" : d.chapter === 5 ? "FINALE" : "CHAPTER " + roman[d.chapter];
      const hide = !active || !!a?.done;
      if (hide !== this.strip.hidden) this.strip.hidden = hide;
      this.strip.classList.toggle("feint", !!(game && a.id === 5 && a.latch && !a.lured));
      let hint = "", cmd = "";
      const button2 = (op, name, icon2, minor = false) => control(op, name, scheme, icon2, minor);
      if (d.phase === "wind") {
        info = "Kit  ·  Night courier";
        heading = "One minute due";
        hint = scheme === "touch" ? "Turn the watch backwards or hold below" : "Wind the watch back";
        if (show) cmd = button2("echo", "Hold to steal the minute", "echo");
        this.strip.style.setProperty("--charge", d.lever * 100 + "%");
      } else if (game) {
        if (a.id === 0) {
          info = "Seals  ·  " + a.seals + " / " + a.posts.length;
          hint = a.returning > 0 ? "A missed seal winds back. Swap now." : !a.seals ? "Deliver Nell’s letter through the gold seals" : a.road !== a.target?.road ? "Swap with your shadow to catch the seal" : "Stay on the gold line";
          if (show) cmd = button2("swap", "Swap", "swap");
        } else if (a.id === 1) {
          if (!this.view) return;
          info = "Seconds  ·  " + a.score + " / " + a.total;
          hint = a.recording ? "Punch either gold card as it crosses the line" : a.repair ? "Finish the remaining gold cards" : a.focus && a.focus.first < 0 ? "No echo here. Punch both cards." : a.encore ? "Punch gold as the blue diamond crosses the line" : "Your echo takes blue. Punch the gold card.";
          if (scheme === "touch") hint = hint.replace("Punch either", "Tap either").replace("Punch", "Tap");
          if (show) {
            const { w, h } = this.view;
            const { x, step, width, keyY, cap } = platen(this.view);
            cmd = dies.map((key2, i) => {
              const name = scheme === "keys" ? keycaps[i] : scheme === "pad" ? padcaps[i] : String(i + 1);
              const css = "left:" + (x + i * step) / w * 100 + "%;top:" + (keyY - cap * 0.5) / h * 100 + "%;width:" + width / (4 * w) * 100 + "%;height:" + cap / h * 100 + "%";
              return '<button type="button" data-hold="' + key2 + '" class="die-pad" aria-label="Punch ' + name + '" style="' + css + '"></button>';
            }).join("");
          }
        } else if (a.id === 2) {
          info = "Junction  ·  " + (a.stage + 1) + " / 3";
          hint = a.journey ? a.first ? "Recording your shadow’s route" : "The shadow opens the line" : a.win ? "Passengers aboard" : a.failed ? "Missed a signal. Try switch " + (a.selected + 1) + "." : a.wrong < 0 ? "All signals lit. Send the train." : a.first ? "Cross the blue diamonds with your shadow" : "Follow the gold circles beside your shadow";
          if (show)
            cmd = button2("left", "Previous switch", "left", true) + button2("right", "Next switch", "right", true) + button2("jump", "Switch", "swap", true) + button2("echo", a.first ? "Record" : "Depart", "play");
        } else if (a.id === 3) {
          info = "Lock  ·  " + (a.stage + 1) + " / 3";
          hint = a.closing ? "The drawer is opening" : a.listening ? "Listen first. Remember the lit beats." : a.bar > 1 ? "Fill the missing beats as the hand passes" : "Knock when the hand crosses gold";
          if (show) cmd = button2("jump", "Knock", "star");
        } else {
          info = "Stolen time  ·  " + a.collected * 5 + " / 60";
          hint = a.flinch ? "Caught! Try again." : a.lured ? "The owl took the bait!" : a.latch ? "Swap now! Leave your shadow in the claws." : a.chapter === 1 || a.warning ? "Wait for the claws, then swap" : a.chapter === 2 ? "The hand reversed. Take a watch, then escape." : a.collected ? "Swap across the dial to dodge red" : scheme === "touch" ? "Tap a gold watch to run to it" : "Circle the dial to take the gold watches";
          if (show)
            cmd = button2("left", "Counterclockwise", "left", true) + button2("swap", "Swap", "swap") + button2("right", "Clockwise", "right", true);
        }
      }
      if (show) {
        this.last = signature;
        this.root.dataset.phase = game ? "act-" + a.id : d.phase;
        this.desk.innerHTML = cmd;
      }
      if (hint !== this.lastHint) {
        this.lastHint = hint;
        this.hint.textContent = hint;
      }
      if (info + heading !== this.lastTitle) {
        this.title.innerHTML = "<span>" + info + "</span><strong>" + heading + "</strong>";
        this.lastTitle = info + heading;
      }
      const state = this.root.dataset;
      const level = String(d.stage);
      const ready = game && a.id === 2 ? String(a.wrong < 0) : "";
      const complete = String(!!a?.done);
      if (state.stage !== level) state.stage = level;
      if (state.ready !== ready) state.ready = ready;
      if (state.complete !== complete) state.complete = complete;
    }
    caption(sound, mode, o) {
      const d = this.director;
      const key2 = sound.radio.speaking;
      const narrator = d?.caption || "";
      let text = narrator, caller = "", tag = "";
      if (key2 && (o.subtitles || o.mute || !o.voices || !sound.radio.audible || !sound.radio.supported)) {
        const entry = lines[key2];
        text = entry[3];
        tag = entry[2];
        caller = tag === "Owl" ? "The Brass Owl" : mode === "home" ? "Night wire" : "Nell";
      }
      if (mode === "off" || !text) {
        if (!this.captions.hidden) this.captions.hidden = true;
        this.lastCaption = "";
        return;
      }
      const spot = d?.phase === "encounter" || d?.phase === "wind" ? "act" : mode;
      const now = spot + caller + text;
      if (this.lastCaption === now) return;
      this.lastCaption = now;
      this.captions.hidden = false;
      this.captions.dataset.spot = spot;
      this.captions.dataset.speaker = tag;
      this.captions.querySelector(".words").textContent = text;
      this.captions.querySelector(".caller").hidden = !caller;
      this.captions.querySelector(".caller i").textContent = caller;
    }
  };

  // src/main.ts
  var id = (name) => document.getElementById(name);
  var root = id("game");
  var mainMenu = id("menu");
  var shade2 = id("shade");
  var dialog = id("dialog");
  var tools = id("tools");
  picture("title", id("poster"));
  picture("lettering", id("logo"));
  var Game = class {
    constructor() {
      this.book = new Notebook();
      this.sound = new Sound(this.book.options);
      this.input = new Controls(
        (k) => this.control(k),
        () => this.sound.unlock()
      );
      this.stage = new Stage(id("stage"));
      this.theatre = new Theatre(this.stage);
      this.monologue = [];
      this.speechTime = 0;
      this.first = true;
      this.heard = /* @__PURE__ */ new Set();
      this.lastFail = 0;
      this.blocked = false;
      this.page = "home";
      this.chapter = this.book.data.current;
      this.world = null;
      this.scheme = "keys";
      this.ending = "share";
      this.letter = 0;
      this.last = 0;
      this.presented = 0;
      this.elapsed = 0;
      this.remainder = 0;
      this.over = 0;
      this.dirty = false;
      this.stack = [];
      this.keyboard = false;
      this.busy = false;
      this.announcement = "";
      this.lastSave = 0;
      this.panelFired = 0;
      this.lastLetter = -1;
      this.frame = (now) => {
        requestAnimationFrame(this.frame);
        if (document.hidden) return;
        this.input.gamepad();
        if (this.sound.blocked !== this.blocked) this.toolbar();
        const dt = Math.min(this.page === "play" ? 0.1 : 0.2, Math.max(0, (now - this.last) / 1e3));
        const seconds = this.last ? dt : 0;
        this.last = now;
        const radio = this.sound.radio;
        const active = this.page === "play" || this.page === "home" || this.page === "reel";
        const talking = this.page === "choice" || this.page === "ending";
        if ((active || talking) && (this.page !== "home" || radio.audible)) radio.step(seconds);
        if (this.page === "home" && radio.audible && radio.primed && !this.busy || talking) {
          this.speechTime += seconds;
          if (this.monologue.length && this.speechTime >= this.monologue[0][0]) {
            const [t, l] = this.monologue.shift();
            radio.say(l, this.speechTime - t);
          }
        }
        const stamp2 = performance.now();
        if (this.page === "play" || this.page === "reel")
          this.stage.paceFrame(seconds && this.presented ? (stamp2 - this.presented) / 1e3 : 0);
        this.presented = stamp2;
        if (active) {
          this.elapsed += seconds;
          if (this.page === "reel") this.sequenceStep(seconds);
          else this.advance(seconds);
          this.paint(seconds);
          this.sound.step(this.world);
        }
        if (this.afterword) this.afterword.paint(this.speechTime, this.book.options.reduced);
        this.theatre.caption(
          this.sound,
          this.page === "reel" || this.page === "play" || this.page === "home" || this.page === "choice" || this.page === "ending" ? this.page : "off",
          this.book.options
        );
      };
      this.bind();
      this.sound.prime();
      this.input.bindSequence(this.theatre.root, (x, y, drag) => this.theatre.point(x, y, drag));
      this.show("home");
      window.requestAnimationFrame(this.frame);
      if (document.fonts)
        void Promise.allSettled(
          ["400 16px Letter", "italic 400 16px Letter", "700 16px Ledger"].map(
            (face) => document.fonts.load(face)
          )
        );
      const next = this.book.data.current;
      Promise.all([ensureArt("title"), ensureArt("lettering")]).then(() => {
        picture(firstArt[next]);
        picture(districts[next].art);
      });
    }
    bind() {
      window.addEventListener("resize", () => this.resize());
      window.visualViewport?.addEventListener("resize", () => this.resize());
      window.addEventListener("blur", () => {
        if (this.page === "play" || this.page === "reel") this.pause();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          if (this.page === "play" || this.page === "reel") this.pause();
          this.store();
          this.input.clear();
        }
        this.sound.visibility(document.hidden);
        this.last = 0;
      });
      window.addEventListener("pagehide", () => this.store());
      document.addEventListener("fullscreenchange", () => {
        this.toolbar();
        this.resize();
      });
      root.addEventListener("pointerdown", () => this.keyboard = false, true);
      root.addEventListener("pointerover", (e) => {
        const b = e.target.closest("button[data-do]");
        if (e.pointerType === "mouse" && b && !b.contains(e.relatedTarget))
          this.sound.ui("hover");
      });
      root.addEventListener("click", (e) => {
        const b = e.target.closest("[data-do]");
        if (!b || b.disabled) return;
        this.do(b.dataset.do);
      });
      shade2.addEventListener("click", (e) => {
        if (e.target === shade2 && ["settings", "journal", "how", "chapters"].includes(this.page)) this.goBack();
      });
      dialog.addEventListener("input", (e) => {
        const slider2 = e.target;
        const name = slider2.dataset.adjust;
        if (name !== "ambience" && name !== "volume" && name !== "music" && name !== "voices") return;
        this.book.options[name] = slider2.valueAsNumber / 100;
        if (slider2.valueAsNumber > 0 && this.book.options.mute) {
          this.book.options.mute = false;
          const b = dialog.querySelector('[data-do="toggle-mute"]');
          b.setAttribute("aria-checked", "false");
          b.querySelector("i").textContent = "Off";
          this.sound.unlock();
        }
        slider2.style.setProperty("--volume", slider2.value + "%");
        slider2.nextElementSibling.textContent = slider2.value;
        this.sound.mix();
        this.book.saveOptions();
      });
      dialog.addEventListener("change", () => this.sound.ui("select"));
      root.addEventListener("contextmenu", (e) => e.preventDefault());
      window.addEventListener("keydown", (e) => {
        if (e.code === "Tab") {
          e.preventDefault();
          this.keyboard = true;
          this.focusMove(e.shiftKey ? -1 : 1);
        }
      });
    }
    resize() {
      this.stage.resize();
      this.paint(0);
    }
    announce(s) {
      if (s === this.announcement) return;
      this.announcement = s;
      id("announcer").textContent = s;
    }
    store() {
      if (this.world && !this.world.finished) {
        this.book.record(this.world);
        this.lastSave = this.elapsed;
        this.dirty = false;
      }
    }
    buttons() {
      const group = this.page === "home" ? root : this.page === "play" || this.page === "reel" ? tools : dialog;
      return Array.from(
        group.querySelectorAll("button:not([disabled]):not([data-hold]),input")
      ).filter((el2) => el2.offsetWidth > 0 && el2.offsetHeight > 0);
    }
    focusMove(dir) {
      const list = this.buttons(), active = document.activeElement;
      if (!list.length) return;
      const index = list.indexOf(active);
      const next = index < 0 ? dir > 0 ? 0 : list.length - 1 : (index + dir + list.length) % list.length;
      list[next].focus();
      this.sound.ui("hover");
    }
    acrossMap(active, dir) {
      if (this.page !== "chapters" || !active.closest(".journeys")) return false;
      const from = active.getBoundingClientRect();
      for (const b of dialog.querySelectorAll(".journeys button:enabled")) {
        const to = b.getBoundingClientRect();
        if (to.top >= from.bottom || to.bottom <= from.top || (to.left - from.left) * dir <= 1) continue;
        b.focus();
        this.sound.ui("hover");
        return true;
      }
      return false;
    }
    toolbar() {
      const live = this.page === "play" || this.page === "reel", o = this.book.options;
      this.input.pressOpen = this.page === "reel" && this.sequence?.act?.id === 1;
      this.blocked = this.sound.blocked;
      if (!live && this.page !== "home") {
        tools.hidden = true;
        return;
      }
      tools.hidden = false;
      const full = document.fullscreenElement;
      const expand = document.fullscreenEnabled ? tool("full", full ? "Exit full screen" : "Full screen", full ? "shrink" : "full") : "";
      const skip = this.page === "reel" && this.sequence?.phase !== "encounter";
      const listen = this.blocked && !o.mute;
      tools.innerHTML = (skip ? '<button data-do="skip" aria-label="Skip scene" title="Skip scene (Enter)" class="skip-film">Skip <span>»</span></button>' : "") + tool(
        listen ? "listen" : "sound",
        listen ? "Enable sound" : o.mute ? "Unmute sound" : "Mute sound",
        o.mute ? "mute" : "sound",
        listen && !live ? "Listen" : ""
      ) + (live ? tool("pause", "Pause (Esc)", "pause") : expand);
    }
    show(page) {
      this.page = page;
      const isMenu = page === "home", scene = page === "reel", live = page === "play" || scene, modal = !live && !isMenu;
      root.classList.toggle("live", live);
      root.classList.toggle("reduce", this.book.options.reduced);
      this.input.setPlaying(live, scene);
      this.theatre.set(scene ? this.sequence : void 0);
      this.toolbar();
      id("cover").hidden = !!this.world || !!this.sequence;
      id("home").hidden = !isMenu;
      shade2.hidden = !modal;
      if (isMenu) {
        mainMenu.innerHTML = home(this.book);
        id("home").classList.toggle("long", this.book.data.begun);
        id("home").classList.toggle("returning", this.book.data.begun && !this.book.data.opened);
      }
      if (page === "choice") {
        void this.sound.radio.warm("morning");
        picture("return");
        picture("dawn");
      }
      const lastPage = page === "choice" || page === "ending";
      shade2.classList.toggle("full-page", lastPage);
      this.afterword = void 0;
      if (modal) panel(dialog, this);
      else dialog.replaceChildren();
      if (lastPage) {
        const art2 = dialog.querySelector(".plate-art");
        this.afterword = new Afterword(art2, page === "ending" ? this.ending : void 0);
        this.theatre.bindCaption(art2);
      } else this.theatre.bindCaption(root);
      const focusable = this.buttons();
      const initial = focusable.find((el2) => el2.classList.contains("ticket")) || focusable.find((el2) => !el2.classList.contains("tool")) || focusable[0];
      if (this.keyboard && !live) initial?.focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      this.sound.screen(this.world?.map.id ?? this.sequence?.chapter ?? -1, !live);
      this.presentation(page);
      this.panelFired = performance.now();
      this.last = 0;
      this.remainder = 0;
      this.paint(0);
    }
    presentation(page) {
      const radio = this.sound.radio;
      const active = page === "play" || page === "reel" || page === "home" || page === "choice" || page === "ending" || page === "summary";
      radio.menu(!active, !active && !!(this.world || this.sequence));
      if (page === "play" || page === "reel") return;
      this.speechTime = 0;
      this.monologue = [];
      if (!this.world && !this.sequence) radio.clear();
      if (page === "home") {
        radio.clear();
        radio.score("overture", 20);
        radio.intimate(true);
        if (this.first && !this.book.data.opened)
          this.monologue = [
            [0.38, "night"],
            [5.1, "tonight"]
          ];
        this.first = false;
      } else if (page === "choice") {
        radio.clear();
        radio.score("glass", 17.9, true);
        radio.intimate(true);
        this.monologue = [
          [0.26, "watch"],
          [3.62, "crown"],
          [9.55, "break"]
        ];
      } else if (page === "ending") {
        radio.clear();
        radio.score("morning", 0, true);
        this.monologue = this.ending === "share" ? [
          [1.1, "write"],
          [5.35, "stay"]
        ] : [
          [0.78, "mayor"],
          [7.51, "breakfast"]
        ];
      } else if (page === "summary") radio.clear();
    }
    async screenPlay(mark, solo = false, toTitle = false) {
      if (this.busy || mark.chapter > 5 || mark.chapter < 0) return;
      if (mark.chapter === 5 ? !this.book.data.done[4] : mark.chapter > this.book.data.unlocked) return;
      this.busy = true;
      this.sound.radio.clear();
      const chapter3 = mark.chapter;
      const art2 = mark.phase === "encounter" ? ["line", "press", "line", "archive", "vault", "engine"][chapter3] : mark.phase === "memory" ? "files" : firstArt[chapter3];
      await Promise.all([ensureArt(art2), this.sound.radio.warm(openingScore[chapter3])]);
      this.world = null;
      this.stack = [];
      this.over = 0;
      this.chapter = Math.min(chapter3, 4);
      if (!solo) this.book.scene(mark);
      else if (mark.phase === "film" && chapter3 === 0) {
        this.book.data.opened = true;
        this.book.persist();
      }
      this.sequence = new Director(mark, this.sound, solo, toTitle);
      this.show("reel");
      this.busy = false;
      this.announce(this.sequence.title);
      if (chapter3 < 5) picture(districts[chapter3].art);
      if (chapter3 === 0) void this.sound.radio.warm("sky");
      if (chapter3 === 5) {
        picture("watch");
        void this.sound.radio.warm("glass");
      }
      if (document.hidden) this.pause();
    }
    leaveReel() {
      const d = this.sequence;
      if (!d || this.busy) return;
      if (d.solo || d.chapter === 5) this.sequence = void 0;
      this.sound.radio.clear();
      this.sound.radio.intimate(false);
      this.sound.radio.reverseTime(false);
      this.stack = [];
      if (d.solo) {
        this.sound.radio.score("overture", 20);
        this.chapter = this.book.data.current;
        this.show(d.toTitle ? "home" : "chapters");
      } else if (d.chapter === 5) {
        this.book.data.scene = null;
        this.book.data.choice = true;
        this.book.persist();
        this.show("choice");
      } else void this.enter(districts[d.chapter]);
    }
    toMenu() {
      this.store();
      this.sequence = void 0;
      this.sound.radio.reverseTime(false);
      this.world = null;
      this.stack = [];
      this.over = 0;
      this.chapter = this.book.data.current;
      this.show("home");
    }
    sub(page) {
      this.stack.push(this.page);
      if (page === "how") this.scheme = this.input.scheme;
      if (page === "journal") {
        const d = this.book.data.archive;
        let initial = 0;
        for (let i = 0; i < d.length; i++) for (const n of d[i]) initial = 3 * i + n;
        this.letter = this.lastLetter >= 0 ? this.lastLetter : initial;
      }
      this.show(page);
    }
    goBack() {
      if (this.page === "pause") {
        this.resume();
        return;
      }
      if (this.page === "play" || this.page === "reel") {
        this.pause();
        return;
      }
      if (this.page === "home") return;
      if (this.page === "ending") {
        this.show("summary");
        return;
      }
      const last = this.stack.pop();
      if (last === "home" || !last) this.toMenu();
      else this.show(last);
    }
    wipe() {
      if (this.book.options.reduced) return;
      id("curtain").classList.remove("wipe");
      void id("curtain").offsetWidth;
      id("curtain").classList.add("wipe");
    }
    readChapter(i) {
      if (i < 0 || i > this.book.data.unlocked) return;
      this.chapter = i;
      this.sub("story");
      this.sound.ui("page");
      picture(districts[i].art);
    }
    async enter(map, restart = false) {
      if (this.busy || map.id > this.book.data.unlocked) return;
      this.busy = true;
      await Promise.all([ensureArt(map.art), this.sound.radio.warm(music[map.id])]);
      this.sequence = void 0;
      this.sound.radio.clear();
      this.sound.radio.intimate(false);
      this.sound.radio.reverseTime(false);
      this.sound.radio.score(music[map.id]);
      this.heard.clear();
      this.lastFail = 0;
      this.chapter = map.id;
      this.world = new World(
        map,
        restart ? emptySlot() : this.book.slot(this.chapter),
        this.book.options.assist
      );
      this.stage.enter(this.world, this.book.rival(this.chapter));
      this.over = 0;
      this.stack = [];
      this.store();
      this.show("play");
      this.wipe();
      this.announce(map.name + ". Travel right to ring the bell.");
      const next = firstArt[this.chapter + 1];
      picture(next);
      this.busy = false;
      if (document.hidden) this.pause();
    }
    pause() {
      if (this.page === "reel" && this.sequence) {
        this.show("pause");
        return;
      }
      if (this.page !== "play" || !this.world || this.world.finished) return;
      this.store();
      this.show("pause");
    }
    resume() {
      if (this.sequence) {
        this.stack = [];
        this.show("reel");
        return;
      }
      if (!this.world || this.world.finished) return;
      this.stack = [];
      this.show("play");
    }
    retry() {
      if (this.sequence) {
        const d = this.sequence;
        const m = d.mark;
        if (d.phase !== "encounter") m.phase = "film";
        m.faults++;
        void this.screenPlay(m, d.solo, d.toTitle);
        return;
      }
      if (!this.world || this.world.finished) return;
      this.world.restart();
      this.resume();
    }
    endSequence(w) {
      this.stack = [];
      this.sound.ui("page");
      void this.screenPlay(location(w.map.id + 1));
    }
    toggle(name) {
      const settings2 = this.book.options;
      if (name === "volume" || name === "ambience" || name === "music" || name === "voices") return;
      settings2[name] = !settings2[name];
      if (name === "assist" && this.world) {
        this.world.assist = settings2.assist;
        if (settings2.assist) this.world.helped = true;
      }
      this.book.saveOptions();
      this.sound.unlock();
      this.sound.mix();
      this.toolbar();
      root.classList.toggle("reduce", settings2.reduced);
      const b = dialog.querySelector('[data-do="toggle-' + name + '"]');
      if (b) {
        b.setAttribute("aria-checked", String(settings2[name]));
        b.querySelector("i").textContent = settings2[name] ? "On" : "Off";
      }
    }
    fullscreen() {
      const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      p?.catch(() => this.announce("Full screen is not available in this window."));
    }
    control(cmd) {
      if (this.busy) return;
      this.keyboard = true;
      if (cmd === "full") {
        this.fullscreen();
        return;
      }
      if (cmd === "mute") {
        this.toggle("mute");
        return;
      }
      if (cmd === "back") {
        this.sound.ui("back");
        this.goBack();
        return;
      }
      if (cmd === "pause") {
        if (this.page === "pause") this.resume();
        else if (this.page === "play" || this.page === "reel") this.pause();
        else this.goBack();
        return;
      }
      if (this.page === "reel" && this.sequence) {
        if (cmd === "retry") this.retry();
        if (cmd === "next") {
          if (tools.contains(document.activeElement)) document.activeElement.click();
          else if (this.sequence.phase === "encounter") this.input.confirm();
          else this.do("skip");
        }
        return;
      }
      if (this.page === "play") {
        if (cmd === "retry") this.retry();
        if (cmd === "journal" && !this.world?.finished) {
          this.pause();
          this.sub("journal");
        }
        if (cmd === "next" && tools.contains(document.activeElement))
          document.activeElement.click();
        return;
      }
      if (cmd === "next") {
        if (this.page !== "home" && performance.now() - this.panelFired < 100) return;
        const list = this.buttons();
        const focused = document.activeElement;
        if (list.includes(focused) && focused.tagName === "BUTTON") focused.click();
        else
          (list.find((el2) => el2.classList.contains("ticket")) || list.find((el2) => !el2.classList.contains("tool")))?.click();
        return;
      }
      if (cmd === "journal" && this.page === "pause") {
        this.sub("journal");
        return;
      }
      if (cmd === "retry" && this.page === "pause") {
        this.retry();
        return;
      }
      if (cmd === "up" || cmd === "down" || cmd === "left" || cmd === "right") {
        const dir = cmd === "up" || cmd === "left" ? -1 : 1;
        const active = document.activeElement;
        if (active && (cmd === "left" || cmd === "right") && this.acrossMap(active, dir)) return;
        if (active instanceof HTMLInputElement && active.type === "range" && (cmd === "left" || cmd === "right")) {
          active.valueAsNumber = Math.min(100, Math.max(0, active.valueAsNumber + dir * 5));
          active.dispatchEvent(new Event("input", { bubbles: true }));
          active.dispatchEvent(new Event("change", { bubbles: true }));
          return;
        }
        if (this.page === "journal" && (cmd === "left" || cmd === "right")) {
          this.do("page-" + (this.letter + dir + 15) % 15);
          return;
        }
        this.focusMove(dir);
      }
    }
    do(action2) {
      if (this.busy) return;
      const [cmd, key2] = action2.split("-");
      this.sound.ui(cmd === "back" || cmd === "home" ? "back" : cmd === "page" ? "page" : "select");
      switch (cmd) {
        case "begin": {
          const d = this.book.data;
          if (d.scene) {
            void this.screenPlay(d.scene);
            break;
          }
          if (d.choice) {
            this.show("choice");
            break;
          }
          if (d.runs[d.current]) void this.enter(districts[d.current]);
          else if (d.endings.length && d.current === 4) this.sub("chapters");
          else void this.screenPlay(location(d.current));
          break;
        }
        case "listen":
          this.sound.unlock();
          this.toolbar();
          break;
        case "intro":
          void this.screenPlay(location(0), true, this.page === "home");
          break;
        case "movie":
          void this.screenPlay(location(Number(key2)));
          break;
        case "heist":
          if (isAttraction(Number(key2))) void this.screenPlay(location(Number(key2), "encounter"), true);
          break;
        case "skip":
          if (this.sequence) {
            this.sequence.skipFilm();
            if (this.sequence.finished) this.leaveReel();
            else this.toolbar();
            this.input.clear();
          }
          break;
        case "pass":
          this.leaveReel();
          break;
        case "chapter":
          this.readChapter(Number(key2));
          break;
        case "enter":
        case "restart":
          void this.enter(districts[this.chapter], cmd === "restart");
          break;
        case "back":
          this.goBack();
          break;
        case "home":
          this.toMenu();
          break;
        case "choice":
          this.stack = [];
          this.show("choice");
          break;
        case "end":
          this.ending = key2;
          this.book.conclude(this.ending);
          this.stack = [];
          this.show("ending");
          this.sound.action(this.ending === "share" ? "bell" : "break");
          this.sound.ui("page");
          break;
        case "summary":
          this.show("summary");
          break;
        case "sound":
          this.toggle("mute");
          break;
        case "toggle":
          this.toggle(key2);
          break;
        case "full":
          this.fullscreen();
          break;
        case "pause":
          this.pause();
          break;
        case "resume":
          this.resume();
          break;
        case "retry":
          this.retry();
          break;
        case "chapters":
          if (this.world?.finished) this.world = null;
          this.sub(cmd);
          break;
        case "settings":
        case "how":
        case "journal":
          this.sub(cmd);
          break;
        case "scheme":
          this.scheme = key2;
          panel(dialog, this);
          this.refocus(action2);
          break;
        case "page":
          this.letter = Number(key2);
          panel(dialog, this);
          this.refocus(action2);
          break;
      }
    }
    refocus(action2) {
      if (this.keyboard) dialog.querySelector('[data-do="' + action2 + '"]')?.focus();
    }
    advance(dt) {
      const w = this.world;
      if (!w || this.page !== "play") return;
      this.remainder += dt;
      if (w.finished) {
        this.over += dt;
        if (this.over > 1.32 && !this.busy) this.endSequence(w);
        return;
      }
      while (this.remainder >= STEP && !w.finished) {
        w.tick(this.input.sample());
        this.remainder -= STEP;
      }
      this.reaction(w);
      for (const e of w.signals) {
        this.stage.event(e, w, this.book.options.reduced);
        this.sound.event(e);
        if (e.kind === "check" || e.kind === "letter") {
          if (e.kind === "letter") this.lastLetter = w.map.id * 3 + e.value;
          this.store();
          this.announce(
            e.kind === "check" ? "Checkpoint " + (e.value + 1) : "Letter collected. Open the journal to read it."
          );
        } else if (e.kind === "second" || e.kind === "stopped" || e.kind === "snatch" || e.kind === "respawn")
          this.dirty = true;
      }
      w.signals.length = 0;
      if (w.finished) {
        void this.sound.radio.warm(openingScore[w.map.id + 1]);
        this.book.finish(w);
        this.dirty = false;
        this.announce("District complete.");
      } else if (this.dirty && this.elapsed - this.lastSave > 1.15) this.store();
    }
    reaction(w) {
      const x = w.player.x, id2 = w.map.id;
      let line3;
      const age = w.clock;
      if (w.catchTime > 0 && this.lastFail <= 0 && !this.heard.has("wind")) line3 = "wind";
      this.lastFail = w.catchTime;
      if (!line3 && !w.catchTime && !w.rewinding && !w.finished) {
        if (id2 === 0) {
          if (x < 605 && age > 0.16 && w.arrival) line3 = age > 4.4 && this.heard.has("blue") ? "trade" : "blue";
          else if (x > 3710 && x < 4085 && !w.locks[0].active) line3 = "switch";
        }
        if (id2 === 1 && x > 590 && x < 2080) line3 = "hands";
        if (id2 === 2) {
          if (x < 830 && age > 0.19) line3 = "step";
          else if (x > 2420 && x < 4250) line3 = "punctual";
        }
        if (id2 === 3 && x < 994 && age > 0.29) line3 = "fall";
        if (id2 === 4) {
          if (x > 6720 && x < 7495) line3 = "stop";
          if (w.chaseArmed && x < 8310) line3 = "run";
        }
      }
      const radio = this.sound.radio;
      if (line3 && !this.heard.has(line3) && (!radio.speaking || line3 === "run" || line3 === "wind")) {
        this.heard.add(line3);
        radio.say(line3);
      }
    }
    sequenceStep(dt) {
      const d = this.sequence;
      if (!d || this.busy) return;
      const phase = d.phase;
      d.update(dt, () => this.input.sample(), this.book.options.assist);
      if (d.phase !== phase) {
        this.input.clear(true);
        this.toolbar();
        this.announce(d.title);
      }
      if (d.changed) {
        d.changed = false;
        if (!d.solo) this.book.scene(d.mark);
        if (d.earned) this.book.stamp(d.chapter, d.earned);
        if (d.act?.id === 1 && d.solo && d.act.done && !d.act.helped)
          this.book.finishShift(d.act.score, d.act.duets);
      }
      if (d.finished) this.leaveReel();
    }
    paint(dt) {
      if (this.sequence) this.theatre.paint(this.sequence, this.book.options, this.input.scheme);
      else if (this.world)
        this.stage.draw(
          this.world,
          dt,
          this.elapsed,
          this.book.options,
          this.input.scheme,
          this.input.touch,
          this.sound.radio.beat
        );
      else
        this.stage.menu(
          this.elapsed,
          this.book.options.reduced,
          this.sound.radio.audible ? this.sound.radio.beat : this.elapsed * 2
        );
    }
  };
  new Game();
})();
