# 设计日程

React 排期与预约应用。源码交给 GitHub 管理，由 Netlify 提供公开网页、Functions、Postgres 和 Identity 登录。GitHub Pages 不承载预约后台。

## 使用规则

- 任何人可以查看排期、填写自定义项目并预约最近的工作日空位。
- 每天最多两个任务，数据库唯一索引防止多人同时预约超额。
- 只有需求方能在提交后一小时内撤回自己的需求；凭证保存在提交时的浏览器。换设备或清除浏览器数据后不能撤回原需求。
- 承接方可以添加和编辑自己的任务、修改所有任务状态与排期，支持周末自行安排；不能撤回需求。
- 需求方不能预约周末，也不能编辑进度、排期或他人的需求。
- 页面每五秒同步一次，回到页面和恢复网络时立即刷新。
- 使用北京时间；法定节假日和调休暂不做特殊处理。

## 部署

本次准备的 Netlify 项目为 `design-scheduler-bian`，ID `43a3b0f4-758f-4c70-b05d-13b2989d8e25`。项目已创建，尚未部署。

1. 源码仓库：https://github.com/1310663844-cell/design-scheduler 。不提交 node_modules、dist、.local、.env、浏览器凭证或真实预约记录。
2. 在已有 Netlify 项目连接此仓库，生产分支选 `main`。根目录的 netlify.toml 已设置构建命令与发布目录。不要重复创建项目。
3. 构建安装 `@netlify/database` 并运行迁移。若账号套餐不支持 Database，停止，不升级套餐；需选择用户批准的数据库方案。
4. 首次部署应获得公开 HTTPS 网址。确认 `/api/schedule` 正常后再开始正式预约。
5. 现有 Sites 版本保持不动，本目录不迁移原站点数据或本地测试数据。

## 承接方身份（必须完成）

在 https://app.netlify.com/projects/design-scheduler-bian/identity 启用 Identity；建议选择 Invite only。公开查看和预约不需要 Identity 账号。

在后台邀请你的邮箱，接受邀请并设置密码（由你本人操作）。然后只为你的账号添加应用角色 `scheduler_owner`。也可启用 GitHub 登录，页面会根据实际启用的登录方式显示对应按钮。

**角色在下一次登录或刷新登录凭证后生效，不会立刻改变当前会话。** 添加角色后退出并重新登录。访问 `/login`，再进入 `/?view=owner`。服务端只信任 Netlify Identity 验证过的角色；URL、前端视角、自填资料和请求头不能授予权限。

不会把负责人邮箱写进客户端，也不会根据“第一个访问者”自动授予管理员权限。不需要 OWNER_EMAIL 环境变量。普通注册或登录不会自动成为承接方。

## 开发与验证

Node.js 24，pnpm 11.25.0。

```
pnpm install --frozen-lockfile
pnpm test
pnpm run build
```

`tests/schedule.test.mjs` 在 Postgres 兼容引擎中验证预约并发容量、权限伪造、一小时边界、周末任务和调整排期。GitHub Actions 自动运行测试与构建。

Identity 只能在已部署的 Netlify 网站验证，不能以本地模拟冒充登录验证。本次构建与七组数据/权限测试通过；线上登录、身份授予和实际部署尚待完成。
