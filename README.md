# FloraVision AI — AI-Powered Flower Species Classification Using Deep Learning and Transfer Learning

An end-to-end MCA final-year deep learning and full-stack computer vision platform that classifies **102 Oxford flower species** using **InceptionV3**, **MobileNetV2**, and **EfficientNetB0** with **Grad-CAM** explainable AI, a **Flask REST API**, a **MySQL** relational database, and a dark luxury botanical **React + TypeScript + Three.js** frontend.

---

## Project Architecture

```text
fuctl/
├── frontend/                  # React + Vite + TypeScript + Tailwind + R3F Three.js + GSAP
│   └── src/
│       ├── animations/        # MagneticButton, TiltCard, ScrollReveal, BotanicalCursor
│       ├── components/        # Navbar, Footer, DashboardShell
│       ├── context/           # JWT AuthContext
│       ├── hooks/             # useReducedMotion
│       ├── pages/             # Landing, Auth, Recognize, Models, Grad-CAM, Flowers, User & Admin Dashboards
│       ├── services/          # Typed Axios REST API client
│       ├── three/             # Procedural 3D Botanical Lotus/Orchid Scene
│       └── types/             # Shared TypeScript interfaces
├── backend/                   # Modular Flask REST API
│   ├── app.py
│   ├── config.py
│   ├── routes/                # auth, prediction, flower, model, admin blueprints
│   ├── controllers/           # Input validation & HTTP orchestration
│   ├── services/              # Auth/JWT, Image validation, TensorFlow inference, Grad-CAM
│   ├── models/                # MySQL repository queries
│   ├── database/              # Connection pool & schema initializer
│   └── requirements.txt
├── AI_Model/
│   ├── dataset/               # Oxford 102 downloader, verification, & stratified splits
│   ├── preprocessing/         # Architecture-specific ImageNet transforms
│   ├── training/              # Transfer learning + fine-tuning scripts & Colab notebook
│   ├── evaluation/            # Held-out test evaluator & class index mapping
│   ├── saved_models/          # Trained .keras checkpoints
│   └── gradcam/               # TensorFlow GradientTape Grad-CAM heatmap & overlay engine
├── database/
│   ├── schema.sql             # flower_ai_recognition 5-table MySQL schema
│   └── oxford102_catalog.py   # All 102 Oxford flower taxonomy records
├── documentation/             # Technical & academic documentation
├── reports/                   # Accuracy/loss curves, confusion matrices & model benchmarks
└── uploads/                   # Uploaded specimens, species thumbnails & Grad-CAM overlays
```

---

## Quick Start

### 1. MySQL Database Setup

Create `backend/.env` from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your MYSQL_USER, MYSQL_PASSWORD, and JWT_SECRET_KEY
```

Initialize the `flower_ai_recognition` schema and seed all 102 Oxford species:

```bash
.venv/bin/python backend/database/init_db.py
```

### 2. Dataset & Deep Learning Pipeline

Prepare the Oxford 102 Flowers dataset (downloads, verifies images, builds leak-free train/val/test splits, and extracts species thumbnails):

```bash
.venv/bin/python AI_Model/dataset/prepare_oxford102.py
```

Train and fine-tune InceptionV3, MobileNetV2, and EfficientNetB0 (or use `AI_Model/training/FloraVision_Colab_Training.ipynb` in Google Colab):

```bash
.venv/bin/python AI_Model/training/train_models.py --epochs-head 6 --epochs-finetune 4
```

Evaluate all trained models on the held-out test split and sync real metrics to MySQL:

```bash
.venv/bin/python AI_Model/evaluation/evaluate_models.py
```

### 3. Run Both Backend & Frontend Together (Recommended)

From the project root:

```bash
npm run dev
# Starts Flask API on http://127.0.0.1:5001 and Vite UI on http://localhost:5173
```

### 4. Or Run Separately

**Flask Backend:**
```bash
.venv/bin/python backend/app.py
# Runs on http://127.0.0.1:5001
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```
