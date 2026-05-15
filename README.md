# VidyaVahan — District School Performance Tracker

> A production-grade MERN Stack analytics dashboard for district education officers to monitor school performance metrics across schools, blocks, and districts.

![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=flat-square)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0+-brightgreen?style=flat-square)
![React](https://img.shields.io/badge/React-19+-blue?style=flat-square)
![Redis](https://img.shields.io/badge/Redis-7.0+-red?style=flat-square)

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────┐
│   React + Vite  │────▶│  Node.js + Express   │────▶│  MongoDB    │
│   (Tailwind)    │     │  (REST API)          │     │  (Data)     │
│   (Recharts)    │     │                      │     └─────────────┘
│   (useMemo)     │     │  ┌──────────────┐    │     ┌─────────────┐
└─────────────────┘     │  │ fast-csv     │    │────▶│  Redis      │
                        │  │ (streaming)  │    │     │  (Cache)    │
                        │  └──────────────┘    │     └─────────────┘
                        └──────────────────────┘
```

## 🎯 Key Technical Concepts

| Concept | Implementation |
|---------|---------------|
| **Streaming CSV** | `fs.createReadStream()` → `fast-csv.parse()` → batch `insertMany` |
| **Error-Tolerant Bulk Insert** | `insertMany({ ordered: false })` — invalid rows don't stop valid ones |
| **5 Aggregation Pipelines** | District rollup, Gender analysis, Grade analysis, $bucket dropout, Block ranking |
| **$facet Multi-Dimensional** | Single query returns block + grade + gender analytics with benchmark |
| **Redis Cache-Aside** | Check cache → miss → MongoDB → store → 1hr TTL |
| **Cache Warming** | `node-cron` pre-computes analytics every 30 minutes |
| **useMemo Optimization** | Fetch data ONCE, derive filtered chart data without recalculation |
| **JWT Authentication** | Role-based access: admin, district_officer, block_officer |

## 📁 Project Structure

```
VidyaVahan/
├── backend/
│   ├── config/           # DB + Redis connection
│   ├── controllers/      # Route handlers (auth, upload, analytics)
│   ├── cron/             # Cache warming cron job
│   ├── middleware/        # JWT auth, error handler
│   ├── models/           # Mongoose schemas (User, SchoolPerformance, UploadHistory)
│   ├── redis/            # Cache service (cache-aside pattern)
│   ├── routes/           # Express route definitions
│   ├── services/         # Business logic (CSV streaming, aggregation pipelines)
│   ├── uploads/          # Multer temp file storage
│   ├── utils/            # ApiResponse formatter, asyncHandler
│   ├── validations/      # CSV row validator
│   ├── server.js         # Entry point
│   └── package.json
├── frontend/
│   └── src/
│       ├── charts/       # Recharts components (Bar, Pie, Line, Area)
│       ├── components/   # KPICard, FilterPanel, Skeletons
│       ├── context/      # AuthContext (JWT state management)
│       ├── hooks/        # useAnalytics (useMemo optimization)
│       ├── layouts/      # DashboardLayout (sidebar + content)
│       ├── pages/        # Dashboard, Analytics, Upload, BlockRanking, FacetAnalysis
│       └── services/     # Axios API layer with JWT interceptor
├── sample-data/          # Sample CSV files
└── README.md
```

## 🚀 Setup Instructions

### Prerequisites

- **Node.js** >= 18
- **MongoDB** >= 6.0 (running locally or MongoDB Atlas)
- **Redis** >= 7.0 (running locally)

### 1. Clone & Install

```bash
# Backend
cd backend
cp .env.example .env
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/vidyavahan
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

### 3. Start Services

```bash
# Terminal 1: Start MongoDB
mongod

# Terminal 2: Start Redis
redis-server

# Terminal 3: Start Backend
cd backend && npm run dev

# Terminal 4: Start Frontend
cd frontend && npm run dev
```

### 4. First Steps

1. Open `http://localhost:5173`
2. Register a new account
3. Upload the sample CSV from `sample-data/schools.csv`
4. Explore the dashboard!

## 📊 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get profile |
| POST | `/api/upload/csv` | Upload CSV (streaming) |
| GET | `/api/upload/history` | Upload history |
| GET | `/api/analytics/summary` | Dashboard KPIs |
| GET | `/api/analytics/district` | District rollup |
| GET | `/api/analytics/gender` | Gender analysis |
| GET | `/api/analytics/grades` | Grade-wise analysis |
| GET | `/api/analytics/dropout-buckets` | $bucket analysis |
| GET | `/api/analytics/block-ranking` | Block ranking |
| GET | `/api/analytics/facet-analysis` | $facet multi-dimensional |
| GET | `/api/analytics/filters` | Filter options |

All analytics endpoints support query params: `district`, `block`, `grade`, `gender`, `schoolType`, `year`

## 📄 Sample CSV Format

```csv
schoolName,district,block,schoolType,grade,gender,totalStudents,enrolledStudents,dropoutCount,passPercentage,teacherAttendance,studentAttendance,year
Govt Primary School,Jaipur,Sanganer,Government,1,Boys,120,115,5,78.5,92.3,85.6,2024
```

**Valid values:**
- `schoolType`: Government, Private, Aided, Central
- `gender`: Boys, Girls, Co-Ed
- `year`: 2000-2030

## 🔑 Performance Optimizations

### Streaming (Memory: ~5MB constant)
```
BAD:  fs.readFileSync() → parse() → insertMany()  // 500MB+ for large files
GOOD: fs.createReadStream() → fast-csv → batch insertMany()  // ~5MB always
```

### MongoDB Indexes
```javascript
{ district: 1, block: 1, year: 1 }  // Compound index for 90% of queries
{ schoolName: 1, district: 1, block: 1, grade: 1, gender: 1, year: 1 }  // Unique constraint
```

### Redis Cache-Aside
```
Request 1: Client → Redis (MISS) → MongoDB (500ms) → Redis (SET) → Client
Request 2: Client → Redis (HIT, 1ms) → Client
```

### useMemo
```javascript
// Only recalculates when rawData.district changes
const chartData = useMemo(() => transform(rawData.district), [rawData.district]);
```

---

*Built with ❤️ for B.Tech Full Stack Web Development*
