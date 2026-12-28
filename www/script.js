(function (window) {
    "use strict";

    window.Lock632 = function (canvas) {
        const context = canvas.getContext("2d");
        if (!context) return null;

        let width = 0;
        let height = 0;
        let ratio = 0;
        let pointer = null;

        // Draw in CSS pixels, with a bounded high-DPI backing store.
        function resize() {
            const rect = canvas.getBoundingClientRect();
            const nextWidth = Math.round(rect.width);
            const nextHeight = Math.round(rect.height);
            if (nextWidth < 1 || nextHeight < 1) return;
            const nextRatio = Math.min(window.devicePixelRatio || 1, 2,
                8192 / Math.max(nextWidth, nextHeight),
                Math.sqrt(16777216 / (nextWidth * nextHeight)));
            if (width === nextWidth && height === nextHeight && ratio === nextRatio) return;

            if (pointer && width && height) {
                pointer = {
                    x: pointer.x * nextWidth / width,
                    y: pointer.y * nextHeight / height
                };
            }
            width = nextWidth;
            height = nextHeight;
            ratio = nextRatio;
            canvas.width = Math.max(1, Math.floor(width * ratio));
            canvas.height = Math.max(1, Math.floor(height * ratio));
            context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

            context.fillStyle = "orange";
            context.fillRect(0, 0, width, height);
            redraw();
        }

        // Preserve the contributed drawing geometry and cumulative redraws.
        function head() {
            context.beginPath();
            context.fillStyle = "white";
            context.arc(Math.round(width / 2), height, 210, 0, 2 * Math.PI);
            context.fill();
        }

        function face(eye_xy) {
            const x_eye_1 = eye_xy.x;
            const y_eye_1 = eye_xy.y;
            const dx_between_eyes = 0; // You can vary this variable to have funny eyes.

            context.beginPath();
            // The original values lack a leading #. Canvas ignores these
            // assignments, keeping the white fill of head(). Preserve that
            // rendered appearance rather than silently changing the artwork.
            context.fillStyle = "614A3A";
            context.arc(x_eye_1, y_eye_1, 30, 0, 2 * Math.PI);
            context.arc(x_eye_1 + 150 - dx_between_eyes, y_eye_1, 30, 0, 2 * Math.PI);
            context.fill();

            context.beginPath();
            context.fillStyle = "cc3333";
            context.arc(x_eye_1 + 75, y_eye_1 + 130, 50, 0, 2 * Math.PI);
            context.fill();
        }

        function calculate_xy(mousePos) {
            const x_eye_1 = Math.round(width / 2) - 80;
            const dx = Math.round(mousePos.x - x_eye_1) / 30;
            const y_eye_1 = Math.round(height) - 120;
            const dy = Math.round(mousePos.y - y_eye_1) / 25;
            return {
                x: x_eye_1 + dx,
                y: y_eye_1 + dy,
                dx: dx,
                dy: dy
            };
        }

        function redraw() {
            head();
            if (pointer) face(calculate_xy(pointer));
        }

        // Keep the original mouse coordinate mapping in CSS pixels.
        function mouse_pos(evt) {
            const rect = canvas.getBoundingClientRect();
            return {
                x: evt.clientX - rect.left,
                y: evt.clientY - rect.top
            };
        }

        function move(evt) {
            if (evt.isPrimary === false || !width || !height) return;
            pointer = mouse_pos(evt);
            redraw();
        }

        canvas.addEventListener("pointermove", move);
        canvas.addEventListener("pointerdown", (evt) => {
            if (evt.pointerType !== "mouse") move(evt);
        });
        canvas.addEventListener("keydown", (evt) => {
            const directions = {
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1]
            };
            const delta = directions[evt.key];
            if (!delta || !width || !height || evt.altKey || evt.ctrlKey || evt.metaKey) return;
            evt.preventDefault();
            if (!pointer) pointer = { x: width / 2, y: height / 2 };
            pointer.x = Math.min(width, Math.max(0, pointer.x + delta[0] * width / 20));
            pointer.y = Math.min(height, Math.max(0, pointer.y + delta[1] * height / 20));
            redraw();
        });

        window.addEventListener("resize", resize);
        if (typeof window.ResizeObserver === "function") {
            const observer = new window.ResizeObserver(resize);
            observer.observe(canvas);
        }
        resize();
        return {};
    };

    const canvas = document.getElementById("content");
    const fallback = document.getElementById("fallback");
    if (canvas && canvas.getContext && canvas.getContext("2d")) {
        canvas.hidden = false;
        // CT Au :-)
        window.Lock632(canvas);
        if (fallback) fallback.hidden = true;
    }
})(window);
