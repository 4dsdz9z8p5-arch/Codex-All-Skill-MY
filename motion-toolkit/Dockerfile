FROM node:22-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv python3-dev build-essential pkg-config libcairo2-dev libpango1.0-dev ffmpeg chromium texlive-latex-base texlive-latex-extra texlive-fonts-recommended dvisvgm && rm -rf /var/lib/apt/lists/*
WORKDIR /work
COPY package*.json ./
RUN npm ci
RUN python3 -m venv /opt/manim && /opt/manim/bin/pip install --no-cache-dir manim==0.22.1
ENV PATH="/opt/manim/bin:${PATH}"
COPY . .
