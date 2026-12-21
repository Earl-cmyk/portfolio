# Build the React site
FROM node:22-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Run the Flask server
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 DATA_DIR=/data UPLOADS_DIR=/data/uploads
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend ./backend
COPY run.py firebase-applet-config.json ./
COPY --from=web /app/dist ./dist
EXPOSE 3000
CMD ["python", "run.py"]
