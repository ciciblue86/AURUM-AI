"""AURUM AI engine: data -> analysis -> signal -> monitor -> Telegram. `python engine.py [backtest]`"""
import os, sys, time, requests
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

SEC = {"M5": 300, "M15": 900, "M30": 1800, "H1": 3600, "H4": 14400, "D1": 86400}
iso = lambda t: datetime.fromtimestamp(t, timezone.utc).isoformat()

def fetch(interval, sec):
    r = requests.get("https://api.twelvedata.com/time_series", timeout=30, params={
        "symbol": "XAU/USD", "interval": interval, "outputsize": 5000, "timezone": "UTC",
        "apikey": os.environ["TWELVE_DATA_KEY"]}).json()
    if "values" not in r: raise RuntimeError("Twelve Data: " + str(r.get("message")))
    out = []
    for v in reversed(r["values"]):
        t = int(datetime.fromisoformat(v["datetime"]).replace(tzinfo=timezone.utc).timestamp())
        c = {"time": t, **{k: float(v[k]) for k in ("open", "high", "low", "close")}}
        if t + sec <= time.time() and c["low"] > 0 and c["low"] <= min(c["open"], c["close"]) <= max(c["open"], c["close"]) <= c["high"]:
            out.append(c)  # completed, valid candles only
    return out

def resample(bars, sec, now):
    out = []
    for b in bars:
        t = b["time"] - b["time"] % sec
        if out and out[-1]["time"] == t:
            o = out[-1]; o["high"] = max(o["high"], b["high"]); o["low"] = min(o["low"], b["low"]); o["close"] = b["close"]
        else: out.append({**b, "time": t})
    return [x for x in out if x["time"] + sec <= now]

def ema(x, n):
    out = [x[0]]
    for v in x[1:]: out.append(out[-1] + (v - out[-1]) * 2 / (n + 1))
    return out

