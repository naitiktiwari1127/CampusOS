import os, hashlib, secrets, datetime as dt
import jwt
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.orm import declarative_base, sessionmaker

# SQLite by default (zero setup). For PostgreSQL set:
# DATABASE_URL=postgresql://user:pass@localhost:5432/campusos
DB_URL = os.getenv("DATABASE_URL", "sqlite:///./campusos.db")
if DB_URL.startswith("postgres://"):
    DB_URL = DB_URL.replace("postgres://", "postgresql+psycopg2://", 1)
elif DB_URL.startswith("postgresql://"):
    DB_URL = DB_URL.replace("postgresql://", "postgresql+psycopg2://", 1)
SECRET = os.getenv("SECRET_KEY", "change-me-in-production")
engine = create_engine(DB_URL, connect_args={"check_same_thread": False} if DB_URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

# ---------- Tables ----------
# Every table except User has user_id, so each row belongs to one student.
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String); email = Column(String, unique=True); password = Column(String)
    role = Column(String, default="student")

class Course(Base):
    __tablename__ = "courses"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    name = Column(String); code = Column(String); credits = Column(Integer)

class Assignment(Base):
    __tablename__ = "assignments"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    title = Column(String); course = Column(String); due = Column(String)   # due = "YYYY-MM-DD"
    done = Column(Integer, default=0)   # 0 = pending, 1 = finished

class Event(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    title = Column(String); date = Column(String); time = Column(String); tag = Column(String)

class Announcement(Base):   # shown as "Notes" in the app
    __tablename__ = "announcements"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    title = Column(String); body = Column(String)
    created = Column(String, default=lambda: str(dt.date.today()))

class Attendance(Base):
    __tablename__ = "attendance"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    date = Column(String)       # e.g. "2026-11-24"
    present = Column(Integer)   # 1 = present, 0 = absent

Base.metadata.create_all(engine)

# ---------- Schemas (what the API accepts) ----------
class CourseIn(BaseModel): name: str; code: str; credits: int = 4
class AssignmentIn(BaseModel): title: str; course: str; due: str
class EventIn(BaseModel): title: str; date: str; time: str = ""; tag: str = "College"
class AnnouncementIn(BaseModel): title: str; body: str = ""
class RegisterIn(BaseModel): name: str; email: str; password: str
class MarkIn(BaseModel): present: bool = True

# ---------- Auth helpers ----------
def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(8)
    return salt + "$" + hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 100_000).hex()

def check_pw(pw, stored):
    return hash_pw(pw, stored.split("$")[0]) == stored

def make_token(email):
    exp = dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=1)
    return jwt.encode({"sub": email, "exp": exp}, SECRET, "HS256")

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

oauth = OAuth2PasswordBearer(tokenUrl="auth/login")

def current_user(token: str = Depends(oauth), db=Depends(get_db)):
    try:
        email = jwt.decode(token, SECRET, algorithms=["HS256"])["sub"]
    except Exception:
        raise HTTPException(401, "Invalid or expired token")
    user = db.query(User).filter_by(email=email).first()
    if not user: raise HTTPException(401, "User not found")
    return user

def to_dict(row):
    return {c.name: getattr(row, c.name) for c in row.__table__.columns if c.name != "password"}

# ---------- App ----------
app = FastAPI(title="CampusOS API")
FRONTEND_URL = os.getenv("FRONTEND_URL", "")
origins = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174"]
if FRONTEND_URL:
    origins.append(FRONTEND_URL.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"], allow_headers=["*"],
)

@app.post("/auth/register")
def register(data: RegisterIn, db=Depends(get_db)):
    if db.query(User).filter_by(email=data.email).first():
        raise HTTPException(400, "Email already registered")
    db.add(User(name=data.name, email=data.email, password=hash_pw(data.password)))
    db.commit()
    return {"ok": True}

