# Lost & Found MERN Application — Production Deployment Guide

This guide provides step-by-step instructions for deploying the **Lost & Found MERN Application** to production using modern cloud platforms:

- **Frontend**: [Vercel](https://vercel.com)
- **Backend**: [Render](https://render.com) (or [Railway](https://railway.app))
- **Database**: [MongoDB Atlas](https://www.mongodb.com/atlas)
- **Image Storage**: [Cloudinary](https://cloudinary.com)

---

## Architecture Overview

```
[ User Browser / Client ]
            │
            ▼ (HTTPS)
   [ Vercel (Frontend SPA) ]
            │
            ▼ (REST API / JWT / CORS)
   [ Render / Railway (Node.js/Express Backend) ]
       │                                │
       ▼                                ▼
[ MongoDB Atlas ]             [ Cloudinary Storage ]
 (Database Cluster)              (Optimized Media)
```

---

## 1. Prerequisites

Before starting deployment, ensure you have:

- [Node.js](https://nodejs.org) (v18 or v20 LTS) and `npm` installed locally.
- A [GitHub](https://github.com) account with the project repository.
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) account.
- A free [Cloudinary](https://cloudinary.com) account.
- A [Render](https://render.com) or [Railway](https://railway.app) account.
- A [Vercel](https://vercel.com) account.

---

## 2. MongoDB Atlas Setup

1. **Log in** to your MongoDB Atlas dashboard.
2. **Create a Database Cluster** (Shared M0 free tier is sufficient).
3. **Create a Database User**:
   - Go to **Security** → **Database Access**.
   - Click **Add New Database User**.
   - Select **Password Authentication**, create a username (e.g. `app_user`) and a secure password.
   - Assign the **Read and write to any database** role.
4. **Configure Network Access**:
   - Go to **Security** → **Network Access**.
   - Click **Add IP Address**.
   - Select **Allow Access from Anywhere** (`0.0.0.0/0`) so cloud servers (Render/Railway) can connect dynamically.
5. **Obtain Connection String**:
   - Go to **Database** → **Connect** → **Drivers** (Node.js).
   - Copy the connection URI:
     ```
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/lost_and_found?retryWrites=true&w=majority
     ```
   - Replace `<username>` and `<password>` with your database user credentials.

---

## 3. Cloudinary Image Storage Setup

1. **Log in** to your Cloudinary dashboard.
2. Under **Product Environment Credentials**, copy:
   - **Cloud Name** (`CLOUDINARY_CLOUD_NAME`)
   - **API Key** (`CLOUDINARY_API_KEY`)
   - **API Secret** (`CLOUDINARY_API_SECRET`)
3. The application automatically uploads item images to the `lost-and-found/items` folder.

---

## 4. GitHub Repository Setup

1. Verify that sensitive environment files are excluded from Git:
   ```bash
   git status
   ```
   Confirm `.env` and `*.env` files are **NOT** tracked.
2. Push your clean code to your GitHub repository:
   ```bash
   git add .
   git commit -m "Prepare project for production deployment"
   git push origin main
   ```

---

## 5. Backend Deployment (Render)

1. Log in to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository.
4. Configure the Web Service settings:
   - **Name**: `lost-and-found-api`
   - **Region**: Select the region closest to your users.
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: `Free`
5. Configure **Environment Variables** in Render:

| Variable Name | Description / Example Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `PORT` | `5000` (or leave default assigned by Render) |
| `MONGO_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/lost_and_found` |
| `JWT_SECRET` | `your_64_character_random_secret_string` |
| `CLIENT_URL` | `https://your-frontend-domain.vercel.app` *(update after Step 7)* |
| `CLOUDINARY_CLOUD_NAME` | `your_cloudinary_cloud_name` |
| `CLOUDINARY_API_KEY` | `your_cloudinary_api_key` |
| `CLOUDINARY_API_SECRET` | `your_cloudinary_api_secret` |

6. Click **Create Web Service**.
7. Once deployment finishes, copy your live backend URL (e.g. `https://lost-and-found-api.onrender.com`).

---

## 6. Frontend Deployment (Vercel)

1. Log in to [Vercel Dashboard](https://vercel.com).
2. Click **Add New…** → **Project**.
3. Import your GitHub repository.
4. Configure the Project Settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click `Edit` and select `client`.
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
5. Configure **Environment Variables** in Vercel:

| Variable Name | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://lost-and-found-api.onrender.com/api` |

*(Ensure `/api` is included at the end of the URL)*

6. Click **Deploy**.
7. When the build completes, copy your live frontend URL (e.g. `https://lost-and-found-app.vercel.app`).

---

## 7. Connecting Frontend & Backend (CORS Finalization)

1. Go back to your **Render Web Service Dashboard** → **Environment**.
2. Update the `CLIENT_URL` environment variable:
   ```
   CLIENT_URL=https://lost-and-found-app.vercel.app
   ```
3. Save changes. Render will automatically redeploy the backend with the new CORS origin allowed.

---

## 8. Verifying Production Deployment

### 8.1 Health Endpoint Check
Visit in your browser or run via curl:
```bash
curl -i https://lost-and-found-api.onrender.com/api/health
```
**Expected Response (200 OK)**:
```json
{
  "success": true,
  "message": "API is running"
}
```

### 8.2 Production API Verification
- `POST /api/auth/register`: Create a new user account.
- `POST /api/auth/login`: Authenticate and receive JWT.
- `GET /api/items`: Retrieve paginated items list.
- `POST /api/items`: Create an item with image upload to Cloudinary.
- `POST /api/claims`: Submit an ownership claim for a found item.

### 8.3 Production Frontend Verification
- Navigate to `https://lost-and-found-app.vercel.app/`.
- Test user registration and login.
- Report a Lost item and a Found item with image uploads.
- Refresh the browser on protected sub-routes (e.g., `/items/create`, `/dashboard`, `/items/:id/claims`) to verify SPA routing (`vercel.json`) works without 404 errors.
- Test claim submission, approval, and rejection workflows.

---

## 9. Common Deployment Issues & Troubleshooting

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **CORS error in browser console** | `CLIENT_URL` on backend does not match the exact frontend URL (including `https://` without trailing slash). | Set `CLIENT_URL=https://your-frontend.vercel.app` on Render and restart service. |
| **MongoDB connection timeout (MongooseServerSelectionError)** | Atlas Network Access does not permit the cloud host IP. | In Atlas, set Network Access to `0.0.0.0/0`. |
| **Cloudinary upload fails (401 / 400)** | Missing or incorrect Cloudinary credentials on backend. | Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` environment variables. |
| **Page refresh returns 404 on Vercel** | SPA routing rewrite rule missing. | Ensure `client/vercel.json` exists with the rewrite rule to `/index.html`. |
| **Frontend API calls fail with 404** | `VITE_API_URL` missing `/api` suffix. | Set `VITE_API_URL=https://your-backend.onrender.com/api` and redeploy frontend. |
| **Render spin-down latency on Free tier** | Free tier services spin down after 15 minutes of inactivity. | Initial request may take 30-50s to wake up the server. |

---

## 10. Updating and Redeploying

Both Vercel and Render support automated Continuous Deployment (CD):
1. Make code changes in your local branch.
2. Verify changes locally:
   - Backend: `npm start`
   - Frontend: `npm run build`
3. Commit and push to GitHub:
   ```bash
   git commit -m "Enhance feature XYZ"
   git push origin main
   ```
4. Render and Vercel will automatically detect the commit, run the build process, and deploy the updated application with zero manual intervention.
