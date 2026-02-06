#!/bin/bash
# Script para copiar archivos a Cloud Shell y desplegar TimesFM

echo "📦 Creando estructura de archivos en Cloud Shell..."

# Crear Dockerfile
cat > Dockerfile << 'EOF'
FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y build-essential && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8080
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
EOF

# Crear requirements.txt
cat > requirements.txt << 'EOF'
fastapi==0.109.0
uvicorn==0.27.0
pydantic==2.5.3
timesfm==1.2.0
numpy==1.26.3
pandas==2.1.4
google-cloud-bigquery==3.17.2
google-auth==2.27.0
EOF

# Crear main.py (versión completa en siguiente mensaje por límite de caracteres)

echo "✅ Archivos creados"
echo "🚀 Iniciando deploy a Cloud Run..."

gcloud run deploy timesfm-service \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 1 \
  --timeout 300 \
  --max-instances 3

echo "✅ Deploy completado!"
