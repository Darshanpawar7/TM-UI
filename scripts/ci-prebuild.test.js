/*
 * AMRIT – Accessible Medical Records via Integrated Technology
 * Integrated EHR (Electronic Health Records) Solution
 *
 * Copyright (C) "Piramal Swasthya Management and Research Institute"
 *
 * This file is part of AMRIT.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see https://www.gnu.org/licenses/.
 */

const test = require("node:test");
const assert = require("node:assert");

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { ALLOWED_VARS, buildContext, validate, main } = require("./ci-prebuild");

const DUMMY_KEY = "a".repeat(64);

function validEnv(overrides = {}) {
  return Object.assign(
    {
      SERVER_IP: "",
      SWYMED_IP: "10.0.0.1",
      COMMON_API_BASE: "https://example.org/common-api/",
      COMMON_API_OPEN_SYNC: "https://example.org/common-api/",
      TM_API_BASE: "https://example.org/tm-api/",
      SCHEDULER_API_BASE: "https://example.org/scheduler-api/",
      MMU_API_BASE: "https://example.org/mmu-api/",
      ADMIN_API_BASE: "https://example.org/admin-api/",
      IOT_API_BASE: "http://127.0.0.1:8085/ezdx-hub-connect-srv",
      FHIR_API_BASE: "https://example.org/fhir-api/",
      SCHEDULER_UI_BASE: "https://example.org/scheduler/",
      INVENTORY_UI: "https://example.org/inventory/",
      TM_UI: "https://example.org/tm/",
      IDENTITY_API_BASE: "https://example.org/identity-api",
      SESSION_STORAGE_ENC_KEY: DUMMY_KEY,
      SITE_KEY: "dummy-site-key",
      CAPTCHA_CHALLENGE_URL: "https://challenges.example.org/api.js",
      ENABLE_CAPTCHA: "true",
      CONSENT_ENABLED: "false",
      CONSENT_API_BASE: "",
    },
    overrides,
  );
}

test("ALLOWED_VARS includes TM_UI and INVENTORY_UI used by the template", () => {
  assert.ok(Object.prototype.hasOwnProperty.call(ALLOWED_VARS, "TM_UI"));
  assert.ok(Object.prototype.hasOwnProperty.call(ALLOWED_VARS, "INVENTORY_UI"));
});

test("buildContext copies only allowlisted variables", () => {
  const ctx = buildContext(validEnv({ EVIL: "x", PATH: "/usr/bin" }));
  assert.strictEqual(ctx.EVIL, undefined);
  assert.strictEqual(ctx.PATH, undefined);
  assert.strictEqual(ctx.TM_API_BASE, "https://example.org/tm-api/");
  assert.deepStrictEqual(
    Object.keys(ctx).sort(),
    Object.keys(ALLOWED_VARS).sort(),
  );
});

test("buildContext falls back to defaults for missing variables", () => {
  const ctx = buildContext({});
  assert.strictEqual(ctx.ENABLE_CAPTCHA, false);
  assert.strictEqual(ctx.CONSENT_ENABLED, "false");
  assert.strictEqual(ctx.SESSION_STORAGE_ENC_KEY, "");
});

test("validate returns no errors for a valid environment", () => {
  assert.deepStrictEqual(validate(buildContext(validEnv())), []);
});

test("validate accepts http URLs (offline/laptop deployments)", () => {
  const ctx = buildContext(
    validEnv({ TM_API_BASE: "http://192.168.1.10/tm-api/" }),
  );
  assert.deepStrictEqual(validate(ctx), []);
});

test("validate accepts boolean values given as booleans", () => {
  const ctx = buildContext(validEnv());
  ctx.ENABLE_CAPTCHA = false;
  assert.deepStrictEqual(validate(ctx), []);
});

test("validate rejects an empty session storage key", () => {
  const errors = validate(
    buildContext(validEnv({ SESSION_STORAGE_ENC_KEY: "" })),
  );
  assert.deepStrictEqual(errors, [
    "SESSION_STORAGE_ENC_KEY is empty - aborting build",
  ]);
});

test("validate rejects a whitespace-only session storage key", () => {
  const errors = validate(
    buildContext(validEnv({ SESSION_STORAGE_ENC_KEY: "   " })),
  );
  assert.deepStrictEqual(errors, [
    "SESSION_STORAGE_ENC_KEY is empty - aborting build",
  ]);
});

test("validate rejects a session storage key missing from the environment", () => {
  const env = validEnv();
  delete env.SESSION_STORAGE_ENC_KEY;
  assert.ok(
    validate(buildContext(env)).includes(
      "SESSION_STORAGE_ENC_KEY is empty - aborting build",
    ),
  );
});

test("validate rejects an unparsable URL", () => {
  const errors = validate(buildContext(validEnv({ TM_API_BASE: "not a url" })));
  assert.deepStrictEqual(errors, ["TM_API_BASE: not a valid http(s) URL"]);
});