def view(b, now):
    c = [x["close"] for x in b]; last = b[-1]; prev = b[-2]; price = c[-1]
    e20, e50, e200 = (ema(c, n)[-1] for n in (20, 50, 200))
    d = [c[i] - c[i-1] for i in range(1, len(c))]
    gain = loss = 0
    for i, x in enumerate(d):  # Wilder RSI 14
        k = min(i + 1, 14); gain += (max(x, 0) - gain) / k; loss += (max(-x, 0) - loss) / k
    rsi = 100 * gain / (gain + loss) if gain + loss else 50
    line = [a - z for a, z in zip(ema(c, 12), ema(c, 26))]; macd = line[-1] - ema(line, 9)[-1]
    tr = [max(b[i]["high"] - b[i]["low"], abs(b[i]["high"] - c[i-1]), abs(b[i]["low"] - c[i-1])) for i in range(1, len(b))]
    atr = sum(tr[-14:]) / 14
    mean = sum(c[-20:]) / 20; sd = (sum((v - mean) ** 2 for v in c[-20:]) / 20) ** .5
    hi = [x["high"] for x in b]; lo = [x["low"] for x in b]
    sh = [hi[i] for i in range(2, len(b)-2) if hi[i] == max(hi[i-2:i+3])][-2:]
    sl = [lo[i] for i in range(2, len(b)-2) if lo[i] == min(lo[i-2:i+3])][-2:]
    up = len(sh) == 2 and len(sl) == 2 and sh[1] > sh[0] and sl[1] > sl[0]
    down = len(sh) == 2 and len(sl) == 2 and sh[1] < sh[0] and sl[1] < sl[0]
    bos = 1 if sh and price > sh[-1] else -1 if sl and price < sl[-1] else 0
    trend = 1 if e50 > e200 and price > e50 else -1 if e50 < e200 and price < e50 else 0
    top, bot = max(hi[-50:]), min(lo[-50:])
    sweep, fvg, pa = 0, 0, {}
    for x in b[-6:]:
        if sl and x["low"] < sl[-1] < x["close"]: sweep = 1
        if sh and x["high"] > sh[-1] > x["close"]: sweep = -1
    for i in range(len(b)-12, len(b)):  # price retesting a fair value gap
        if lo[i] > hi[i-2] and hi[i-2] <= price <= lo[i] + .2 * atr: fvg = 1
        if hi[i] < lo[i-2] and hi[i] - .2 * atr <= price <= lo[i-2]: fvg = -1
    o, h, l = last["open"], last["high"], last["low"]; body = abs(price - o); rng = h - l or 1e-9
    for s in (1, -1):
        engulf = (price-o)*s > 0 and (prev["close"]-prev["open"])*s < 0 and body > abs(prev["close"]-prev["open"])
        pin = (min(o, price) - l if s > 0 else h - max(o, price)) > .6 * rng
        strong = (price-o)*s > 0 and body > .7 * rng and body > .5 * atr
        brk = price > prev["high"] if s > 0 else price < prev["low"]
        pa[s] = [n for n, ok in (("engulfing", engulf), ("pin bar", pin), ("strong candle", strong), ("breakout", brk)) if ok]
    bias = "Bullish" if trend > 0 else "Bearish" if trend < 0 else "Neutral"
    return dict(t=trend, up=up, down=down, bos=bos, sweep=sweep, fvg=fvg, pa=pa, atr=atr, e20=e20, price=price,
        swl=sl[-1] if sl else bot, swh=sh[-1] if sh else top, pos=(price-bot)/((top-bot) or 1), range=rng,
        ui=dict(bias=bias, trend="Sideways" if not trend else bias + " trend",
            ema="20>50>200" if e20 > e50 > e200 else "20<50<200" if e20 < e50 < e200 else "Mixed",
            structure=("HH/HL" if up else "LH/LL" if down else "Range") + (", BOS up" if bos > 0 else ", BOS down" if bos < 0 else "")
                + (", CHoCH" if (up and bos < 0) or (down and bos > 0) else ""),
            momentum=f"RSI {rsi:.0f}, MACD {macd:+.2f}, ATR {atr:.2f}, BB {(price-mean)/(2*sd or 1):+.1f}",
            support=sl[-1] if sl else bot, resistance=sh[-1] if sh else top, analysedAt=iso(now)))

def session(now):
    hour = lambda z: datetime.fromtimestamp(now, ZoneInfo(z)).hour
    l, n = hour("Europe/London"), hour("America/New_York")
    s = [name for name, h in (("London", l), ("New York", n)) if 8 <= h < 17]
    return (" + ".join(s) or "Off session") + (" (kill zone)" if 7 <= l < 10 or 7 <= n < 10 else "")

def bep(b, s, atr):
    """Break, pullback, entry: a close breaks the 20-candle level, price retests it and holds."""
    for i in range(len(b) - 2, len(b) - 13, -1):
        level = max(x["high"] for x in b[i-20:i]) if s > 0 else min(x["low"] for x in b[i-20:i])
        if (b[i]["close"] - level) * s <= 0: continue
        after = b[i+1:]
        pulled = any(((x["low"] if s > 0 else x["high"]) - level) * s <= .3 * atr for x in after)
        held = all((x["close"] - level) * s > -.3 * atr for x in after)
        if pulled and held and (b[-1]["close"] - level) * s <= atr: return True
    return False

def bep(bars, s, atr):
    """Break (M15 close beyond the 20-bar level), pullback to it, level holds."""
    for i in range(len(bars) - 2, max(len(bars) - 17, 20), -1):
        before = bars[i-20:i]
        level = max(x["high"] for x in before) if s > 0 else min(x["low"] for x in before)
        if (bars[i]["close"] - level) * s <= .1 * atr or (bars[i-1]["close"] - level) * s > 0: continue
        after = bars[i+1:]
        ext = min(x["low"] for x in after) if s > 0 else max(x["high"] for x in after)
        if (ext - level) * s <= .3 * atr and all((x["close"] - level) * s > -.3 * atr for x in after):
            return level, ext
    return None

