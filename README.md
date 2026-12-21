# Workspace content search

A DeepSeek Harness plugin that extends the **native workspace files sidebar search** to search file contents, not just file names.

The stock `files` sidebar is replaced by this bundle's fork of the shipped workspace-files client. The search field, hidden-entry toggle, exclusion rules, `.gitignore` switch, tree, preview navigation, and sidebar seats stay in place; the results area now groups content hits by file and draws each matched line with the query highlighted.

## Behavior

- Type in the same sidebar search box. Content is searched case-insensitively with the packaged ripgrep binary and the workspace's existing hidden / ignore / exclusion preferences.
- File-name and path matches still appear, including matched directories and the original directory tree, so the old filename search keeps working. Content-hit files are added to the same tree.
- Each file with content hits has a chevron that expands or collapses its lines. Expanded lines show line numbers and matched line text, with every occurrence of the query in file names, directory paths, and matched lines highlighted.
- Click a matched line to open the file in a sidebar preview and jump to that line. The file row itself opens a name-only match.
- The search is read-only. The Host route is authenticated with DSH's browser-request checks and searches only inside the selected Session's workspace.
- Every search is bounded: files, matches, line length, file size, and runtime are capped; the sidebar reports when a result may be truncated.

## In-file find

The document preview header also carries a magnifier button. It opens an inline find bar over the open file:

- Find literal text in the rendered code, plain-text, or Markdown preview
- Highlight every match and the current match, scroll to the current match
- `Enter` / `Shift+Enter` or the arrow buttons move to the next / previous match
- `Aa` toggles case-sensitive matching; `Esc` closes the bar
- Matches refresh when more pages load or the preview re-renders

The in-file search runs on the content currently loaded in the preview, so for a very large paginated file only the rendered pages are searched.

## Install

From this directory, install the bundle into the `web` profile with **Plugins → Add plugin** or:

```sh
dsh plugin --profile web add /absolute/path/to/dsh-files-content-search
```

The bundle patch disables the stock `ui-sidebar-files` row and enables `dsh-files-content-search`; disabling or uninstalling the bundle restores the stock sidebar.

## Configuration

Optional row config:

```yaml
- id: dsh-files-content-search
  config:
    maxFiles: 200
    maxMatches: 500
    maxPerFile: 50
    maxLineLength: 400
    maxFileBytes: 1048576
    graceMs: 3000
    timeoutMs: 30000
    stderrMaxBytes: 65536
```

## Limitations

- The in-file finder relies on the CSS Custom Highlight API, available in current Chromium-based browsers and the DSH desktop client.
- This bundle forks the shipped workspace-files client; a future DSH release that changes its client APIs may require adapting the fork.
- Matching is literal and case-insensitive. This first version does not add regex, whole-word, or case-sensitive toggles.
- Like the stock workspace-file search, results are workspace-scoped; files outside the Session workspace are not searched.
- Content results depend on the packaged ripgrep executable being available through DSH's subprocess provider.
