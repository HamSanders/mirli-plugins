# Mirli

Mirli makes sound effects, music and speech on your own computer with
open-weight models. This plugin connects Claude to the Mirli app, so you can ask
for a door slam, a voiced scene or a full sound pass over your game, and get WAV
files back on disk.

## What you need

- **The Mirli app, installed and running.** Download it from
  [mirli.app](https://mirli.app). It's free and open source (MIT). The plugin
  talks to the MCP server built into the app, at `http://127.0.0.1:17494/mcp`.
  Models download inside the app the first time you use them.
- **Claude Code, or Cowork running on your computer.** The plugin's server is on
  your machine, so Claude in a web browser can't reach it. Chat on claude.ai
  loads the skills but not the tools.

## Install

In Claude Code:

```
/plugin install mirli --marketplace HamSanders/mirli-plugins
```

If Mirli listens somewhere else (another port, or Docker on another machine),
change **Mirli MCP address** in the plugin's settings.

## What's in it

**27 tools** from the Mirli app: generate sounds and music, speak lines in saved
voices, build multi-track stories, add effects, split a mix into stems, and
search Mirli's docs. Every tool says whether it only reads, adds something new,
or changes or deletes something, so Claude asks before the destructive ones.

**Three skills** that tell Claude how to use them well:

| Skill | Use it for |
|---|---|
| `soundbox-sfx` | One sound effect, foley or ambience, with prompts the models respond to |
| `soundbox-sound-pass` | Every sound a game, app or video needs: list them, generate them, wire them in |
| `soundbox-voice-story` | Narration, dialogue and scripted scenes, voiced and mixed |

The skills keep the `soundbox-` names from before the project was renamed
Mirli.

## Use it

Start Mirli, then ask Claude, for example:

- "Make a heavy wooden door slamming in a stone corridor."
- "Do a sound pass on this game."
- "Write a 30-second radio ad for a bakery with two voices, then mix it down."

Generating takes seconds to a minute per sound. Speech is slower, because each
line is read on its own. Each result is a WAV file in Mirli's library, and Claude gets its
full path.

## What it runs and sends

The plugin is Markdown and JSON. It runs no code of its own and starts no
process.

- **Where calls go.** Tool calls go to the address in **Mirli MCP address**,
  `http://127.0.0.1:17494/mcp` by default, which is the Mirli app on your own
  computer. They carry what Claude passes to the tool: prompts, lyrics, script
  lines, voice and sound ids, and settings.
- **What leaves your machine.** Nothing, because of the plugin. Generation runs
  locally, and your prompts, voices and sounds stay in Mirli's data folder.
- **The conversation.** Tool results, such as file paths and sound details,
  come back into your conversation with Claude like any other tool result.

The Mirli app makes a few requests of its own, such as a once-a-day update check
and the model downloads you start. Its privacy page lists every one and how to
turn them off.

## Privacy Policy

The full policy is at
[mirli.app/docs/privacy](https://mirli.app/docs/privacy/). In short:

- **Data collection.** The plugin collects nothing. The Mirli app keeps no
  account and no install ID. Its daily update check sends only the version and
  platform, and you can turn it off.
- **Use and storage.** Prompts, voices, sounds and projects are stored only on
  your computer, in Mirli's data folder.
- **Third-party sharing.** None by the plugin. The app sends a prompt to a
  hosted provider only if you add one yourself in Mirli's settings.
- **Retention.** Your files stay until you delete them in Mirli. From the
  update check, the project keeps a daily count per version and platform, and
  nothing that identifies you.
- **Contact.** Open an issue at
  [github.com/HamSanders/soundbox/issues](https://github.com/HamSanders/soundbox/issues).

## Support

Report bugs and ask questions at
[github.com/HamSanders/soundbox/issues](https://github.com/HamSanders/soundbox/issues).
The [developer page](https://mirli.app/developers/) covers the MCP server, the
HTTP API and other agent clients.

## License

MIT. See [LICENSE](./LICENSE). Each model in Mirli has its own licence, and some
are non-commercial. The `list_models` tool reports each one.
