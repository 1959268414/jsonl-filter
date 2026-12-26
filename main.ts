#!/usr/bin/env node
// First to pass: JSONL object filter in Node 22.
// Keep only the lines that are, per RFC 8259, a single JSON value whose top
// level is an object; write each kept line's original bytes unchanged plus LF.
// Drop everything else: arrays, strings, numbers, booleans, null, malformed
// JSON, blank and whitespace-only lines. Deterministic, stdlib only.

const fs = require("fs");
const path = require("path");

const inDir = "/input";
const outDir = "/output";

// readdirSync: the grader puts exactly one .in file in /input.
const inFiles = fs.readdirSync(inDir).filter((f) => f.endsWith(".in"));
if (inFiles.length === 0) process.exit(0);
const inFile = inFiles[0];
const id = inFile.replace(/\.in$/, "");
const buf = fs.readFileSync(path.join(inDir, inFile));

// Split at LF (0x0A) only. Keep each line's bytes without its LF. A CR inside
// a line is a byte of the line (a CR LF line keeps its CR). A last line with
// no LF is a line like any other.
const lines = [];
let start = 0;
for (let i = 0; i < buf.length; i++) {
  if (buf[i] === 0x0a) {
    lines.push(buf.subarray(start, i));
    start = i + 1;
  }
}
if (start < buf.length) lines.push(buf.subarray(start));

const kept = [];
for (const line of lines) {
  let v;
  try {
    v = JSON.parse(line.toString("utf8"));
  } catch (e) {
    continue; // malformed JSON, blank, whitespace-only
  }
  // An object is a non-null, non-array value. typeof null is "object" and
  // typeof [] is "object", so exclude both. RFC 8259 decides the grammar;
  // JSON.parse follows it, and a line is one whole JSON value (no trailing
  // characters, no BOM).
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    kept.push(line);
  }
}

// Write each kept line's original bytes plus one LF (0x0a). Byte for byte:
// no reformatting, no re-escaping. An empty file is a valid answer: a test
// with no kept line gets an empty output file.
const chunks = new Array(kept.length * 2);
for (let i = 0; i < kept.length; i++) {
  chunks[i * 2] = kept[i];
  chunks[i * 2 + 1] = Buffer.from([0x0a]);
}
const answer = Buffer.concat(chunks);
fs.writeFileSync(path.join(outDir, id + ".out"), answer);
