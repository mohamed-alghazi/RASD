# RASD | AI-Powered Data Platform

Developed with my team for the **Tuwaiq and Replit Hackathon**.

**Team:** [@mohamed-alghazi](https://github.com/mohamed-alghazi) · [@mirroredmohammed](https://github.com/mirroredmohammed) · [@aysaama](https://github.com/aysaama)

![RASD application homepage](docs/images/rasd-homepage.png)

**RASD generates realistic, connected synthetic datasets and localizes foreign datasets for the Saudi context.** It helps developers and researchers prepare useful data for building, testing, and demonstrating their projects through a simple Arabic-first interface.

## Features

- **AI Chat:** Describe your requirements, review a dataset plan, and approve generation through a natural conversation.
- **Quick Generate:** Choose a built-in employees, commerce, or university template, review the plan, and generate validated synthetic data without an AI key or upload. You can also upload a supported database schema or project ZIP.
- **Saudi Localization:** Upload existing data and adapt supported names, locations, contact details, and economic values to the Saudi context while preserving identifiers and relationships.

RASD validates records, relationships, and supported financial calculations before export. Relevant Saudi research informs supported transformations, with estimates clearly distinguished from source-backed values.

## Built With

TypeScript · React · Vite · Node.js · Fastify · OpenRouter · Tavily

[Setup and development](docs/DEVELOPMENT.md)

Run locally using the documented setup. Templates, schema uploads and localization do not require an AI chat key; live evidence research is optional and clearly identified.

## Local template selection

![RASD quick generation template picker](docs/images/rasd-templates.png)

Verified locally: production build, 93 automated tests and a real browser workflow generating and downloading 24 synthetic student records. This is not a live AI or research-provider evaluation.
