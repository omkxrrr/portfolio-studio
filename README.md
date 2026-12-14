# Portfolio & Freelance Studio (React + Java 21)

A personal portfolio and freelance studio website built with **React 19 + Vite** on the frontend and **Java 21 (`HttpServer`)** on the backend.

## Project Structure

- `frontend/` — React UI, modern CSS (`portfolio.css`), case studies, interactive CV modal, FAQ accordion, and accessible project inquiry form.
- `backend/src/com/studio/PortfolioServer.java` — Zero-dependency Java 21 REST API & static asset server (`/api/health`, `/api/portfolio`, `/api/contact`, `/api/inquiries`) storing submitted inquiries in `backend/data/inquiries.json`.
- `start.ps1` — Compiles the Java backend, builds the React frontend, and launches the full app at `http://localhost:8080`.

## Quick Start (Single Command)

```powershell
.\start.ps1
```

Then open **http://localhost:8080** in your browser.

## Development Mode (Hot Reload + Java API)

Terminal 1 (Java API on port 8080):
```powershell
javac -d backend\out backend\src\com\studio\PortfolioServer.java
java -cp backend\out com.studio.PortfolioServer
```

Terminal 2 (React Dev Server on port 5173, proxying `/api/*` to Java):
```powershell
cd frontend
npm run dev
```

## How to Customize With Your Own Details

Edit `frontend/src/data/portfolioData.js` to replace:
- `profile` (`brandWordmark`, `fullName`, `email`, `location`, `education`, `tools`)
- `projects` (your real projects, case studies, and metrics)
- `services`, `process`, and `faqs`
