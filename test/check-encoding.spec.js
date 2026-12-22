/**
 * The encoding gate is a side-effect CLI (it finds the work tree and exits).
 * These tests run it in a temporary git repository.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert } from "chai";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "check-encoding.mjs");
const dirs = [];

function gitEnv() {
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  // Mocha loads this file with NODE_OPTIONS=--import=tsx. The checker is plain
  // JavaScript and runs in a temporary repo that does not have that package.
  delete env.NODE_OPTIONS;
  return env;
}

function git(cwd, args) {
  execFileSync("git", args, { cwd, env: gitEnv(), stdio: "ignore" });
}

function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), "fas-encoding-"));
  dirs.push(dir);
  git(dir, ["init", "-q"]);
  for (const [name, contents] of Object.entries(files)) {
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
    git(dir, ["add", "--", name]);
  }
  return dir;
}

function run(dir) {
  try {
    const stdout = execFileSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
      env: gitEnv(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    return {
      status: err.status ?? 1,
      stdout: err.stdout?.toString?.() ?? "",
      stderr: err.stderr?.toString?.() ?? "",
    };
  }
}

describe("check-encoding", function () {
  afterEach(function () {
    while (dirs.length) {
      rmSync(dirs.pop(), { recursive: true, force: true });
    }
  });

  it("accepts UTF-8 with LF, including letters and emoji", function () {
    const dir = makeRepo({
      "notes.js": 'const empty = "ε";\nconst accent = "é";\nconst face = "🙂";\n',
    });
    const result = run(dir);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Encoding check passed \(1 text file\(s\) scanned\)/);
  });

  it("rejects CRLF and names the Windows scripts the checker allows", function () {
    const dir = makeRepo({ "sample.js": "const a = 1;\r\n" });
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /sample\.js: CRLF line endings/);
    assert.match(result.stderr, /\.ps1\/\.bat\/\.cmd/);
  });

  it("rejects a leading UTF-8 BOM on an ordinary text file", function () {
    const dir = makeRepo({
      "sample.js": Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from("const a = 1;\n")]),
    });
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /sample\.js: UTF-8 BOM/);
  });

  it("allows CRLF and a UTF-8 BOM in a .ps1 script", function () {
    const dir = makeRepo({
      "build.ps1": Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from("Write-Host 'ok'\r\n"),
      ]),
    });
    const result = run(dir);
    assert.equal(result.status, 0, result.stderr);
  });

  it("rejects CRLF in a .psd1 file", function () {
    const dir = makeRepo({ "module.psd1": "@{ }\r\n" });
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /module\.psd1: CRLF line endings/);
  });

  it("rejects a UTF-16 BOM even in a .ps1 script", function () {
    const dir = makeRepo({
      "build.ps1": Buffer.from([0xff, 0xfe, 0x61, 0x00]),
    });
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /build\.ps1: UTF-16 BOM/);
  });

  it("rejects a lone CR and a NUL", function () {
    const cr = run(makeRepo({ "cr.js": Buffer.from("const a = 1;\rb\n") }));
    assert.equal(cr.status, 1);
    assert.match(cr.stderr, /lone CR/);

    const nul = run(makeRepo({ "nul.js": Buffer.from("const a = 1;\0\n") }));
    assert.equal(nul.status, 1);
    assert.match(nul.stderr, /control char 0x00/);
  });

  it("rejects an invalid UTF-8 byte sequence", function () {
    const dir = makeRepo({ "bad.txt": Buffer.from([0x61, 0xff, 0x0a]) });
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /bad\.txt: invalid UTF-8 byte sequence/);
  });

  it("skips known binary extensions", function () {
    const dir = makeRepo({ "pixel.png": Buffer.from([0xff, 0xd8, 0x00, 0xff]) });
    const result = run(dir);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /0 text file\(s\) scanned/);
  });

  it("fails outside a git work tree", function () {
    const dir = mkdtempSync(join(tmpdir(), "fas-encoding-"));
    dirs.push(dir);
    const result = run(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /not inside a git work tree/);
  });
});
