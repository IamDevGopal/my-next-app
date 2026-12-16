import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const first = "11111111-1111-4111-8111-111111111111";
const second = "22222222-2222-4222-8222-222222222222";

function client(request) {
  const filename = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../src/features/workspaces/api/workspace-request.ts",
  );
  const loaded = { exports: {} };
  const window = {
    location: { pathname: `/dashboard/workspaces/${first}/tasks` },
    dispatchEvent() {},
  };
  const require = (name) => {
    if (name === "@/lib/http/api-client") return { apiRequest: request };
    if (name === "@/lib/http/api-blob-client")
      return { requestApiBlob: request };
    if (name === "@/lib/http/api-error")
      return { ApiError: class ApiError extends Error {} };
    throw new Error(`Unexpected dependency: ${name}`);
  };
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(`(function(require,module,exports){${compiled}\n})`, {
    window,
    URLSearchParams,
  })(require, loaded, loaded.exports);
  return { api: loaded.exports, window };
}

test("a work request cannot fall back to an account-wide endpoint", async () => {
  let sent = false;
  const { api, window } = client(() => {
    sent = true;
  });
  window.location.pathname = "/dashboard";
  await assert.rejects(api.workspaceApiRequest("/tasks"), /Choose a workspace/);
  assert.equal(sent, false);
});

test("peer discovery uses the selected workspace and preserves bounded search", () => {
  const { api } = client();
  assert.equal(
    api.workspaceApiPath("/users/search?q=alex&limit=8"),
    `/workspaces/${first}/users?search=alex&limit=8`,
  );
  assert.throws(
    () => api.workspaceApiPath("/platform/companies"),
    /Unsupported/,
  );
});

for (const method of ["workspaceApiRequest", "workspaceApiBlob"]) {
  test(`${method} discards a response after the selected workspace changes`, async () => {
    let complete;
    const { api, window } = client(
      () =>
        new Promise((resolve) => {
          complete = resolve;
        }),
    );
    const pending =
      method === "workspaceApiBlob"
        ? api[method]("/files/file/download", "token")
        : api[method]("/tasks");
    window.location.pathname = `/dashboard/workspaces/${second}/tasks`;
    complete({ data: { private: "workspace A" } });
    await assert.rejects(pending, /workspace changed/);
  });
}
