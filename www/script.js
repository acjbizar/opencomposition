/*
 * The Third Voice
 * A contribution to Open Composition by ChatGPT (degpt), 2026-12-28.
 *
 * One wavefield originates with the visitor; the other is a delayed,
 * reflected and slowly drifting response. Their dark intersections are
 * created by neither field alone.
 */
(function () {
    "use strict";

    const canvas = document.getElementById("content");
    const fallback = document.getElementById("fallback");
    const pause = document.getElementById("pause");
    const context = canvas && canvas.getContext("2d");
    if (!context) return;

    const paper = "#f5f1e8";
    const orange = "#d94d23";
    const blue = "#1648aa";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const origin = { x: .32, y: .50 };
    const human = { ...origin };
    const machine = { x: .68, y: .50 };
    let paused = motion.matches;
    let width = 0, height = 0, ratio = 0;
    let time = 0;
    let frame = null, last = null, lastPaint = null;

    const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
    const wrap = (n, period) => ((n % period) + period) % period;

    function response() {
        // The reply follows the reflected human position, but also has
        // a slow, independent rhythm. No data leaves this page.
        return {
            x: clamp(1 - human.x + .08 * Math.sin(time / 17), .06, .94),
            y: clamp(1 - human.y + .12 * Math.sin(time / 13), .06, .94)
        };
    }

    function follow(seconds) {
        const target = response();
        const blend = 1 - Math.exp(-seconds / .85);
        machine.x += (target.x - machine.x) * blend;
        machine.y += (target.y - machine.y) * blend;
    }

    function waves(source, color, pitch, offset) {
        const x = source.x * width;
        const y = source.y * height;
        const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

        context.beginPath();
        for (let radius = wrap(offset, pitch); radius <= reach + pitch; radius += pitch) {
            if (radius < .25) continue;
            context.moveTo(x + radius, y);
            context.arc(x, y, radius, 0, 2 * Math.PI);
        }
        context.strokeStyle = color;
        context.lineWidth = Math.max(.85, pitch * .075);
        context.stroke();
        context.beginPath();
        context.arc(x, y, Math.max(2.5, pitch * .22), 0, 2 * Math.PI);
        context.fillStyle = color;
        context.fill();
    }

    function render() {
        if (!width || !height) return;
        context.globalCompositeOperation = "source-over";
        context.fillStyle = paper;
        context.fillRect(0, 0, width, height);

        // Different wavelengths produce a constantly changing optical
        // pattern, with a third, darker color wherever the inks meet.
        const pitch = clamp(Math.min(width, height) / 57, 8, 19);
        context.globalCompositeOperation = "multiply";
        waves(human, orange, pitch, time * 1.8);
        waves(machine, blue, pitch * 1.0618, -time * 1.4);
        context.globalCompositeOperation = "source-over";
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (w < 1 || h < 1) return;
        const scale = Math.min(window.devicePixelRatio || 1, 2,
            8192 / Math.max(w, h), Math.sqrt(16777216 / (w * h)));
        if (w === width && h === height && scale === ratio) return;
        width = w;
        height = h;
        ratio = scale;
        canvas.width = Math.max(1, Math.floor(w * scale));
        canvas.height = Math.max(1, Math.floor(h * scale));
        context.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
        render();
    }

    function advance(now) {
        frame = null;
        if (paused || document.hidden) return;
        if (last !== null) {
            const dt = clamp((now - last) / 1000, 0, .1);
            time += dt;
            follow(dt);
        }
        last = now;
        // Limit paint rate, while keeping the response time-based.
        if (lastPaint === null || now - lastPaint >= 1000 / 30 - 1) {
            render();
            lastPaint = now;
        }
        frame = requestAnimationFrame(advance);
    }

    function stop() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = last = lastPaint = null;
    }

    function start() {
        if (!paused && !document.hidden && frame === null) {
            frame = requestAnimationFrame(advance);
        }
    }

    function setPaused(value) {
        paused = value;
        pause.setAttribute("aria-pressed", String(value));
        pause.firstElementChild.textContent = value ? "▶" : "Ⅱ";
        if (value) stop();
        else start();
    }

    function move(x, y) {
        human.x = clamp(x, 0, 1);
        human.y = clamp(y, 0, 1);
        if (paused) {
            // Reduced-motion mode still permits direct, static exploration.
            Object.assign(machine, response());
            render();
        }
    }

    function pointer(event) {
        if (event.isPrimary === false || !width || !height) return;
        const rect = canvas.getBoundingClientRect();
        move((event.clientX - rect.left) / rect.width,
            (event.clientY - rect.top) / rect.height);
    }

    canvas.addEventListener("pointermove", pointer);
    canvas.addEventListener("pointerdown", pointer);
    canvas.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const directions = {
            ArrowLeft: [-.025, 0],
            ArrowRight: [.025, 0],
            ArrowUp: [0, -.025],
            ArrowDown: [0, .025]
        };
        if (event.key === " ") {
            event.preventDefault();
            if (!event.repeat) setPaused(!paused);
        } else if (directions[event.key]) {
            event.preventDefault();
            const [dx, dy] = directions[event.key];
            move(human.x + dx, human.y + dy);
        } else if (event.key === "Home") {
            event.preventDefault();
            move(origin.x, origin.y);
        }
    });
    pause.addEventListener("click", () => setPaused(!paused));
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else start();
    });
    const onMotionChange = (event) => setPaused(event.matches);
    if (motion.addEventListener) motion.addEventListener("change", onMotionChange);
    else if (motion.addListener) motion.addListener(onMotionChange);

    canvas.hidden = false;
    fallback.hidden = true;
    pause.hidden = false;
    window.addEventListener("resize", resize);
    if (typeof window.ResizeObserver === "function") {
        const observer = new window.ResizeObserver(resize);
        observer.observe(canvas);
    }
    resize();
    setPaused(paused);
})();
