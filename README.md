# RASD

RASD generates connected synthetic datasets for software testing and research. We built it for the **Tuwaiq and Replit Hackathon**.

**Team:** [@mohamed-alghazi](https://github.com/mohamed-alghazi) · [@mirroredmohammed](https://github.com/mirroredmohammed) · [@aysaama](https://github.com/aysaama)

![RASD quick generation and schema upload](docs/images/rasd-templates.png)

## How it works

- **Quick generation** lets you pick an employee, commerce or university template. Set the record count, review the tables and generate your data. You can also upload SQL, Prisma, SQLite or a project ZIP.
- **Saudi localization** adapts supported names, cities and contact details while preserving identifiers and relationships. Economic estimates are labeled separately from sourced values.
- **Chat** turns your requirements into a plan you can edit and approve.

RASD checks table relationships and supported calculations before exporting JSON, CSV, Excel or SQL.

## Run locally

Use Node.js 24 and npm.

```bash
git clone https://github.com/mohamed-alghazi/RASD.git
cd RASD
npm ci
npm run dev
```

Open the local address printed by Vite. To generate a first dataset without API keys, choose **التوليد السريع**, select **الجامعات**, enter 24 students and review the plan. After generation, download JSON to inspect the student records.

Chat requires a configured AI provider. Tavily is optional for live research. Keep credentials in a private environment file.

## Tests and build

```bash
npm test
npm run build
```

## Built with

TypeScript · React · Vite · Node.js · Fastify · OpenRouter · Tavily

[Development guide](docs/DEVELOPMENT.md) · [API reference](docs/API.md)