def extra(key, bars, a, price, s, now):
    """Other M15 setups. Returns (name, price level the stop goes beyond) or None."""
    side = lambda x: x["low"] if s > 0 else x["high"]
    worst = min if s > 0 else max
    if key == "fvg" and a["fvg"] == s: return "FVG retest", a["swl" if s > 0 else "swh"]
    if key == "ema":  # pullback to EMA20 that holds
        ext = worst(side(x) for x in bars[-4:])
        if (ext - a["e20"]) * s <= 0 < (price - a["e20"]) * s: return "EMA pullback", ext
    if key == "pdhl":  # sweep of the previous day low (buy) or high (sell)
        day = resample(bars, 86400, now)[-1]; level = day["low" if s > 0 else "high"]
        ext = worst(side(x) for x in bars[-6:])
        if (ext - level) * s < 0 < (price - level) * s: return "Previous day sweep", ext
    if key == "ob":  # last opposite candle before a strong move, then retested
        for i in range(len(bars) - 3, len(bars) - 30, -1):
            c, n = bars[i], bars[i+1]
            if (c["close"] - c["open"]) * s < 0 and (n["close"] - n["open"]) * s > 1.5 * a["atr"]:
                far, near = side(c), c["high" if s > 0 else "low"]
                if (side(bars[-1]) - near) * s <= 0 < (price - far) * s: return "Order block", far
    return None

def ote(bars, atr, price):
    """Swing leg (ZigZag), Fibonacci 62-79% retracement and a fair value gap: (side, leg start, leg end)."""
    w = bars[-80:]
    for s in (-1, 1):  # sell: high then low; buy: low then high
        first, last = ("high", "low") if s < 0 else ("low", "high")
        i = (max if s < 0 else min)(range(len(w)), key=lambda k: w[k][first])
        leg = w[i:]
        j = (min if s < 0 else max)(range(len(leg)), key=lambda k: leg[k][last])
        start, end = leg[0][first], leg[j][last]
        size = abs(start - end)
        if j < 2 or size < 4 * atr: continue
        ratio = lambda x: (x - end) / (start - end)
        gaps = []
        for k in range(2, j + 1):
            a, c = leg[k-2], leg[k]
            lo, hi = (c["high"], a["low"]) if s < 0 else (a["high"], c["low"])
            if hi > lo and max(ratio(lo), ratio(hi)) >= .5 and min(ratio(lo), ratio(hi)) <= .886: gaps.append((lo, hi))
        r = ratio(price)
        if gaps and .5 <= r <= .886 and (.62 <= r <= .79 or any(lo <= price <= hi for lo, hi in gaps)):
            return s, start, end
    return None

