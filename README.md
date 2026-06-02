# StockStream - Inventory & Order Management System

StockStream is a simplified, highly responsive, and robust **Inventory & Order Management System** built with a **Python FastAPI** backend, a **React (Vite) / Vanilla CSS** frontend, and a **PostgreSQL** database (with seamless **SQLite** fallback for frictionless local onboarding).

The application is containerized using **Docker** and orchestrated with **Docker Compose**.

---

## 🌟 Key Features

1. **Dashboard & Metrics**: Real-time Key Performance Indicators (KPIs) showing Total Revenue, Orders, Customers, and Low Stock Alerts alongside an SVG price distribution chart.
2. **Product Catalog**: Full CRUD operations for managing products, tracking real-time stock levels, searching, and filtering items.
3. **Customer Relationship Manager (CRM)**: Manage customer contact profiles, value tracking (sum of orders), and customer-specific purchase histories.
4. **Checkout Wizard**: An interactive order-placement tool featuring:
   - Dynamic customer selection.
   - Multi-item checkout baskets.
   - Client-side stock warnings.
   - Live transaction totals.
   - Transactional, atomic database execution.

---

## 🛡️ Business Rules & Transaction Safety

- **SKU Uniqueness**: Every product must have a globally unique Stock Keeping Unit (SKU) code. Duplicate SKU creations or updates are rejected.
- **Customer Email Uniqueness**: Customer registrations enforce unique email addresses.
- **Atomic Stock Deductions**: Orders are placed inside a database transaction. If any ordered item exceeds available stock, the entire transaction is rolled back, no records are written, and a clear error is returned.
- **Transactional Stock Recovery**: Cancelling an order restores the stock quantities of its constituent items, keeping records in sync.

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([Browser Client]) -->|Port 3000| FE[React / Vite Frontend served via Nginx]
    FE -->|API Requests| BE[Python FastAPI Backend on Port 8000]
    BE -->|SQLAlchemy ORM| DB[(PostgreSQL Database on Port 5432)]
    BE -.->|Local Dev Fallback| Lite[(Local SQLite File)]
```

---

## 🛠️ Local Development Setup

Follow these instructions to run the frontend and backend services directly on your host machine.

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Run the Backend API
From the repository root directory:
```bash
# 1. Navigate to the backend folder
cd backend

# 2. Set up a virtual environment (optional but recommended)
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Start the FastAPI server (using local SQLite database file auto-creation)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
The API is now running at `http://localhost:8000`. You can inspect the interactive swagger documentation at `http://localhost:8000/docs`.

### 2. Run the React Frontend
From a new terminal session in the repository root directory:
```bash
# 1. Navigate to the frontend folder
cd frontend

# 2. Install NPM dependencies
npm install

# 3. Run the development server
npm run dev
```
Open your browser and navigate to `http://localhost:5173` (or the port specified in your console) to view StockStream.

---

## 🐳 Running with Docker Compose

Ensure Docker and Docker Compose are installed on your system. Run the following command from the root directory of the project:

```bash
docker-compose up --build
```

This single command will:
1. Initialize a **PostgreSQL** database container (`stockstream-db`) and initialize tables on startup.
2. Build and launch the **FastAPI** backend (`stockstream-backend`) pointing to the database container.
3. Build and launch the **React + Nginx** frontend (`stockstream-frontend`) hosted on port `3000`.

To view the application, go to `http://localhost:3000`. To access backend docs, visit `http://localhost:8000/docs`.

---

## 🧪 Running Automated Tests

A comprehensive pytest suite is included to verify SKU/email uniqueness and transaction-safe order execution.

To run tests locally:
```bash
# Verify using pytest from the root folder
pytest backend/test_backend.py
```

---

## 🚀 Deployment Instructions

Follow these steps to deploy the application online on free hosting services.

### 1. Push to GitHub
Initialize git and push to your remote repository:
```bash
git init
git add .
git commit -m "Initial commit of StockStream"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Deploy Backend & PostgreSQL (on Render)
1. **Create a PostgreSQL Database on Render**:
   - Go to [Render](https://render.com/) and create a new **PostgreSQL** service.
   - Copy the **Internal Database URL** or **External Database URL**.
2. **Deploy FastAPI Backend**:
   - Create a new **Web Service** on Render pointing to your GitHub repository.
   - Set Environment variables:
     - `DATABASE_URL`: Set to your Render PostgreSQL connection string.
     - `PYTHON_VERSION`: `3.11.2`
   - Set Build Command: `pip install -r requirements.txt` (or configure using the `backend/Dockerfile` using Render's Docker deployment mode).
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### 3. Deploy Frontend (on Vercel / Netlify / Render)
1. Create a new **Static Site** on Vercel or Netlify pointing to the `frontend/` directory.
2. Set Environment variable:
   - `VITE_API_URL`: Set to the public HTTPS URL of your backend deployed in Step 2.
3. Build Settings:
   - Build Command: `npm run build`
   - Output Directory: `dist`