test("validate rejects a non-http(s) URL scheme", () => {
  const errors = validate(
    buildContext(validEnv({ CAPTCHA_CHALLENGE_URL: "javascript://x" })),
  );
  assert.deepStrictEqual(errors, [
    "CAPTCHA_CHALLENGE_URL: not a valid http(s) URL",
  ]);
});

test("validate allows empty optional URLs", () => {
  const errors = validate(
    buildContext(validEnv({ CONSENT_API_BASE: "", SERVER_IP: "" })),
  );
  assert.deepStrictEqual(errors, []);
});

test("validate rejects an invalid host for *_IP variables", () => {
  const errors = validate(buildContext(validEnv({ SWYMED_IP: "bad host!" })));
  assert.deepStrictEqual(errors, [
    "SWYMED_IP: not a valid host name or IP address",
  ]);
});

test("validate accepts a host name for *_IP variables", () => {
  const errors = validate(
    buildContext(validEnv({ SERVER_IP: "swymed.example.org" })),
  );
  assert.deepStrictEqual(errors, []);
});

for (const bad of ["a'b", 'a"b', "a`b", "a<b", "a>b", "a\nb", "a\rb", "a\\b"]) {
  test(`validate rejects illegal character in ${JSON.stringify(bad)}`, () => {
    const errors = validate(buildContext(validEnv({ SITE_KEY: bad })));
    assert.deepStrictEqual(errors, ["SITE_KEY: contains an illegal character"]);
  });
}

test("validate rejects a non-boolean ENABLE_CAPTCHA", () => {
  const errors = validate(buildContext(validEnv({ ENABLE_CAPTCHA: "yes" })));
  assert.deepStrictEqual(errors, ["ENABLE_CAPTCHA: must be true or false"]);
});

test("validate rejects a non-boolean CONSENT_ENABLED", () => {
  const errors = validate(buildContext(validEnv({ CONSENT_ENABLED: "1" })));
  assert.deepStrictEqual(errors, ["CONSENT_ENABLED: must be true or false"]);
});

test("validate collects every error and never echoes values", () => {
  const secretLookingUrl = "not-a-url-SECRET123";
  const errors = validate(
    buildContext(
      validEnv({
        SESSION_STORAGE_ENC_KEY: "",
        TM_API_BASE: secretLookingUrl,
        ENABLE_CAPTCHA: "maybe",
      }),
    ),
  );
  assert.strictEqual(errors.length, 3);
  for (const message of errors) {
    assert.ok(!message.includes("SECRET123"));
    assert.ok(!message.includes("maybe"));
  }
});

test("main writes environment.ci.ts with only allowlisted values when valid", (t) => {
  const outputDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ci-prebuild-"),
  );
  t.after(() => fs.rmSync(outputDirectory, { recursive: true, force: true }));

  const exitCode = main(validEnv({ EVIL: "INJECTED_MARKER" }), outputDirectory);

  assert.strictEqual(exitCode, 0);
  const output = fs.readFileSync(
    path.join(outputDirectory, "environment.ci.ts"),
    "utf-8",
  );
  assert.ok(output.includes("const TM_API = 'https://example.org/tm-api/';"));
  assert.ok(output.includes(`const sessionStorageEncKey = '${DUMMY_KEY}';`));
  assert.ok(!output.includes("INJECTED_MARKER"));
});

test("main returns 1, reports errors and writes nothing when invalid", (t) => {
  const outputDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "ci-prebuild-"),
  );
  t.after(() => fs.rmSync(outputDirectory, { recursive: true, force: true }));
  const messages = [];
  t.mock.method(process.stderr, "write", (message) => messages.push(message));

  const exitCode = main(
    validEnv({ SESSION_STORAGE_ENC_KEY: "" }),
    outputDirectory,
  );

  assert.strictEqual(exitCode, 1);
  assert.deepStrictEqual(messages, [
    "[ci-prebuild] SESSION_STORAGE_ENC_KEY is empty - aborting build\n",
  ]);
  assert.strictEqual(
    fs.existsSync(path.join(outputDirectory, "environment.ci.ts")),
    false,
  );
});

test("running the script directly exits 1 without writing when the key is empty", () => {
  const { spawnSync } = require("node:child_process");
  const generatedFile = path.join(
    __dirname,
    "../src/environments/environment.ci.ts",
  );
  const before = fs.readFileSync(generatedFile, "utf-8");

  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, "ci-prebuild.js")],
    {
      env: Object.assign(
        {},
        process.env,
        validEnv({ SESSION_STORAGE_ENC_KEY: "" }),
      ),
      encoding: "utf-8",
    },
  );

  assert.strictEqual(result.status, 1);
  assert.match(
    result.stderr,
    /SESSION_STORAGE_ENC_KEY is empty - aborting build/,
  );
  assert.strictEqual(fs.readFileSync(generatedFile, "utf-8"), before);
});