@app.post("/auth/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db=Depends(get_db)):
    user = db.query(User).filter_by(email=form.username).first()
    if not user or not check_pw(form.password, user.password):
        raise HTTPException(401, "Wrong email or password")
    return {"access_token": make_token(user.email), "token_type": "bearer"}

@app.get("/me")
def me(user=Depends(current_user)):
    return to_dict(user)

# ---------- Attendance (personal) ----------
def week_attendance(db, user):
    """This student's attendance for each day, Monday to Sunday (100 = present)."""
    today = dt.date.today()
    monday = today - dt.timedelta(days=today.weekday())
    result = []
    for i in range(7):
        day = str(monday + dt.timedelta(days=i))
        row = db.query(Attendance).filter_by(user_id=user.id, date=day).first()
        result.append(100 if row and row.present else 0)
    return result

@app.post("/attendance/mark")
def mark_attendance(data: MarkIn, db=Depends(get_db), user=Depends(current_user)):
    today = str(dt.date.today())
    row = db.query(Attendance).filter_by(user_id=user.id, date=today).first()
    if row: row.present = int(data.present)
    else: db.add(Attendance(user_id=user.id, date=today, present=int(data.present)))
    db.commit()
    return {"ok": True}

@app.get("/dashboard")
def dashboard(db=Depends(get_db), user=Depends(current_user)):
    return {
        "courses": db.query(Course).filter_by(user_id=user.id).count(),
        "assignments": db.query(Assignment).filter_by(user_id=user.id, done=0).count(),
        "events": db.query(Event).filter_by(user_id=user.id).count(),
        "announcements": db.query(Announcement).filter_by(user_id=user.id).count(),
        "attendance": week_attendance(db, user),
    }

# ---------- Profile ----------
@app.get("/profile")
def profile(db=Depends(get_db), user=Depends(current_user)):
    today = str(dt.date.today())
    marks = db.query(Attendance).filter_by(user_id=user.id).all()
    present = sum(m.present or 0 for m in marks)
    tasks = db.query(Assignment).filter_by(user_id=user.id).all()
    return {
        "name": user.name,
        "email": user.email,
        "attendance": {
            "present": present,
            "absent": len(marks) - present,
            "total": len(marks),
            "percent": round(100 * present / len(marks)) if marks else 0,
        },
        "courses": db.query(Course).filter_by(user_id=user.id).count(),
        "tasks": {
            "done": sum(1 for t in tasks if t.done),
            "pending": sum(1 for t in tasks if not t.done),
            "overdue": sum(1 for t in tasks if not t.done and t.due and t.due < today),
        },
    }

# One loop creates list / add / delete routes for each table.
# Every route only touches rows where user_id matches the logged-in student.
def crud(path, Model, Schema):
    @app.get(f"/{path}", name=f"list_{path}")
    def list_(db=Depends(get_db), user=Depends(current_user)):
        rows = db.query(Model).filter_by(user_id=user.id).order_by(Model.id.desc()).all()
        return [to_dict(r) for r in rows]

    @app.post(f"/{path}", name=f"add_{path}")
    def add(data: Schema, db=Depends(get_db), user=Depends(current_user)):
        row = Model(**data.model_dump(), user_id=user.id)
        db.add(row); db.commit(); db.refresh(row)
        return to_dict(row)

    @app.delete(f"/{path}/{{item_id}}", name=f"delete_{path}")
    def delete(item_id: int, db=Depends(get_db), user=Depends(current_user)):
        row = db.get(Model, item_id)
        if not row or row.user_id != user.id:
            raise HTTPException(404, "Not found")
        db.delete(row); db.commit()
        return {"ok": True}

crud("courses", Course, CourseIn)
crud("assignments", Assignment, AssignmentIn)
crud("events", Event, EventIn)
crud("announcements", Announcement, AnnouncementIn)

# Tick / untick an assignment
@app.post("/assignments/{item_id}/toggle")
def toggle_assignment(item_id: int, db=Depends(get_db), user=Depends(current_user)):
    row = db.get(Assignment, item_id)
    if not row or row.user_id != user.id:
        raise HTTPException(404, "Not found")
    row.done = 0 if row.done else 1
    db.commit()
    return to_dict(row)
