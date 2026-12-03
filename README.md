# Mirli plugins

Plugins that connect AI assistants to [Mirli](https://mirli.app), the local AI
sound studio. Mirli itself lives at
[HamSanders/soundbox](https://github.com/HamSanders/soundbox). This repository
is kept small so plugin directories can read it.

| Plugin | For | Folder |
|---|---|---|
| Mirli | Claude Code, Cowork, Codex and the ChatGPT desktop app | [`plugins/mirli`](./plugins/mirli) |

One folder serves both:

- **Claude** reads `.claude-plugin/plugin.json` and `.mcp.json`. That file
  connects over HTTP to the Mirli app.
- **OpenAI** reads the portable `plugin.json` and `mcp.json`. That file starts
  the bundled stdio bridge.

## Install in Claude Code

Start the Mirli app, then:

```
/plugin install mirli --marketplace HamSanders/mirli-plugins
```

## Install in Codex or the ChatGPT desktop app

Start the Mirli app, then:

```
codex plugin marketplace add HamSanders/mirli-plugins
codex plugin add mirli@mirli
```

Or restart the ChatGPT desktop app and install Mirli from the Mirli
marketplace in the Plugins Directory. The plugin starts
`bridge/mirli-mcp.mjs` with Node 18 or later.

## Claude Desktop, and other clients that only start commands

Some MCP clients can only start a local command and talk to it over stdio.
[`plugins/mirli/bridge/mirli-mcp.mjs`](./plugins/mirli/bridge/mirli-mcp.mjs) is a small script for them.
It forwards every message to the Mirli app's MCP server, so all of Mirli's tools
and their progress updates come through. It has no dependencies beyond Node 18
or later. It sends nothing anywhere except the Mirli address.

Clone this repo, then add Mirli to `claude_desktop_config.json`
(Settings → Developer → Edit Config) and restart Claude Desktop:

```json
{
  "mcpServers": {
    "mirli": {
      "command": "node",
      "args": ["/absolute/path/to/mirli-plugins/plugins/mirli/bridge/mirli-mcp.mjs"]
    }
  }
}
```

The Mirli app has to be running. Set `MIRLI_URL` in the entry's `env` if Mirli
listens somewhere other than `http://127.0.0.1:17494/mcp`, and
`MIRLI_API_TOKEN` if you started Mirli with an access token.

`node scripts/test-bridge.mjs` checks the bridge against a running Mirli.

## Working on it

The skills in `plugins/mirli/skills` are copies of `server/skills` in the Mirli
repository. Edit them there, then copy them across:

```
node scripts/sync-skills.mjs ../soundbox
claude plugin validate ./plugins/mirli
```

Raise `version` in `plugins/mirli/.claude-plugin/plugin.json` with each Mirli
release.
