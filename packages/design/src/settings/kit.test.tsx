/** 设置与表单的展示件（kit.tsx）：结构与读屏接线。样子由截图门禁守。 */
import { Star } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  SettingsChoices,
  SettingsField,
  SettingsHead,
  SettingsLayout,
  SettingsLoading,
  SettingsNoAccess,
  SettingsPicks,
  SettingsRow,
  SettingsSaveState,
  SettingsSection,
  SettingsSingle,
  SettingsSwitch,
  filterSettingsSections,
} from "./kit";

describe("SettingsLayout", () => {
  const groups = [
    { group: "人", sections: [{ slug: "members", title: "成员", href: "/m", page: "p/m" }] },
  ];
  it("导航是链接列表，当前分区 aria-current=page", () => {
    const html = renderToStaticMarkup(
      <SettingsLayout navLabel="项目设置分区" title="项目设置" groups={groups} current="members">
        <p>正文</p>
      </SettingsLayout>,
    );
    expect(html).toContain('aria-label="项目设置分区"');
    expect(html).toContain('href="/m" aria-current="page"');
    expect(html).not.toContain('role="tab"');
  });
  it.each(["", "人"])("导航与搜索使用同一个行首图标（搜索词 %j）", (searchQuery) => {
    const html = renderToStaticMarkup(
      <SettingsLayout
        frame="dialog"
        navLabel="项目设置分区"
        title="项目设置"
        groups={[
          {
            group: "人",
            sections: [{ slug: "members", title: "成员", href: "/m", page: "p/m", icon: Star }],
          },
          {
            group: "人员范围",
            sections: [{ slug: "visibility", title: "谁能看", href: "/v", page: "p/v" }],
          },
        ]}
        searchQuery={searchQuery}
      >
        <p>正文</p>
      </SettingsLayout>,
    );
    const svgTags = [...html.matchAll(/class="band-sf-ic">(<svg[^>]*>)/g)].map((m) => m[1]);
    expect(svgTags).toEqual([
      expect.stringContaining("lucide-star"),
      expect.stringContaining("lucide-puzzle"),
    ]);
    for (const svg of svgTags) expect(svg).toContain('aria-hidden="true"');
    expect(html).toContain('<span class="band-sf-nm">成员</span>');
    expect(html).toContain('<span class="band-sf-nm">谁能看</span>');
    expect(html.includes('class="band-sf-hit"')).toBe(Boolean(searchQuery));
  });

  it("全列未声明图标时，目录和搜索结果都保留纯文字行首", () => {
    for (const searchQuery of ["", "成员"]) {
      const html = renderToStaticMarkup(
        <SettingsLayout
          frame="dialog"
          navLabel="设置分区"
          title="设置"
          groups={groups}
          searchQuery={searchQuery}
        >
          <p>正文</p>
        </SettingsLayout>,
      );
      expect(html).toContain('>成员<span class="band-sf-chev"');
      expect(html).not.toContain("band-sf-ic");
      expect(html).not.toContain("data-icons");
    }
  });

  it("搜索只命中缺图标项时，仍继承原列的拼图兜底", () => {
    const html = renderToStaticMarkup(
      <SettingsLayout
        frame="dialog"
        navLabel="设置分区"
        title="设置"
        groups={[
          {
            group: "人",
            sections: [{ slug: "members", title: "成员", href: "/m", page: "p/m", icon: Star }],
          },
          {
            group: "可见范围",
            sections: [{ slug: "visibility", title: "谁能看", href: "/v", page: "p/v" }],
          },
        ]}
        searchQuery="谁能看"
      >
        <p>正文</p>
      </SettingsLayout>,
    );
    expect(html).toContain('class="band-sf-hit"');
    expect(html).toContain('<span class="band-sf-nm">谁能看</span>');
    expect(html).toContain("lucide-puzzle");
    expect(html).not.toContain("lucide-star");
  });

  it("读屏说明是链接文字的一部分，只有说明命中时也能搜索，但不显示为右侧提示", () => {
    const summary = "为命令行与 MCP 签发访问令牌";
    const section = { slug: "tokens", title: "平台 token", href: "/tokens", page: "p/t", summary };
    const groups = [{ group: "账号", sections: [section] }];
    expect(filterSettingsSections(groups, " mcp ")).toEqual([
      { group: "账号", section, match: "" },
    ]);
    for (const searchQuery of ["", "MCP"]) {
      const html = renderToStaticMarkup(
        <SettingsLayout
          frame="dialog"
          navLabel="设置分区"
          title="设置"
          groups={groups}
          searchQuery={searchQuery}
        >
          <p>正文</p>
        </SettingsLayout>,
      );
      expect(html).toContain(`平台 token<span class="sr-only">，${summary}</span>`);
      expect(html).not.toContain("aria-description");
      expect(html).not.toContain(`<small>${summary}</small>`);
    }
  });

  it("「‹ 设置」只在分区页画，目录页不画", () => {
    const back = { label: "设置", href: "/settings", page: "p/i" };
    const page = renderToStaticMarkup(
      <SettingsLayout navLabel="n" title="t" groups={groups} backMobile={back}>
        x
      </SettingsLayout>,
    );
    const index = renderToStaticMarkup(
      <SettingsLayout navLabel="n" title="t" groups={groups} backMobile={back} view="index">
        x
      </SettingsLayout>,
    );
    expect(page).toContain("band-sf-back band-sf-back-m");
    expect(index).not.toContain("band-sf-back");
  });
});

