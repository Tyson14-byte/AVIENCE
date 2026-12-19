FROM python:3.12-slim

WORKDIR /repo
COPY apps/api/requirements.txt apps/api/requirements.txt
RUN pip install --no-cache-dir -r apps/api/requirements.txt

COPY apps ./apps
COPY frontend ./frontend
COPY keys ./keys

ENV DEMO_MODE=false \
    DATABASE_URL=sqlite:///./data/avience.db \
    PORT=8000
EXPOSE 8000

CMD ["sh", "-c", "cd apps/api && python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