def analyze(m5, m15, cfg, now):
    tfs = {"M5": m5, "M15": m15, **{k: resample(m15, SEC[k], now) for k in ("M30", "H1", "H4")}}
    if any(len(b) < 60 for b in tfs.values()): raise RuntimeError("Not enough candles")
    v = {k: view(b, now) for k, b in tfs.items()}
    # everything here can be changed on the Settings page
    preset = (dict(dir_tf="H1", setup_tf="M5", require_mid=False, tp1=30, tp2=50, tp3=70, sl_pips=50) if cfg.get("mode") == "scalp"
              else dict(dir_tf="H4", setup_tf="M15", require_mid=True, tp1=60, tp2=100, tp3=150, sl_pips=0))
    cfg = {**preset, "m5_confirm": True, **cfg}
    top = cfg["dir_tf"]; mid = {"H4": "H1", "H1": "M15", "M15": "M5"}[top]; base = cfg["setup_tf"]
    base_bars = m5 if base == "M5" else m15
    scalp = top != "H4"
    swing = None  # OTE takes its own direction from the H4 or H1 leg
    if "ote" in cfg.get("strategies", []):
        for tf in ("H4", "H1"):
            found = ote(tfs[tf], v[tf]["atr"], m5[-1]["close"])
            if found: swing = (tf, *found); break
    s = swing[1] if swing else v[top]["t"]; side = "BUY" if s > 0 else "SELL"
    out = dict(direction="WAIT", score=0, signal=None, note=f"{top} has no clear direction", frames={k: x["ui"] for k, x in v.items()})
    if not s: return out
    h1, m30, a, e = v[mid], v["M30"], v[base], v["M5"]
    ok1 = h1["bos"] == s or (h1["t"] != -s and not h1["down" if s > 0 else "up"])
    ok30 = m30["sweep"] == s or (m30["pos"] < .5 if s > 0 else m30["pos"] > .5)
    ok1 = ok1 or not cfg["require_mid"]
    ok1 = ok1 or bool(swing)
    on = cfg.get("strategies", ["bpe_m5", "bpe_m15", "sweep"])
    setup = br = None
    for key, name, bars, tf in (("bpe_m5", "Break pullback M5", m5, e), ("bpe_m15", "Break pullback M15", m15, a)):
        found = bep(bars, s, tf["atr"]) if key in on and not setup else None
        if found and 0 < (e["price"] - found[0]) * s <= tf["atr"]: setup, br, buf = name, found[1], .2 * tf["atr"]
    if not setup and "sweep" in on and a["sweep"] == s:
        setup, br, buf = "Liquidity sweep", a["swl" if s > 0 else "swh"], .2 * a["atr"]
    for key in ("ob", "fvg", "pdhl", "ema"):
        found = extra(key, base_bars, a, e["price"], s, now) if key in on and not setup else None
        if found: setup, br, buf = *found, .2 * a["atr"]
    # remember a setup for 30 minutes while waiting for the M5 confirmation
    armed, at, seen = cfg.get("armed"), now, e["price"]
    if (not setup and armed and armed["side"] == side and now - armed["at"] <= 1800
            and (e["price"] - armed["stop"]) * s > 0 and (e["price"] - armed["seen"]) * s <= a["atr"]):
        setup, br, buf, at, seen = armed["name"], armed["level"], armed["buf"], armed["at"], armed["seen"]
    if swing: setup, br, buf = f"OTE fib {swing[0]}", swing[2], .2 * a["atr"]
    if setup and not swing: out["armed"] = dict(side=side, name=setup, level=br, buf=buf, at=at, seen=seen, stop=br - s * buf)
    confirm = next((x for x in (view(m5[:len(m5)-i], now)["pa"][s] for i in range(3)) if x), [])
    ok5 = bool(confirm) and (e["price"] - e["e20"]) * s > 0
    score = 20 + 20*ok1 + 15*ok30 + 25*bool(setup) + 20*ok5
    missing = [n for n, ok in ((mid + " structure", ok1), ("setup (" + ", ".join(cfg.get("strategies", [])) + ")", setup), ("M5 confirmation", ok5 or not cfg["m5_confirm"])) if not ok]
    out.update(score=score, note="Waiting for " + ", ".join(missing) if missing else "Score below threshold")
    if missing or score < cfg["threshold"]: return out
    if e["range"] > 3 * e["atr"]: out["note"] = "Abnormal volatility"; return out
    entry, atr = e["price"], a["atr"]
    stop = br - s * buf
    fixed = cfg.get("sl_pips", 0) / 10
    risk = fixed or max((entry - stop) * s, cfg["sl_atr"] * atr)
    t1, t2, t3 = (cfg.get(k, d) / 10 for k, d in (("tp1", 60), ("tp2", 100), ("tp3", 150)))
    if swing:  # structural stop beyond the swing; targets in R, last one at the leg end
        risk = (entry - stop) * s
        t1, t2, t3 = risk, 1.5 * risk, max(2 * risk, (swing[3] - entry) * s)
        cfg = {**cfg, "expiry_hours": 24}
    rr = max(cfg["min_rr"], 2)
    room = (v["H4"]["swh" if s > 0 else "swl"] - entry) * s
    if not swing and ((not fixed and risk > 4 * atr) or (not scalp and 0 < room < t3)): out["note"] = "Stop too wide or no room to target"; return out
    p = lambda x: round(x, 2)
    reason = f"{setup} | {top} {side.lower()} bias, {mid} not against, M30 {'confirms' if ok30 else 'neutral'}, M5 {', '.join(confirm)}. {session(now)}."
    out.update(direction=side, note=reason, signal=dict(direction=side, entry=p(entry), sl=p(entry - s*risk),
        tp1=p(entry + s*t1), tp2=p(entry + s*t2), tp3=p(entry + s*t3), rr=round(t3/risk, 2), score=score, reason=reason,
        candle_time=m5[-1]["time"], dedupe_key=f"{side}-{base_bars[-1]['time']}", created_at=iso(now), expires_at=iso(now + cfg["expiry_hours"]*3600)))
    return out

