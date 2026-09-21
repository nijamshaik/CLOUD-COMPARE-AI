# CloudCompare AI

A web application for comparing cloud services from AWS, GCP, Azure, and Oracle Cloud Infrastructure (OCI), and finding the best options for your needs.

## Project Structure

```
cloudcompare-ai/
├── frontend/
│   ├── index.html    # Main HTML file
│   ├── style.css   # Modern dark theme styles
│   └── script.js    # Frontend JavaScript
├── backend/
│   ├── server.js   # Express server with auto-init
│   └── routes.js   # API routes with ranking
├── database/
│   ├── schema.sql      # Database schema
│   └── sample_data.sql  # 36 services (12 compute, 12 storage, 12 database)
└── README.md
```

## Features

- Compare cloud services across 4 providers (AWS, GCP, Azure, OCI)
- Three service categories: Compute, Storage, Database
- Smart ranking algorithm with performance, popularity, and cost
- Best recommendation with detailed reasoning
- Cost, performance, and ranking charts
- Modern dark theme UI
- Auto-initializing database

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application

1. Start the server:
   ```bash
   cd cloudcompare-ai/backend
   node server.js
   ```

2. Open in browser:
   ```
   http://localhost:5000/frontend/index.html
   ```

## API Endpoints

- `POST /api/compare` - Compare services (category, hours, region, cpu, ram, storage)
- `GET /api/services` - Get all cloud services
- `GET /api/services/:category` - Get services by category
- `GET /api/regions` - Get available regions
- `GET /api/search?q=query` - Search services

## Example Compare Request

```bash
curl -X POST http://localhost:5000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"category": "compute", "hours": 730, "region": "all", "cpu": 2, "ram": 4, "storage": 100}'
```

## Database

The application uses SQLite with auto-initialization. On first run:
- Creates schema from `database/schema.sql`
- Inserts sample data from `database/sample_data.sql`
- 36 cloud services across all categories and providers

## Technologies

- Frontend: HTML, CSS, JavaScript, Chart.js
- Backend: Node.js, Express
- Database: SQLite

## License

MIT License