describe("页头、节、行", () => {
  it("页头最多一个主操作，节有 h2 与说明、不套卡", () => {
    const html = renderToStaticMarkup(
      <>
        <SettingsHead
          title="成员"
          desc="谁在这个项目里"
          action={<button type="button">加人</button>}
        />
        <SettingsSection title="用量" desc="按人记">
          <span />
        </SettingsSection>
      </>,
    );
    expect(html).toContain("<h1>成员</h1>");
    expect(html).toContain(
      '<section class="band-sf-sec" aria-label="用量"><h2>用量</h2><p>按人记</p>',
    );
  });
  it("行首给了头像就挂 has-lead，没给不挂", () => {
    expect(renderToStaticMarkup(<SettingsRow title="周航" leading={<i />} />)).toContain(
      'class="band-sf-row has-lead"',
    );
    expect(renderToStaticMarkup(<SettingsRow title="周航" isNew />)).toContain(
      'class="band-sf-row is-new"',
    );
  });
});

describe("SettingsRow 的 extra 与 onOpen", () => {
  it("同时给时开发构建里提醒一次，之后不再刷屏", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderToStaticMarkup(<SettingsRow title="a" extra={<i />} onOpen={() => {}} />);
    renderToStaticMarkup(<SettingsRow title="b" extra={<i />} onOpen={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("extra 与 onOpen 不要同时给");
    warn.mockRestore();
  });
  it("只给一个不提醒", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderToStaticMarkup(<SettingsRow title="c" extra={<i />} />);
    renderToStaticMarkup(<SettingsRow title="d" onOpen={() => {}} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("读取状态", () => {
  it("加载先只留读屏文字（延迟显示），不画五线谱", () => {
    const html = renderToStaticMarkup(<SettingsLoading text="正在读取成员…" />);
    expect(html).toContain("正在读取成员…");
    expect(html).toContain("sr-only");
    expect(html).not.toContain("tuning");
  });
  it("环境没开通可以不给按钮；没有权限不画重试", () => {
    const html = renderToStaticMarkup(
      <SettingsNoAccess title="这个环境没有开通通知">缺消息出口</SettingsNoAccess>,
    );
    expect(html).not.toContain("<button");
    expect(html).not.toContain("重试");
  });
});

describe("表单", () => {
  it("字段行：必填、提示接到 aria-describedby", () => {
    const html = renderToStaticMarkup(
      <SettingsField label="渠道地址" required hint="webhook 地址">
        {(p) => <input className="field" {...p} />}
      </SettingsField>,
    );
    expect(html).toContain('<span class="band-sf-req">必填</span>');
    const id = /<input[^>]*id="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`aria-describedby="${id}-note-t"`);
    expect(html).toContain(
      `<p class="field-note" id="${id}-note"><span id="${id}-note-t">webhook 地址</span></p>`,
    );
    expect(html).not.toContain("aria-invalid");
  });
  it("提示里的链接画在 .field-note 里（样式表给它链接色与下划线）", () => {
    const html = renderToStaticMarkup(
      <SettingsField label="key" hint={<a href="/settings/net-credentials">到网络凭据添加</a>}>
        {(p) => <input className="field" {...p} />}
      </SettingsField>,
    );
    expect(html).toContain('<p class="field-note"');
    expect(html).toContain('<a href="/settings/net-credentials">到网络凭据添加</a>');
  });
  it("计数不进读屏描述：只有计数时输入不挂 aria-describedby", () => {
    const html = renderToStaticMarkup(
      <SettingsField label="备注" count="12 / 200">
        {(p) => <textarea className="field" {...p} />}
      </SettingsField>,
    );
    expect(html).not.toContain("aria-describedby");
    expect(html).toContain('class="field-count"');
  });
  it("计数超了变红", () => {
    expect(
      renderToStaticMarkup(
        <SettingsField label="备注" count="201 / 200" over>
          {(p) => <textarea className="field" {...p} />}
        </SettingsField>,
      ),
    ).toContain('class="field-count over"');
  });
  it("单份设置分区：只有 aria-label 的 section，里面可放一排勾选", () => {
    const html = renderToStaticMarkup(
      <SettingsSingle label="批准设置">
        <SettingsChoices>
          <label className="choice">
            <input type="checkbox" readOnly /> x
          </label>
        </SettingsChoices>
      </SettingsSingle>,
    );
    expect(html).toBe(
      '<section class="band-sf-one" aria-label="批准设置"><div class="band-sf-choices"><label class="choice"><input type="checkbox" readOnly=""/> x</label></div></section>',
    );
    expect(html).not.toContain("<h2");
  });
  it("选填：标签旁写「选填」，必填与选填各一种", () => {
    const opt = renderToStaticMarkup(
      <SettingsField label="备注" optional>
        {(p) => <input className="field" {...p} />}
      </SettingsField>,
    );
    expect(opt).toContain('<span class="band-sf-optional">选填</span>');
    expect(opt).not.toContain("band-sf-req");
  });
  it("出错时提示换成红字、输入挂 aria-invalid", () => {
    const html = renderToStaticMarkup(
      <SettingsField label="域名" hint="只写域名" error="只写域名，不带 https://">
        {(p) => <input className="field" {...p} />}
      </SettingsField>,
    );
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('class="field-note err"');
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("只写域名</span>");
  });
  it("保存反馈：失败压过其余，已保存、缺什么各一种写法", () => {
    expect(renderToStaticMarkup(<SettingsSaveState failed="没保存：重名" saved />)).toContain(
      'role="alert"',
    );
    expect(renderToStaticMarkup(<SettingsSaveState saved />)).toContain(">已保存<");
    expect(renderToStaticMarkup(<SettingsSaveState missing="还差 key 没填" />)).toContain(
      "还差 key 没填",
    );
  });
  it("选项块：单选组、每块标题加说明，选中的块带 is-on，两格与三格各一个类", () => {
    const three = renderToStaticMarkup(
      <SettingsPicks
        label="从哪开始"
        value="b"
        onChange={() => {}}
        options={[
          { value: "a", label: "甲", line: "说明甲" },
          { value: "b", label: "乙" },
          { value: "c", label: "丙" },
        ]}
      />,
    );
    expect(three).toContain('role="radiogroup"');
    expect(three).toContain("band-sf-blks-3");
    expect(three).toContain('class="band-sf-blk is-on"');
    expect(three.match(/band-sf-blk is-on/g)).toHaveLength(1);
    expect(three).toContain("<small>说明甲</small>");
    expect(three).toContain('type="radio" class="sr-only"');
    const two = renderToStaticMarkup(
      <SettingsPicks
        label="x"
        value="a"
        onChange={() => {}}
        options={[
          { value: "a", label: "甲" },
          { value: "b", label: "乙" },
        ]}
        disabled
      />,
    );
    expect(two).toContain("band-sf-blks-2");
    expect(two).toContain("disabled");
    const four = renderToStaticMarkup(
      <SettingsPicks
        label="开放范围"
        value="admins"
        onChange={() => {}}
        options={[
          { value: "off", label: "关闭" },
          { value: "admins", label: "仅管理员" },
          { value: "members", label: "指定成员" },
          { value: "everyone", label: "所有人" },
        ]}
      />,
    );
    expect(four).toContain("band-sf-blks-2");
    expect(four).not.toContain("band-sf-blks-3");
  });
  it("开关行：名称经 label 关联，说明经 aria-describedby 关联，支持置灰、忙态与已保存", () => {
    const html = renderToStaticMarkup(
      <SettingsSwitch
        label="自动采用平台更新"
        note="兼容的更新将在部署稳定后自动发布一版。"
        checked
        onChange={() => {}}
        saved
      />,
    );
    const id = /<input[^>]*id="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`<label for="${id}"><b>自动采用平台更新</b></label>`);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain(`aria-describedby="${id}-note"`);
    expect(html).toContain(
      `<span class="field-note" id="${id}-note">兼容的更新将在部署稳定后自动发布一版。</span>`,
    );
    expect(html).toContain(">已保存<");

    const disabled = renderToStaticMarkup(
      <SettingsSwitch label="官方开关" checked disabled onChange={() => {}} />,
    );
    expect(disabled).toContain("disabled");
    expect(disabled).not.toContain("aria-describedby");

    const busy = renderToStaticMarkup(
      <SettingsSwitch label="保存中" checked={false} busy saved onChange={() => {}} />,
    );
    expect(busy).toContain('aria-busy="true"');
    expect(busy).toContain("disabled");
    expect(busy).not.toContain(">已保存<");
  });
});