def evaluate(g, m5, cfg, now):
    """Returns (status, targets_hit, result_in_R). Each target closes one third; the stop stays."""
    s = 1 if g["direction"] == "BUY" else -1
    risk = abs(g["entry"] - g["sl"]); end = datetime.fromisoformat(g["expires_at"]).timestamp()
    gains, hit, last = [abs(g[f"tp{i}"] - g["entry"]) / risk for i in (1, 2, 3)], 0, g["entry"]
    total = lambda rest: round(sum(gains[:hit])/3 + (3-hit)/3*rest - cfg["spread"]/risk, 2)
    for b in m5:
        if b["time"] <= g["candle_time"] or b["time"] >= end: continue
        best, worst = (b["high"], b["low"]) if s > 0 else (b["low"], b["high"])
        level = sum((best - g[f"tp{i}"]) * s >= 0 for i in (1, 2, 3))
        stopped = (worst - g["sl"]) * s <= 0
        if stopped and level > hit: return "ambiguous", hit, None
        if stopped: return "sl", hit, total(-1)
        hit, last = max(hit, level), b["close"]
        if hit == 3: return "tp3", 3, total(0)
    if now >= end: return "expired", hit, total((last - g["entry"]) * s / risk)
    return "active", hit, None

def db(method, path, body=None, prefer="return=representation"):
    k = os.environ["SUPABASE_SERVICE_KEY"]
    r = requests.request(method, os.environ["SUPABASE_URL"] + "/rest/v1/" + path, json=body, timeout=30,
        headers={"apikey": k, "Authorization": "Bearer " + k, "Prefer": prefer})
    r.raise_for_status()
    return r.json() if r.text else []

def telegram(text):
    token = os.environ.get("TELEGRAM_TOKEN")
    cfg = db("GET", "telegram_settings?id=eq.1")[0]
    if not token or not cfg["enabled"]: return
    api = f"https://api.telegram.org/bot{token}/"
    try:
        chat = cfg["chat_id"]
        if not chat:  # learned from the first /start sent to the bot
            msgs = [u["message"] for u in requests.get(api + "getUpdates", timeout=20).json().get("result", []) if "message" in u]
            if not msgs: return
            chat = str(msgs[0]["chat"]["id"]); db("PATCH", "telegram_settings?id=eq.1", {"chat_id": chat})
        requests.post(api + "sendMessage", json={"chat_id": chat, "text": text}, timeout=20).raise_for_status()
    except Exception as ex:  # never print the URL: it holds the token
        print("Telegram failed:", type(ex).__name__)

