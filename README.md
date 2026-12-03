# Mirli plugins

Plugins that connect AI assistants to [Mirli](https://mirli.app), the local AI
sound studio. Mirli itself lives at
[HamSanders/soundbox](https://github.com/HamSanders/soundbox). This repository
is kept small so plugin directories can read it.

| Plugin | For | Folder |
|---|---|---|
| Mirli | Claude Code and Cowork | [`plugins/mirli`](./plugins/mirli) |

## Install in Claude Code

Start the Mirli app, then:

```
/plugin install mirli --marketplace HamSanders/mirli-plugins
```

## Working on it

The skills in `plugins/mirli/skills` are copies of `server/skills` in the Mirli
repository. Edit them there, then copy them across:

```
node scripts/sync-skills.mjs ../soundbox
claude plugin validate ./plugins/mirli
```

Raise `version` in `plugins/mirli/.claude-plugin/plugin.json` with each Mirli
release.
