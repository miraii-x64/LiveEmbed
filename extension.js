const vscode = require("vscode");
const { readFile } = require("fs/promises");

const languages = ["javascript", "javascriptreact", "typescript", "typescriptreact"];

class live_embed {
    constructor(context) {
        this.editor = vscode.window.activeTextEditor;
        this.panel = null;
        this.version = context.extension.packageJSON.version;
        this.status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.status.text = "$(symbol-event) LiveEmbed";
        this.status.tooltip = "Open LiveEmbed";
        this.status.command = "live_embed.open";

        context.subscriptions.push(
            this.status,

            vscode.commands.registerCommand("live_embed.open", () => {
                return this.open();
            }),

            vscode.window.registerWebviewPanelSerializer("live_embed", {
                deserializeWebviewPanel: async (panel) => {
                    await this.setup(panel);
                }
            }),

            vscode.window.onDidChangeActiveTextEditor((editor) => {
                this.editor = editor || this.editor;
                this.refresh_status();
            }),

            vscode.workspace.onDidChangeConfiguration((event) => {
                if (event.affectsConfiguration("live_embed.show_status_bar")) {
                    this.refresh_status();
                }
            })
        );

        this.refresh_status();
    }

    refresh_status() {
        const enabled = vscode.workspace.getConfiguration("live_embed").get("show_status_bar", true);

        if (enabled && languages.includes(this.editor?.document.languageId)) {
            this.status.show();
        } else {
            this.status.hide();
        }
    }

    async open() {
        if (this.panel) {
            this.panel.reveal();
            return;
        }

        const panel = vscode.window.createWebviewPanel("live_embed", "LiveEmbed", vscode.ViewColumn.Beside, { enableScripts: true, retainContextWhenHidden: true });

        await this.setup(panel);
    }

    async setup(panel) {
        const { webview } = panel;

        this.panel = panel;
        webview.options = { enableScripts: true };

        panel.onDidDispose(() => {
            this.panel = null;
        });

        webview.onDidReceiveMessage((message) => {
            return this.receive(webview, message);
        });

        const html = await readFile(`${__dirname}/view.html`, "utf8");

        webview.html = html.replace("{{version}}", this.version);
    }

    async receive(webview, { type, code }) {
        if (type === "insert") {
            const done = await this.insert(code);

            return webview.postMessage({ type: "inserted", done });
        }
    }

    async insert(code) {
        if (!this.editor || this.editor.document.isClosed || !languages.includes(this.editor.document.languageId)) {
            vscode.window.showWarningMessage("LiveEmbed: open a JavaScript or TypeScript file first.");
            return false;
        }

        const editor = await vscode.window.showTextDocument(this.editor.document, this.editor.viewColumn);
        const { header, body } = this.split_imports(code, editor.document);
        const done = await editor.insertSnippet(new vscode.SnippetString().appendText(body));

        if (done && header) {
            await editor.edit((builder) => {
                builder.insert(new vscode.Position(this.import_line(editor.document), 0), header);
            });
        }

        return done;
    }

    import_line(document) {
        let line = 0;

        while (line < document.lineCount && /^(#!|["']use strict["'])/.test(document.lineAt(line).text)) {
            line += 1;
        }

        return line;
    }

    module_style(document, source) {
        const style = vscode.workspace.getConfiguration("live_embed").get("module_style", "auto");

        if (style !== "auto") {
            return style;
        }

        if (/\brequire\(/.test(source)) {
            return "require";
        }

        if (/^\s*import\s/m.test(source) || document.languageId.startsWith("typescript") || document.fileName.endsWith(".mjs")) {
            return "import";
        }

        return "require";
    }

    split_imports(code, document) {
        const match = code.match(/^const \{ (.*) \} = require\("discord\.js"\);\n\n/);

        if (!match) {
            return { header: "", body: code };
        }

        const [line, names] = match;
        const source = document.getText();

        const imported = [...source.matchAll(/\{([^}]*)\}\s*(?:=\s*require\(|from\s*)\Wdiscord\.js/g)].flatMap((found) => {
            return found[1].split(",").map((name) => {
                return name.trim();
            });
        });

        const missing = names.split(", ").filter((name) => {
            return name && !imported.includes(name);
        });

        if (!missing.length) {
            return { header: "", body: code.slice(line.length) };
        }

        const list = missing.join(", ");
        const statement = this.module_style(document, source) === "import" ? `import { ${list} } from "discord.js";\n` : `const { ${list} } = require("discord.js");\n`;
        const at = this.import_line(document);
        const next = at < document.lineCount ? document.lineAt(at).text : "";
        const tight = !next.trim() || /^(import\s|.*require\()/.test(next);

        return { header: tight ? statement : `${statement}\n`, body: code.slice(line.length) };
    }
}

exports.activate = (context) => {
    return new live_embed(context);
};