def bot_sync():
    """Link the owner's chat on the first /start and answer /start and /status."""
    token = os.environ.get("TELEGRAM_TOKEN")
    if not token: print("TELEGRAM_TOKEN secret is missing"); return
    api = f"https://api.telegram.org/bot{token}/"
    try:
        res = requests.get(api + "getUpdates", timeout=20).json()
        if not res.get("ok"): print("Telegram rejected the request:", res.get("description")); return
        chat = db("GET", "telegram_settings?id=eq.1")[0]["chat_id"]
        for u in res["result"]:
            m = u.get("message") or {}; cmd = m.get("text", "").split("@")[0]; sender = str(m.get("chat", {}).get("id", ""))
            if cmd == "/start" and not chat:
                chat = sender; db("PATCH", "telegram_settings?id=eq.1", {"chat_id": chat})
            if sender != chat or cmd not in ("/start", "/status"): continue
            last = db("GET", "market_analysis?order=created_at.desc&limit=1")
            text = "AURUM AI connected.\n" + (f"Latest: {last[0]['direction']} {last[0]['score']}/100 at {last[0]['price']}\n{last[0]['data']['note']}\nTime (UTC): {last[0]['created_at'][:16]}" if last else "No analysis yet.")
            requests.post(api + "sendMessage", json={"chat_id": chat, "text": text}, timeout=20).raise_for_status()
        if res["result"]:  # mark as read so replies are not repeated
            requests.get(api + "getUpdates", params={"offset": res["result"][-1]["update_id"] + 1}, timeout=20)
    except Exception as ex:
        print("Telegram failed:", type(ex).__name__)

def news():
    """This week's USD high/medium events from the Forex Factory feed, refreshed hourly."""
    try:
        rows = db("GET", "market_candles?tf=eq.NEWS")
        events = rows[0]["candles"] if rows else []
        if not rows or time.time() - datetime.fromisoformat(rows[0]["updated_at"]).timestamp() > 3600:
            feed = requests.get("https://nfs.faireconomy.media/ff_calendar_thisweek.json", timeout=20)
            feed.raise_for_status()
            events = [{k: x.get(k, "") for k in ("title", "date", "impact", "forecast", "previous")}
                      for x in feed.json() if x["country"] == "USD" and x["impact"] in ("High", "Medium")]
            db("POST", "market_candles", {"tf": "NEWS", "candles": events, "updated_at": iso(time.time())}, "resolution=merge-duplicates,return=minimal")
        for x in events:
            minutes = (datetime.fromisoformat(x["date"]).timestamp() - time.time()) / 60
            if x["impact"] == "High" and 25 < minutes <= 30:
                telegram(f"AURUM AI | BERITA USD dalam 30 minit\n{x['title']}\nRamalan: {x['forecast'] or '-'} | Sebelum: {x['previous'] or '-'}\nHarga boleh bergerak liar.")
    except Exception as ex:
        print("News failed:", type(ex).__name__)

