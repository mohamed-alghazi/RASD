# RASD

RASD creates synthetic test data for employee, online store and university databases. We built it for the **Tuwaiq and Replit Hackathon**.

**Team:** [@mohamed-alghazi](https://github.com/mohamed-alghazi) · [@mirroredmohammed](https://github.com/mirroredmohammed) · [@aysaama](https://github.com/aysaama)

![RASD desktop interface](docs/images/rasd-1440-en.png)

[Mobile view](docs/images/rasd-390-en.png)

## How it works

The university template links each student to a department, faculty and university. A class of 24 students generates 31 records across four tables.

RASD also accepts database schemas. In chat, the AI drafts a plan for review. The generator creates the records, checks relationships and exports JSON, CSV, Excel or SQL.

## Run locally

Node.js 24 · npm

```bash
git clone https://github.com/mohamed-alghazi/RASD.git
cd RASD
npm ci
npm run dev
```

Optional environment variables · `OPENAI_API_KEY` (chat) · `TAVILY_API_KEY` (web research)

## Tests and build

```bash
npm test
npm run build
```

[Development guide](docs/DEVELOPMENT.md) · [API reference](docs/API.md)
