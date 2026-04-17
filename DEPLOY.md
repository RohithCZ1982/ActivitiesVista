# ActivitiesVista — Deployment Guide

Stack:
- **Database** → Neon (already running)
- **Backend** → Render (free tier)
- **Frontend** → Netlify (free tier)

---

## Step 1 — Push code to GitHub

1. Go to https://github.com and create a new repository (e.g. `activitiesvista`).
2. In your project root (`c:\Softwares\ActivitiesVista`), open a terminal and run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/activitiesvista.git
git push -u origin main
```

> The `.gitignore` already excludes `node_modules`, `.env`, and build output.

---

## Step 2 — Deploy Backend on Render

### 2.1 Create a Web Service

1. Go to https://render.com and sign up / log in.
2. Click **New → Web Service**.
3. Connect your GitHub account and select the `activitiesvista` repository.

### 2.2 Configure the service

| Setting | Value |
|---|---|
| **Name** | `activitiesvista-api` (or anything you like) |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |
| **Plan** | Free |

### 2.3 Add Environment Variables

In the Render dashboard → **Environment** tab, add:

| Key | Value |
|---|---|
| `DATABASE_URL` | Your Neon connection string (same as your local `.env`) |
| `JWT_SECRET` | Any long random string, e.g. `my-super-secret-key-2024` |
| `FRONTEND_URL` | *(leave blank for now — fill in after Netlify deploy)* |
| `NODE_ENV` | `production` |

Click **Save Changes** → Render will deploy automatically.

### 2.4 Copy your backend URL

Once deployed, Render gives you a URL like:
```
https://activitiesvista-api.onrender.com
```
Keep this — you need it for the frontend.

---

## Step 3 — Deploy Frontend on Netlify

### 3.1 Create a site

1. Go to https://netlify.com and sign up / log in.
2. Click **Add new site → Import an existing project**.
3. Connect GitHub and select the same `activitiesvista` repository.

### 3.2 Configure the build

| Setting | Value |
|---|---|
| **Base directory** | `frontend` |
| **Build command** | `npm run build` |
| **Publish directory** | `frontend/dist` |

### 3.3 Add Environment Variables

In Netlify → **Site configuration → Environment variables**, add:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://activitiesvista-api.onrender.com` *(your Render URL — no trailing slash)* |

Click **Deploy site**.

### 3.4 Copy your Netlify URL

Netlify gives you a URL like:
```
https://activitiesvista.netlify.app
```

---

## Step 4 — Connect backend CORS to Netlify

1. Go back to your **Render** dashboard → Environment tab.
2. Set `FRONTEND_URL` to your Netlify URL:
   ```
   https://activitiesvista.netlify.app
   ```
3. Click **Save Changes** — Render redeploys automatically.

---

## Step 5 — Test the live app

1. Open your Netlify URL in a browser.
2. Log in with: `admin@coursevista.com` / `admin123`
3. Check that courses, batches, and registrations all load.
4. Test the public browse page at `/browse`.

---

## Custom Domain (optional)

- In Netlify → **Domain management**, add your own domain (e.g. `activitiesvista.in`).
- Netlify provides a free SSL certificate automatically.

---

## Updating the app after changes

After pushing new code to GitHub:
- **Render** redeploys the backend automatically.
- **Netlify** redeploys the frontend automatically.

No manual steps needed.

---

## Free tier limits

| Service | Limit |
|---|---|
| Render | 750 hrs/month (enough for 1 service); spins down after 15 min inactivity — first request after idle takes ~30 sec |
| Netlify | 100 GB bandwidth/month, 300 build minutes/month |
| Neon | 0.5 GB storage, 191 compute hours/month |

All limits are generous for a small studio management app.
