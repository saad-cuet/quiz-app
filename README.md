# Team Quiz App

A real-time Kahoot-style quiz app for team competitions.

---

## 🌍 Deploying for Cross-Country Access (Railway — Free)

Since associates are in different countries, deploy the app to the internet using **Railway** (free, supports WebSockets).

### Step 1 — Create a GitHub repository

On your Mac, open Terminal in the `quiz-app` folder:

```bash
git init
git add .
git commit -m "Initial quiz app"
```

Then go to [github.com](https://github.com), create a **new repository** (call it `quiz-app`), and push:

```bash
git remote add origin https://github.com/YOUR_USERNAME/quiz-app.git
git branch -M main
git push -u origin main
```

### Step 2 — Deploy on Railway

1. Go to [railway.app](https://railway.app) and sign in with GitHub
2. Click **New Project → Deploy from GitHub repo**
3. Select your `quiz-app` repository
4. Railway auto-detects the config and deploys
5. Once deployed, click **Settings → Networking → Generate Domain** to get a public URL like `https://quiz-app-production.up.railway.app`

### Step 3 — Run the competition

- **Host (your work laptop):** `https://your-railway-url/#/host` → PIN: `host1234`
- **Players (any country, any device):** `https://your-railway-url`

No WiFi sharing needed. Anyone with the link can join from anywhere.

---

## Setup (on your personal PC with Node.js)

### Step 1 — Copy the project

Copy the entire `quiz-app` folder to your personal PC.

### Step 2 — Install server dependencies

Open a terminal in the `quiz-app` folder and run:

```
cd server
npm install
```

### Step 3 — Install client dependencies

Open a **second** terminal in the `quiz-app` folder and run:

```
cd client
npm install
```

### Step 4 — Start the server

In the `server` terminal:

```
npm run dev
```

Server runs on **http://localhost:3001**

### Step 5 — Start the client

In the `client` terminal:

```
npm run dev
```

Client runs on **http://localhost:5173**

---

## How to run the competition

### Host

1. Open **http://localhost:5173/#/host** in your browser
2. Enter PIN: `host1234`
3. Share **http://YOUR_IP:5173** with all players (replace YOUR_IP with your machine's local IP, e.g. 192.168.1.10)
4. Wait for players to join, then click **Start Game**
5. After each question is answered (or timer runs out), click **Next Question**

### Players

1. Open the link shared by the host on their phone or laptop
2. Enter their name and wait in the lobby

### Finding your local IP (to share with players)

Run this in PowerShell:

```
ipconfig
```

Look for **IPv4 Address** under your Wi-Fi adapter (e.g. `192.168.1.10`).
All players must be on the **same Wi-Fi network**.

---

## Game Features

- Up to 18 players simultaneously
- 20-second timer per question with speed bonus scoring
- Live leaderboard after every question
- Host controls pace — advance manually or wait for auto-reveal
- Final podium with rankings

## Changing the Host PIN

Edit `server/index.js` line 9:

```js
const HOST_PIN = "host1234"; // change this
```

## Changing the question timer

Edit `server/index.js` line 10:

```js
const QUESTION_TIME = 20; // seconds per question
```
