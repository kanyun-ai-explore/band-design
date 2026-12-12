import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  INTERNAL_REF,
  PUBLISH_VERIFY_TIMEOUT_MS,
  buildReleaseNpmInvocation,
  forbiddenImports,
  isNpmVersionAtLeast,
  publicSourceFilter,
  registryArgs,
  selectPackages,
  selectRoute,
  scanStageDir,
  stagePackageJson,
  stripCssComments,
  stripJsComments,
} from "./release-packages.mjs";

const j = (...parts) => parts.join("");

describe("stagePackageJson", () => {
  it("展开 workspace:^ 并剥离 scripts 与 devDependencies", () => {
    const out = stagePackageJson(
      {
        name: "band-design",
        version: "0.0.16",
        type: "module",
        scripts: { build: "tsup" },
        devDependencies: { vitest: "^4.0.17" },
        peerDependencies: {
          "@kanyun-ai-infra/band-tokens": "workspace:^",
          react: "^19.0.0",
        },
      },
      { "@kanyun-ai-infra/band-tokens": "0.1.10", "band-design": "0.0.16" },
    );
    assert.equal(out.scripts, undefined);
    assert.equal(out.devDependencies, undefined);
    assert.equal(out.peerDependencies["@kanyun-ai-infra/band-tokens"], "^0.1.10");
    assert.equal(out.peerDependencies.react, "^19.0.0");
  });

  it("拒绝依赖禁止的内部包", () => {
    assert.throws(
      () =>
        stagePackageJson(
          {
            name: "band-design",
            version: "0.0.16",
            dependencies: { "@kanyun-ai-infra/band-contracts": "^1.0.0" },
          },
          {},
        ),
      /禁止发布的依赖/,
    );
  });

  it("拒绝依赖不在批次内的 workspace 包", () => {
    assert.throws(
      () =>
        stagePackageJson(
          {
            name: "band-design",
            version: "0.0.16",
            dependencies: { "@kanyun-ai-infra/other": "workspace:*" },
          },
          { "@kanyun-ai-infra/band-tokens": "0.1.10" },
        ),
      /不在发布批次中/,
    );
  });
});

describe("stripCssComments & publicSourceFilter", () => {
  it("去掉块注释但保留字符串里的 /* */ 与规则字节", () => {
    const input = '/* top */\n.a::before { content: "/* keep */"; /* mid */ color: red; }\n';
    const out = stripCssComments(input);
    assert.equal(out, '.a::before { content: "/* keep */";  color: red; }\n');
  });

  it("过滤 assets 目录里的 README.md 与 preview-*.png", () => {
    assert.equal(publicSourceFilter("assets/genres/README.md"), false);
    assert.equal(publicSourceFilter("assets/genres/preview-dark.png"), false);
    assert.equal(publicSourceFilter("assets/genres/jazz.svg"), true);
    assert.equal(publicSourceFilter("src/tokens.css"), true);
  });
});

describe("stripJsComments & forbiddenImports", () => {
  it("去掉普通注释但保留 PURE 指令注释", () => {
    const src = "// normal\nexport const a = /*#__PURE__*/ fn(1); /* inline */\n";
    const out = stripJsComments(src, "dist/index.js");
    assert.ok(out.includes("/*#__PURE__*/"));
    assert.ok(!out.includes("normal"));
    assert.ok(!out.includes("inline"));
  });

  it("识别禁止导入的内部包", () => {
    assert.deepEqual(
      forbiddenImports('import { x } from "@kanyun-ai-infra/band-plugin-sdk/keys";'),
      ["@kanyun-ai-infra/band-plugin-sdk"],
    );
    assert.deepEqual(forbiddenImports('import { Button } from "band-design";'), []);
  });
});

