# RASD

RASD creates synthetic test data for employee, online store and university databases. We built it for the **Tuwaiq and Replit Hackathon**.

**Team:** [@mohamed-alghazi](https://github.com/mohamed-alghazi) · [@mirroredmohammed](https://github.com/mirroredmohammed) · [@aysaama](https://github.com/aysaama)

![RASD quick generation and schema upload](docs/images/rasd-templates.png)

## How it works

Choose the university template and enter 24 students. RASD creates 24 student records and links each one to a department, a faculty and a university.

You can also upload a schema or ask the AI assistant to draft a plan. Review the plan, then generate and export the data as JSON, CSV, Excel or SQL.

## Run locally

Use Node.js 24 and npm.

```bash
git clone https://github.com/mohamed-alghazi/RASD.git
cd RASD
npm ci
npm run dev
```

Open the address printed by Vite. Templates work without an API key.

To enable chat with the default provider, copy `.env.example` to `.env`, set `OPENAI_API_KEY` and restart the server. Live web research also needs `TAVILY_API_KEY`.

## Tests and build

```bash
npm test
npm run build
```

[Development guide](docs/DEVELOPMENT.md) · [API reference](docs/API.md)
