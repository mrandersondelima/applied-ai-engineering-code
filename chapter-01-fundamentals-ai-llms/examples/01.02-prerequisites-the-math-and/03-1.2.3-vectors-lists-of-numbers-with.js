const norm = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
norm([3, 4]); // 5
