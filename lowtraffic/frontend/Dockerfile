FROM python:3.12-slim
WORKDIR /app
COPY server.py site.css profiles.json legacy.json ./
USER 65534:65534
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
EXPOSE 8080
CMD ["python", "-u", "server.py"]
