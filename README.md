# AURUM AI

Penjana signal XAUUSD (tiada MT5, tiada order automatik). Bukan nasihat kewangan; tiada jaminan untung.

Aliran: GitHub Actions (tiap 5 min) -> backend/engine.py -> Twelve Data -> Supabase -> Telegram.
Dashboard Next.js di GitHub Pages membaca Supabase.

## Pasang
1. Repo mesti Public. Settings > Pages > Source: GitHub Actions.
2. Add file > Upload files: seret semua isi folder ini termasuk .github. Commit ke main.
3. Settings > Secrets and variables > Actions > New repository secret:
   - SUPABASE_SERVICE_KEY (Supabase > Project Settings > API Keys > service_role)
   - TWELVE_DATA_KEY (kunci baru)
   - TELEGRAM_TOKEN (token baru daripada BotFather)
4. Hantar /start kepada bot Telegram anda.
5. Actions > Signal engine > Run workflow. Actions > Deploy dashboard mesti hijau.
6. Buka https://ciciblue86.github.io/AURUM-AI/

## Uji di komputer (pilihan)
    pip install -r backend/requirements.txt
    set/export SUPABASE_URL, SUPABASE_SERVICE_KEY, TWELVE_DATA_KEY, TELEGRAM_TOKEN
    python backend/engine.py             # satu analisis
    python backend/engine.py backtest    # perlu TWELVE_DATA_KEY sahaja
    cd backend && uvicorn api:app        # /health, /signals
    cd frontend && npm install && npm run dev

## Error biasa
- "Twelve Data: ..." : kunci salah atau had percuma habis (engine guna 2 kredit setiap larian).
- 401/403 Supabase: SERVICE_KEY salah (bukan anon key).
- "Stale data or market closed": biasa pada hujung minggu.
- Tiada mesej Telegram: hantar /start, atau isi chat_id dalam jadual telegram_settings.
- Jadual GitHub boleh lewat beberapa minit, dan dimatikan jika repo tidak aktif 60 hari.

## Forward test
Biarkan berjalan beberapa minggu tanpa trade sebenar, semak halaman Performance, baru ubah tetapan.