describe("公开声明不暴露行为库", () => {
  it("递归扫描 dist 的全部声明，包含 JSDoc 与未被入口引用的文件", () => {
    const dir = mkdtempSync(join(tmpdir(), "band-design-declarations-"));
    try {
      mkdirSync(join(dir, "dist/nested"), { recursive: true });
      writeFileSync(join(dir, "dist/index.d.ts"), "export declare const name: string;\n");
      writeFileSync(join(dir, "dist/nested/extra.d.ts"), "/** 行为取自无头行为库。 */\nexport {};\n");
      writeFileSync(join(dir, "dist/internal.js"), 'import "@ui-sdk/react";\n');
      assert.deepEqual(scanStageDir(dir), []);
      for (const text of [
        '/** 行为取自 @ui-sdk/react/toolbar。 */\nexport {};\n',
        'import type { State } from "@ui-sdk/core";\n',
      ]) {
        writeFileSync(join(dir, "dist/nested/extra.d.ts"), text);
        assert.deepEqual(scanStageDir(dir), ["公开声明包含行为库字样 dist/nested/extra.d.ts:1"]);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("INTERNAL_REF & selectRoute & selectPackages", () => {
  it("INTERNAL_REF 命中内部出处样例", () => {
    assert.ok(INTERNAL_REF.test(j("see card", "-1234")));
    assert.ok(INTERNAL_REF.test(j("ask ba", "nd/lead")));
    assert.ok(!INTERNAL_REF.test("band-design@0.0.16"));
  });

  it("selectRoute 缺省 oidc，RELEASE_NPM 未开时一律 dry", () => {
    const base = {
      GITHUB_REF: "refs/heads/main",
      GITHUB_REPOSITORY: "kanyun-ai-explore/band-design",
      GITHUB_EVENT_NAME: "push",
    };
    assert.deepEqual(selectRoute(base), { route: "dry", mode: "oidc" });
    assert.deepEqual(selectRoute({ ...base, RELEASE_NPM: "on" }), { route: "oidc", mode: "oidc" });
    assert.deepEqual(selectRoute({ ...base, RELEASE_NPM: "on", NPM_PUBLISH_MODE: "token" }), {
      route: "token",
      mode: "token",
    });
    assert.deepEqual(
      selectRoute(
        { ...base, RELEASE_NPM: "on", GITHUB_EVENT_NAME: "workflow_dispatch" },
        { inputs: { release: false } },
      ),
      { route: "dry", mode: "oidc" },
    );
    assert.deepEqual(
      selectRoute(
        { ...base, RELEASE_NPM: "on", GITHUB_EVENT_NAME: "workflow_dispatch" },
        { inputs: { release: true } },
      ),
      { route: "oidc", mode: "oidc" },
    );
  });

  it("selectPackages 保持依赖顺序并校验包名", () => {
    assert.deepEqual(
      selectPackages("").map((p) => p.name),
      ["@kanyun-ai-infra/band-tokens", "band-design"],
    );
    assert.deepEqual(
      selectPackages("band-design, @kanyun-ai-infra/band-tokens").map((p) => p.name),
      ["@kanyun-ai-infra/band-tokens", "band-design"],
    );
    assert.throws(() => selectPackages("unknown-pkg"), /不重复的包名/);
  });
});

describe("buildReleaseNpmInvocation & registryArgs", () => {
  const REG = "https://registry.npmjs.org/";
  const SCOPE = "@kanyun-ai-infra";
  const SCOPED_FLAG = `--${SCOPE}:registry=${REG}`;

  it("固定通用与 @kanyun-ai-infra scoped registry 以及隔离 npmrc", () => {
    assert.deepEqual(registryArgs(REG), ["--registry", REG, SCOPED_FLAG]);
    const inv = buildReleaseNpmInvocation(["view", "@kanyun-ai-infra/band-tokens@0.1.10", "--json"], {
      registry: REG,
      cwd: "/tmp/iso",
      env: { PATH: "/usr/bin", NODE_AUTH_TOKEN: "should-not-leak" },
    });
    assert.ok(inv.args.includes(SCOPED_FLAG));
    assert.ok(inv.args.includes("--userconfig=/tmp/iso/user.npmrc"));
    assert.ok(inv.args.includes("--globalconfig=/tmp/iso/global.npmrc"));
    assert.equal(inv.env.NODE_AUTH_TOKEN, undefined);
    assert.equal(inv.env["npm_config_//registry.npmjs.org/:_authToken"], undefined);
  });

  it("token 模式要求 NODE_AUTH_TOKEN 并注入 npm_config authToken", () => {
    assert.throws(
      () =>
        buildReleaseNpmInvocation(["publish", "a.tgz"], {
          mode: "token",
          registry: REG,
          cwd: "/tmp/iso",
          env: { PATH: "/usr/bin" },
        }),
      /NODE_AUTH_TOKEN/,
    );
    const inv = buildReleaseNpmInvocation(["publish", "a.tgz"], {
      mode: "token",
      registry: REG,
      cwd: "/tmp/iso",
      env: { PATH: "/usr/bin", NODE_AUTH_TOKEN: "tok_test" },
    });
    assert.equal(inv.env["npm_config_//registry.npmjs.org/:_authToken"], "tok_test");
    assert.ok(inv.args.includes(SCOPED_FLAG));
  });

  it("oidc 模式透传 Actions OIDC 与 SLSA provenance 元数据，不注入 authToken 或 GITHUB_TOKEN", () => {
    const oidcEnv = {
      PATH: "/usr/bin",
      GITHUB_ACTIONS: "true",
      GITHUB_SERVER_URL: "https://github.com",
      GITHUB_REPOSITORY: "kanyun-ai-explore/band-design",
      GITHUB_REPOSITORY_ID: "1477741583",
      GITHUB_REPOSITORY_OWNER: "kanyun-ai-explore",
      GITHUB_REPOSITORY_OWNER_ID: "327294813",
      GITHUB_REF: "refs/heads/main",
      GITHUB_SHA: "4eaa1cda81c4c3ccc0a9e026fecb7dd62619cc73",
      GITHUB_EVENT_NAME: "workflow_dispatch",
      GITHUB_EVENT_PATH: "/tmp/event.json",
      GITHUB_WORKFLOW_REF: "kanyun-ai-explore/band-design/.github/workflows/release.yml@refs/heads/main",
      GITHUB_RUN_ID: "48289777528",
      GITHUB_RUN_ATTEMPT: "1",
      RUNNER_ENVIRONMENT: "github-hosted",
      ACTIONS_ID_TOKEN_REQUEST_URL: "https://token.actions.githubusercontent.com",
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: "oidc_req_tok",
      GITHUB_TOKEN: "ghs_should_not_forward",
      NODE_AUTH_TOKEN: "ignored",
    };
    const inv = buildReleaseNpmInvocation(["publish", "a.tgz", "--provenance"], {
      mode: "oidc",
      registry: REG,
      cwd: "/tmp/iso",
      env: oidcEnv,
    });
    assert.equal(inv.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, "oidc_req_tok");
    assert.equal(inv.env.GITHUB_REF, "refs/heads/main");
    assert.equal(inv.env.GITHUB_SHA, "4eaa1cda81c4c3ccc0a9e026fecb7dd62619cc73");
    assert.equal(inv.env.GITHUB_WORKFLOW_REF, oidcEnv.GITHUB_WORKFLOW_REF);
    assert.equal(inv.env.GITHUB_REPOSITORY_ID, "1477741583");
    assert.equal(inv.env.GITHUB_RUN_ID, "48289777528");
    assert.equal(inv.env.GITHUB_RUN_ATTEMPT, "1");
    assert.equal(inv.env.GITHUB_TOKEN, undefined);
    assert.equal(inv.env["npm_config_//registry.npmjs.org/:_authToken"], undefined);
    assert.throws(
      () =>
        buildReleaseNpmInvocation(["publish", "a.tgz", "--provenance"], {
          mode: "oidc",
          registry: REG,
          cwd: "/tmp/iso",
          env: { PATH: "/usr/bin" },
        }),
      /OIDC/,
    );
  });

  it("isNpmVersionAtLeast 校验 OIDC 所需的 npm >= 11.5.1，读回时限为 10 分钟", () => {
    assert.equal(PUBLISH_VERIFY_TIMEOUT_MS, 600_000);
    assert.equal(isNpmVersionAtLeast("10.9.2"), false);
    assert.equal(isNpmVersionAtLeast("11.5.0"), false);
    assert.equal(isNpmVersionAtLeast("11.5.1"), true);
    assert.equal(isNpmVersionAtLeast("11.6.0"), true);
    assert.equal(isNpmVersionAtLeast("12.0.0"), true);
    assert.equal(isNpmVersionAtLeast("invalid"), false);
  });
});
