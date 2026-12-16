<h1 align="center">LiveEmbed</h1>

## Features
> Discord-style preview of embeds, buttons, select menus and modals \
> Components V2: containers, text, sections, galleries and separators \
> Previews mentions, custom emojis and timestamps \

> Checks your message for invalid URLs and Discord limits \
> Generates discord.js code, the matching interaction handler, or raw JSON \
> Inserts at your cursor and adds the missing imports at the top of the file \

> Works in JavaScript and TypeScript, with `require` or `import` \
> Keeps your draft between sessions \
> Embed size counter against Discord's 6000 character limit

## Usage
Open he command palette and run **LiveEmbed: Open**, or press `Ctrl+K Ctrl+E` in a JS/TS file.
Build your message, then **Insert** (`Ctrl+Enter`) or **Copy** the result.

## Settings
| Setting | Default | Description |
| --- | --- | --- |
| `live_embed.module_style` | `auto` | `auto`, `require` or `import` |
| `live_embed.show_status_bar` | `true` | Status bar shortcut in JS/TS files |

## License
[MIT](LICENSE)