# ⬡ Resume ATS Optimizer

A simple SaaS-style web app that analyzes your resume against a job description using GPT-4o, gives you an ATS compatibility score, identifies missing keywords, and rewrites your resume to improve your chances.

---

## 📁 Folder Structure

```
resume-ats-optimizer/
│
├── app.py                  ← Main Flask backend (all server logic lives here)
├── requirements.txt        ← Python packages to install
├── .env.example            ← Template for your API key (copy to .env)
├── .gitignore              ← Files to exclude from git
│
├── templates/
│   └── index.html          ← Main HTML page (the UI)
│
├── static/
│   ├── css/
│   │   └── style.css       ← All styles
│   └── js/
│       └── main.js         ← Frontend JavaScript (form handling, rendering)
│
└── uploads/                ← Temp folder for uploaded files (auto-created)
```

---

## 🚀 Setup Guide (Step by Step)

### Step 1 — Make sure Python is installed

Open your terminal and check:

```bash
python --version
# Should show Python 3.9 or newer
```

If not installed, download from https://python.org

---

### Step 2 — Download / Clone the project

If you have git:
```bash
git clone <your-repo-url>
cd resume-ats-optimizer
```

Or just download the ZIP and extract it, then `cd` into the folder.

---

### Step 3 — Create a virtual environment (recommended)

A virtual environment keeps your project's packages separate from your system Python.

```bash
# Create the environment
python -m venv venv

# Activate it (Mac/Linux):
source venv/bin/activate

# Activate it (Windows):
venv\Scripts\activate
```

You'll see `(venv)` in your terminal when it's active. ✓

---

### Step 4 — Install Python dependencies

```bash
pip install -r requirements.txt
```

This installs Flask, OpenAI SDK, pdfplumber, python-docx, and other required packages.

---

### Step 5 — Add your OpenAI API key

1. Get your API key from: https://platform.openai.com/api-keys
2. Copy the example env file:
   ```bash
   cp .env.example .env
   ```
3. Open `.env` in any text editor and paste your key:
   ```
   OPENAI_API_KEY=sk-your-actual-key-here
   ```

> ⚠️ Never share your `.env` file or commit it to GitHub. It's already in `.gitignore`.

---

### Step 6 — Load the environment variables

Flask needs to read the `.env` file. The `python-dotenv` library handles this. 
Add this at the top of `app.py` if it's not already there (it is):

```python
from dotenv import load_dotenv
load_dotenv()
```

This is already included in the app — just making sure you know how it works!

---

### Step 7 — Run the app

```bash
python app.py
```

You should see:
```
 * Running on http://127.0.0.1:5000
 * Debug mode: on
```

---

### Step 8 — Open in browser

Visit: **http://localhost:5000**

---

## 🖥️ How to Use

1. Click **"Upload Resume"** and select your resume (PDF or DOCX)
2. Paste a job description into the text box
3. Click **"Analyze Resume"**
4. Wait ~10–20 seconds for GPT-4o to analyze
5. View your:
   - **ATS Score** (0–100%)
   - **Matching Keywords** (green)
   - **Missing Keywords** (red)
   - **Improvement Suggestions**
   - **Rewritten Resume** (copy with one click)

---

## 🛠️ Troubleshooting

| Problem | Solution |
|---|---|
| `ModuleNotFoundError` | Run `pip install -r requirements.txt` again |
| `openai.AuthenticationError` | Check your `.env` file has the right API key |
| Can't extract text from PDF | Make sure the PDF has real text (not a scanned image) |
| Port 5000 already in use | Change `port=5000` to `port=5001` in `app.py` |
| `FileNotFoundError: uploads/` | It's created automatically — just run the app |

---

## 💡 How It Works (Brief Overview)

```
User uploads resume + pastes JD
        ↓
Flask receives the file
        ↓
pdfplumber or python-docx extracts text
        ↓
Text + JD sent to GPT-4o via OpenAI API
        ↓
GPT-4o returns JSON with score, keywords, suggestions, rewrite
        ↓
Flask sends JSON to browser
        ↓
JavaScript renders the results in the UI
```

---

## 📦 Dependencies Explained

| Package | Purpose |
|---|---|
| `flask` | Web server framework — handles URL routes |
| `openai` | Official OpenAI Python SDK |
| `pdfplumber` | Extracts readable text from PDF files |
| `python-docx` | Reads text from .docx Word documents |
| `werkzeug` | Secures uploaded filenames (prevent path attacks) |
| `python-dotenv` | Loads API keys from `.env` file |

---

## 🔒 Security Notes (for when you deploy)

- Never expose your `OPENAI_API_KEY` in frontend code
- Remove `debug=True` in `app.py` before deploying
- Add file size limits to prevent abuse
- Consider adding rate limiting for public deployments

---

## 📄 License

MIT — free to use, modify, and distribute.
