# CampusOS

A campus management app: React frontend + FastAPI backend + SQL database.

## Run it (needs Python 3.10+ and Node 18+)

**Terminal 1: backend**
```
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
API docs open at http://localhost:8000/docs

**Terminal 2: frontend**
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173, click "New here?", create an account, and you're in.

## Switch to PostgreSQL (Phase 3)
1. Install PostgreSQL and run `CREATE DATABASE campusos;`
2. `export DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/campusos`
3. Restart uvicorn. The tables are created automatically.

## Learning roadmap (follow your phases)
1. **Frontend**: read `frontend/src/index.css`, then `Dashboard.jsx`. Change colors, add a card.
2. **Backend**: open `/docs`, try each endpoint. Read `main.py` top to bottom.
3. **Database**: add a table `Attendance(user_id, date, present)` and replace the sample numbers in `/dashboard`.
4. **Full stack**: add a Profile page (`GET /me`) and a Messages page.
5. **Deploy**: push to GitHub; frontend on Vercel/Netlify, backend on Render, database on Neon/Supabase.
   Set `SECRET_KEY` and `DATABASE_URL` as environment variables, and update `API` in `frontend/src/api.js` and `allow_origins` in `main.py`.

## Next features to build yourself
- Roles: only admins can add/delete (check `user.role` in the routes)
- Search bar, edit buttons, real attendance table
- Clubs, Exams, Results pages (copy a line in `App.jsx` `pages` + a table in `main.py`)
