# gh-repo-cleaner

Zero-dependency interactive CLI to cleanly delete multiple GitHub repositories at once.

## Usage

```sh
npx gh-repo-cleaner
```

### Options

- `--dry-run`: Preview selected repositories without deleting anything
- `-h, --help`: Show help message
- `-v, --version`: Show CLI version

## Features

- **Zero dependencies**: Uses Node.js `>=18.0.0` built-in `fetch`, `readline`, and `child_process`.
- **Automatic authentication**: Resolves your token from `GITHUB_TOKEN`, `gh auth token`, or a masked terminal prompt.
- **Safe by default**: Lists only repositories you own (`affiliation=owner`) with nothing selected by default (opt-in).
- **Interactive multi-select**: Navigate with `↑`/`↓`, toggle with `Space`, type to filter in real time, and confirm with `DELETE`.

## License

MIT
