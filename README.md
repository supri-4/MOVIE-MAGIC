# MOVIE MAGIC 3D
**Immersive Cinema Experience with 3D Seat Selection and Real-Time Screen Visibility**

## Overview
Movie Magic 3D is a full-stack cinema ticketing platform built with **React**, **Vite**, **Three.js / React Three Fiber / Drei**, and a **Python Flask + Boto3** backend architected for **AWS EC2, Amazon DynamoDB, Amazon SNS, IAM Roles, Gunicorn, and Nginx** (with seamless **SQLite local development mode** when AWS is not configured).

## Key Features
1. **Interactive 3D Cinema Auditorium (`frontend/src/components/three/`)**
   - Metric-accurate 16.4m × 22.8m × 9.2m auditorium with curved CinemaScope screen, animated movie projection, burgundy velvet stage curtains, stepped stadium risers with woven carpet, center & side stairways with muted-gold step lights, acoustic wall ribs, warm wall sconces, ceiling baffles, and rear projection booth beam.
   - **92 individually clickable 3D seats** across 4 tiers: **Regular** (Rows A–B, ₹220), **Gold** (Rows C–E, ₹320), **Premium** (Rows F–G, ₹440), and **VIP Recliners** (Row H, ₹650).
   - Smooth hover & selection animations, status color-coding (Emerald Available, Royal Blue Selected, Muted Red Booked), and seated viewer silhouettes on booked seats for realistic sightline obstruction cues.

2. **Seat-Wise Real-Time 3D Screen Preview & "VIEW FROM MY SEAT"**
   - Dedicated live first-person virtual camera positioned at the exact 3D eye coordinates `(x, y, z)` of the inspected seat (`SeatPreviewViewport.jsx`), updating immediately as seats are clicked.
   - **"VIEW FROM MY SEAT"** flies the main auditorium camera smoothly into the seat for full-screen first-person inspection with gentle pointer head-look and a **"Return to 3D Auditorium"** control.

3. **Real-Time Screen Visibility Analysis (`frontend/src/utils/visibilityEngine.js`)**
   - Computes distance to screen, horizontal off-axis & FOV angles, vertical elevation tilt, apparent screen field coverage, and front-row sightline obstruction checks.
   - Rates seats as **Excellent View**, **Good View**, **Moderate View**, or **Restricted View** with an estimated visibility percentage (clearly distinguished as simulated geometric estimates).
   - Side-by-side **Seat Comparison** for up to 4 seats before booking.

4. **Booking, QR Tickets, Auth, Admin & AWS**
   - Mock payment checkout, unique `MM3D-XXXXXX` Booking IDs, scannable QR-code cinema passes, patron profile & booking history, and an Admin Management Console.
   - Duplicate seat prevention via atomic SQLite `BEGIN IMMEDIATE` transactions locally and DynamoDB optimistic conditional writes in AWS.

## Running Locally

### 1. Backend (Flask API — Local SQLite Mode)
```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```
The Flask server runs at `http://127.0.0.1:5000` in automatic SQLite local development mode (`movie_magic_3d.db`).

### 2. Frontend (React + Vite + Three.js)
Requires **Node.js 20+ / 22 LTS**:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api/*` requests directly to Flask on port `5000`).

To build production static assets served directly by Flask or Nginx:
```powershell
cd frontend
npm run build
```

## Running Tests
```powershell
.\.venv\Scripts\python.exe -m unittest tests/test_api.py -v
```

## AWS Deployment
See [AWS_DEPLOYMENT_GUIDE.md](AWS_DEPLOYMENT_GUIDE.md) and `deploy/` (`iam-policy.json`, `dynamodb-setup.py`, `movie-magic.service`, `nginx.conf`).
