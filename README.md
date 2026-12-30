# Taarifa CMS Extensions Registry

Official registry of modules and themes for **Taarifa CMS**.

## How to Submit an Extension

1. Fork this repository.
2. Create a new file `entries/<id>.json` (e.g., `entries/redirects.json`).
3. Fill in the required fields:

```json
{
  "id": "redirects",
  "type": "module",
  "name": "redirects",
  "title": "Redirects & 404 Monitor",
  "version": "1.0.0",
  "category": "SEO & Traffic",
  "author": "Taarifa Core Team",
  "description": "Manage 301/302 URL redirects and capture 404 Not Found hits in real time.",
  "source": "github:TaarifaCMS/taarifa-module-redirects@v1.0.0"
}
```

4. Open a Pull Request targeting the `main` branch. Once validated and merged, `CATALOG.md` and `catalog.json` will be updated automatically.