def run():
    news()
    cfg = db("GET", "user_settings?id=eq.1")[0]["data"]
    m5, m15 = fetch("5min", 300), fetch("15min", 900); now = time.time()
    if now - m5[-1]["time"] > 1200: print("Stale data or market closed: suspended"); return
    last = db("GET", "market_analysis?select=data&order=created_at.desc&limit=1")
    cfg["armed"] = last[0]["data"].get("armed") if last else None
    a = analyze(m5, m15, cfg, now)
    days = resample(m15, 86400, now); price = m5[-1]["close"]; prev = days[-1]["close"]
    market = dict(price=price, prevClose=prev, change=price-prev, changePct=(price-prev)/prev*100, session=session(now),
        source="Twelve Data", updatedAt=iso(m5[-1]["time"] + 300), connected=True,
        pdh=days[-1]["high"], pdl=days[-1]["low"])
    rows = [{"tf": k, "updated_at": iso(now), "candles": (m5 if k == "M5" else m15 if k == "M15" else resample(m15, SEC[k], now))[-500:]} for k in SEC]
    db("POST", "market_candles", rows, "resolution=merge-duplicates,return=minimal")
    db("POST", "market_analysis", {"direction": a["direction"], "score": a["score"], "price": price,
        "data": {"market": market, "frames": a["frames"], "note": a["note"], "armed": a.get("armed")}}, "return=minimal")
    open_signals = db("GET", "trading_signals?status=eq.active")
    for g in open_signals:
        status, hit, r = evaluate(g, m5, cfg, now)
        h1 = a["frames"]["H1"]["bias"]
        if status == "active" and h1 == ("Bearish" if g["direction"] == "BUY" else "Bullish"):
            s = 1 if g["direction"] == "BUY" else -1; risk = abs(g["entry"] - g["sl"])
            done = sum(abs(g[f"tp{i}"] - g["entry"]) / risk for i in range(1, hit+1)) / 3
            status, r = "invalidated", round(done + (3-hit)/3*(price-g["entry"])*s/risk - cfg["spread"]/risk, 2)
        if status == "active" and hit == g["tp_hit"]: continue
        if status != "active":
            db("POST", "signal_results", {"signal_id": g["id"], "outcome": status, "r": r}, "resolution=ignore-duplicates,return=minimal")
        db("PATCH", "trading_signals?id=eq." + g["id"], {"status": status, "tp_hit": hit})
        for i in range(g["tp_hit"] + 1, hit + 1): telegram(f"AURUM AI | {g['direction']} reached TP{i}: {g[f'tp{i}']}")
        if status not in ("active", "tp3"): telegram(f"AURUM AI | {g['direction']} @ {g['entry']}: {status.upper()}")
    g = a["signal"]
    if g and cfg["auto"] and not db("GET", "trading_signals?status=eq.active&select=id"):
        if db("POST", "trading_signals?on_conflict=dedupe_key", g, "resolution=ignore-duplicates,return=representation"):
            f = a["frames"]
            telegram(f"AURUM AI | XAUUSD SIGNAL\n\nSIGNAL: {g['direction']}\nENTRY: {g['entry']}\nSTOP LOSS: {g['sl']}\n"
                f"TP1: {g['tp1']}\nTP2: {g['tp2']}\nTP3: {g['tp3']}\nRISK/REWARD: 1:{g['rr']}\nCONFLUENCE: {g['score']}/100\n"
                + "".join(f"{k}: {f[k]['bias']}, {f[k]['structure']}\n" for k in ("H4", "H1", "M30", "M15", "M5"))
                + f"\nANALYSIS:\n{g['reason']}\nTIME: {g['created_at']}")
    print(a["direction"], a["score"], a["note"])

def backtest(m5, m15, cfg):
    results, free = [], 0
    for i in range(1500, len(m5)):
        now = m5[i]["time"] + 300
        if now < free: continue
        try: g = analyze(m5[max(0, i-599):i+1], [x for x in m15 if x["time"] + 900 <= now], cfg, now)["signal"]
        except RuntimeError: continue
        if not g: continue
        status, hit, r = evaluate(g, m5[i+1:i+100], cfg, now + 10**8)
        if r is not None: results.append(r)
        free = now + cfg["expiry_hours"] * 3600
    peak = total = dd = 0
    for r in results: total += r; peak = max(peak, total); dd = max(dd, peak - total)
    n = len(results)
    print(f"Trades {n}, win rate {sum(r > 0 for r in results)/n*100 if n else 0:.1f}%, total {total:.2f}R, max drawdown {dd:.2f}R")

if __name__ == "__main__":
    if "backtest" in sys.argv:
        backtest(fetch("5min", 300), fetch("15min", 900), dict(threshold=65, sl_atr=1.5, min_rr=2, expiry_hours=4, spread=.3))
    else:
        try: run()
        except Exception as ex:
            msg = str(ex).split(" for url")[0]
            try: db("POST", "system_logs", {"level": "error", "message": msg[:500]}, "return=minimal")
            except Exception: pass
            sys.exit("Engine error: " + msg)
