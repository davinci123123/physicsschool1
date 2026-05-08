
function parseNum(raw) {
  if (raw == null) return null;
  const s = String(raw).trim().replace(",", ".");
  if (s === "" || s === "?") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function fmt(n, digits = 4) {
  if (!Number.isFinite(n)) return "-";
  const a = Math.abs(n);
  if (a !== 0 && (a < 1e-4 || a >= 1e6)) return n.toExponential(digits);
  return String(Math.round(n * 10 ** digits) / 10 ** digits);
}

function readInputs(container) {
  const o = {};
  container.querySelectorAll("input[name]").forEach((inp) => {
    const v = parseNum(inp.value);
    o[inp.name] = v;
  });
  return o;
}

function showResult(key, html, isError = false) {
  const el = document.querySelector(`[data-result="${key}"]`);
  if (!el) return;
  el.hidden = false;
  el.classList.toggle("is-error", isError);
  el.innerHTML = html;
  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJax.typesetPromise([el]).catch(() => {});
  }
}

function err(msg) {
  return { ok: false, msg };
}

function ok(lines) {
  return { ok: true, lines };
}

function solveUniform(vals) {
  const { s, v, t } = vals;
  const known = [s, v, t].filter((x) => x != null && !Number.isNaN(x)).length;
  const bad = [s, v, t].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Проверьте числа: допустимы цифры и десятичная запятая/точка.");
  if (known !== 2) return err("Заполните ровно две величины из трёх: s, v, t.");

  if (s == null) {
    if (t === 0) return err("При t = 0 путь не определён однозначно в этой модели.");
    return ok([`<strong>s = v·t =</strong> <kbd>${fmt(v * t)}</kbd> м`, `Формула: \\(s = vt\\).`]);
  }
  if (v == null) {
    if (t === 0) return err("Нельзя найти v при t = 0.");
    return ok([`<strong>v = s/t =</strong> <kbd>${fmt(s / t)}</kbd> м/с`, `Формула: \\(v = s/t\\).`]);
  }
  if (v === 0) return err("При v = 0 время не определено (s должно быть 0).");
  return ok([`<strong>t = s/v =</strong> <kbd>${fmt(s / v)}</kbd> с`, `Формула: \\(t = s/v\\).`]);
}

function solveAccel0(vals) {
  const { a, t, v, s } = vals;
  const keys = ["a", "t", "v", "s"];
  const bad = keys.some((k) => vals[k] != null && Number.isNaN(vals[k]));
  if (bad) return err("Некорректное число.");
  const known = keys.filter((k) => vals[k] != null).length;
  if (known !== 2) return err("Укажите ровно две величины из: a, t, v, s.");

  let A = a,
    T = t,
    V = v,
    S = s;

  if (A != null && T != null) {
    V = A * T;
    S = 0.5 * A * T * T;
    return ok([
      `<strong>v = at =</strong> <kbd>${fmt(V)}</kbd> м/с`,
      `<strong>s = at²/2 =</strong> <kbd>${fmt(S)}</kbd> м`,
    ]);
  }
  if (A != null && V != null) {
    if (A === 0) return err("При a = 0 и v ≠ 0 движение не согласуется с v₀ = 0.");
    T = V / A;
    S = 0.5 * A * T * T;
    return ok([
      `<strong>t = v/a =</strong> <kbd>${fmt(T)}</kbd> с`,
      `<strong>s = at²/2 =</strong> <kbd>${fmt(S)}</kbd> м`,
    ]);
  }
  if (A != null && S != null) {
    if (A === 0 && S !== 0) return err("При a = 0 путь должен быть 0.");
    if (A === 0) return ok([`<strong>t</strong> и <strong>v</strong> не определены (покой).`]);
    T = Math.sqrt((2 * S) / A);
    V = A * T;
    return ok([
      `<strong>t = √(2s/a) =</strong> <kbd>${fmt(T)}</kbd> с`,
      `<strong>v = at =</strong> <kbd>${fmt(V)}</kbd> м/с`,
    ]);
  }
  if (T != null && V != null) {
    if (T === 0) {
      if (V !== 0) return err("При t = 0 скорость должна быть 0.");
      A = null;
      S = 0;
      return ok([`<strong>a</strong> и <strong>s</strong>: при t = 0, v = 0 → s = 0; ускорение не определено одной парой (t,v).`]);
    }
    A = V / T;
    S = 0.5 * A * T * T;
    return ok([
      `<strong>a = v/t =</strong> <kbd>${fmt(A)}</kbd> м/с²`,
      `<strong>s = at²/2 =</strong> <kbd>${fmt(S)}</kbd> м`,
    ]);
  }
  if (T != null && S != null) {
    if (T === 0) {
      if (S !== 0) return err("При t = 0 путь должен быть 0.");
      return err("При t = 0 и s = 0 недостаточно данных для a и v.");
    }
    A = (2 * S) / (T * T);
    V = A * T;
    return ok([
      `<strong>a = 2s/t² =</strong> <kbd>${fmt(A)}</kbd> м/с²`,
      `<strong>v = at =</strong> <kbd>${fmt(V)}</kbd> м/с`,
    ]);
  }
  if (V != null && S != null) {
    if (V === 0) {
      if (S !== 0) return err("При v = 0 путь должен быть 0.");
      return err("Недостаточно данных: a и t не определены однозначно.");
    }
    T = (2 * S) / V;
    A = V / T;
    return ok([
      `<strong>t = 2s/v =</strong> <kbd>${fmt(T)}</kbd> с`,
      `<strong>a = v/t =</strong> <kbd>${fmt(A)}</kbd> м/с²`,
    ]);
  }
  return err("Не удалось сопоставить пару величин.");
}

function solveAccelFull(vals) {
  const v0 = vals.v0;
  const v = vals.v;
  const a = vals.a;
  const t = vals.t;
  const s = vals.s;
  const all = { v0, v, a, t, s };
  const bad = Object.values(all).some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const missing = Object.entries(all)
    .filter(([, val]) => val == null)
    .map(([k]) => k);
  if (missing.length !== 1) {
    return err("Оставьте ровно одну неизвестную среди v₀, v, a, t, s (остальные заполните).");
  }
  const m = missing[0];

  if (m === "v") {
    if (v0 != null && a != null && t != null) {
      const vv = v0 + a * t;
      return ok([`<strong>v = v₀ + at =</strong> <kbd>${fmt(vv)}</kbd> м/с`]);
    }
    if (v0 != null && a != null && s != null) {
      if (a === 0 && s !== 0) return err("При a = 0 и s ≠ 0 скорость не согласуется с формулой.");
      const vv2 = v0 * v0 + 2 * a * s;
      if (vv2 < 0) return err("v² = v₀² + 2as отрицательно - проверьте данные.");
      return ok([
        `<strong>|v| = √(v₀² + 2as) =</strong> <kbd>${fmt(Math.sqrt(vv2))}</kbd> м/с`,
        `<small>Знак v выберите по направлению движения в задаче.</small>`,
      ]);
    }
    return err("Для v нужны (v₀, a, t) или (v₀, a, s).");
  }
  if (m === "v0") {
    if (v != null && a != null && t != null) return ok([`<strong>v₀ = v − at =</strong> <kbd>${fmt(v - a * t)}</kbd> м/с`]);
    if (v != null && a != null && s != null) {
      const inner = v * v - 2 * a * s;
      if (inner < 0) return err("v₀² = v² − 2as отрицательно.");
      return ok([`<strong>|v₀| = √(v² − 2as) =</strong> <kbd>${fmt(Math.sqrt(inner))}</kbd> м/с`]);
    }
    return err("Для v₀ нужны (v, a, t) или (v, a, s).");
  }
  if (m === "a") {
    if (v0 != null && v != null && t != null) {
      if (t === 0) return err("При t = 0 нельзя найти a из v = v₀ + at.");
      return ok([`<strong>a = (v − v₀)/t =</strong> <kbd>${fmt((v - v0) / t)}</kbd> м/с²`]);
    }
    if (v0 != null && v != null && s != null) {
      if (s === 0) return err("При s = 0 используйте другую тройку.");
      return ok([`<strong>a = (v² − v₀²)/(2s) =</strong> <kbd>${fmt((v * v - v0 * v0) / (2 * s))}</kbd> м/с²`]);
    }
    if (v0 != null && t != null && s != null) {
      if (t === 0) return err("При t = 0: s должен быть 0.");
      const aa = (2 * (s - v0 * t)) / (t * t);
      return ok([`<strong>a = 2(s − v₀t)/t² =</strong> <kbd>${fmt(aa)}</kbd> м/с²`]);
    }
    if (v != null && t != null && s != null) {
      if (t === 0) return err("При t = 0.");
      const aa = (2 * (v * t - s)) / (t * t);
      return ok([`<strong>a = 2(vt − s)/t² =</strong> <kbd>${fmt(aa)}</kbd> м/с²`]);
    }
    return err("Недостаточно данных для a.");
  }
  if (m === "t") {
    if (v0 != null && v != null && a != null) {
      if (a === 0) {
        if (v !== v0) return err("При a = 0 должно быть v = v₀.");
        return err("Время не определяется из v = v₀ при a = 0.");
      }
      return ok([`<strong>t = (v − v₀)/a =</strong> <kbd>${fmt((v - v0) / a)}</kbd> с`]);
    }
    if (v0 != null && a != null && s != null) {
      const disc = v0 * v0 + 2 * a * s;
      if (disc < 0) return err("Дискриминант v₀² + 2as < 0.");
      const r1 = (-v0 + Math.sqrt(disc)) / a;
      const r2 = (-v0 - Math.sqrt(disc)) / a;
      return ok([
        `<strong>t</strong> из уравнения <kbd>s = v₀t + at²/2</kbd>:`,
        `<kbd>t₁ = ${fmt(r1)}</kbd> с, <kbd>t₂ = ${fmt(r2)}</kbd> с`,
        `<small>Выберите физически осмысленный корень (t > 0).</small>`,
      ]);
    }
    if (v != null && a != null && s != null) {
      const disc = v * v - 2 * a * s;
      if (disc < 0) return err("Дискриминант v² − 2as < 0.");
      const r1 = (v - Math.sqrt(disc)) / a;
      const r2 = (v + Math.sqrt(disc)) / a;
      return ok([
        `<strong>t</strong> из связи v, a, s:`,
        `<kbd>t₁ = ${fmt(r1)}</kbd> с, <kbd>t₂ = ${fmt(r2)}</kbd> с`,
      ]);
    }
    return err("Недостаточно данных для t.");
  }
  if (m === "s") {
    if (v0 != null && a != null && t != null) {
      const ss = v0 * t + 0.5 * a * t * t;
      return ok([`<strong>s = v₀t + at²/2 =</strong> <kbd>${fmt(ss)}</kbd> м`]);
    }
    if (v0 != null && v != null && a != null) {
      if (a === 0) {
        if (v !== v0) return err("При a = 0 нужно v = v₀.");
        return err("s не определён только из v₀, v при a = 0.");
      }
      const ss = (v * v - v0 * v0) / (2 * a);
      return ok([`<strong>s = (v² − v₀²)/(2a) =</strong> <kbd>${fmt(ss)}</kbd> м`]);
    }
    if (v0 != null && v != null && t != null) {
      const ss = 0.5 * (v0 + v) * t;
      return ok([`<strong>s = (v₀+v)t/2 =</strong> <kbd>${fmt(ss)}</kbd> м`]);
    }
    return err("Для s нужны (v₀, a, t) или (v₀, v, a) или (v₀, v, t).");
  }
  return err("Не удалось решить.");
}

function solveNewton(vals) {
  const { F, m, a } = vals;
  const bad = [F, m, a].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [F, m, a].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из F, m, a.");
  if (F == null) return ok([`<strong>F = ma =</strong> <kbd>${fmt(m * a)}</kbd> Н`]);
  if (m == null) {
    if (a === 0) return err("При a = 0 масса из F = ma не определяется.");
    return ok([`<strong>m = F/a =</strong> <kbd>${fmt(F / a)}</kbd> кг`]);
  }
  if (m === 0) return err("Масса не может быть 0.");
  return ok([`<strong>a = F/m =</strong> <kbd>${fmt(F / m)}</kbd> м/с²`]);
}

function solveWeight(vals, g) {
  const { P, m } = vals;
  const bad = [P, m].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [P, m].filter((x) => x != null).length;
  if (k !== 1) return err("Укажите одну неизвестную: P или m.");
  if (P == null) return ok([`<strong>P = mg =</strong> <kbd>${fmt(m * g)}</kbd> Н &nbsp;(\\(g = ${g}\\) м/с²)`]);
  return ok([`<strong>m = P/g =</strong> <kbd>${fmt(P / g)}</kbd> кг`]);
}

function solveWork(vals) {
  const { A, F, s } = vals;
  const bad = [A, F, s].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [A, F, s].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из A, F, s.");
  if (A == null) return ok([`<strong>A = Fs =</strong> <kbd>${fmt(F * s)}</kbd> Дж`]);
  if (F == null) {
    if (s === 0) return err("При s = 0 работа 0; сила не определяется.");
    return ok([`<strong>F = A/s =</strong> <kbd>${fmt(A / s)}</kbd> Н`]);
  }
  if (F === 0) {
    if (A !== 0) return err("При F = 0 работа должна быть 0.");
    return err("Перемещение не определяется из A = Fs при F = 0.");
  }
  return ok([`<strong>s = A/F =</strong> <kbd>${fmt(A / F)}</kbd> м`]);
}

function solvePower(vals) {
  const { P, A, t } = vals;
  const bad = [P, A, t].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [P, A, t].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из P, A, t.");
  if (P == null) {
    if (t === 0) return err("Деление на t = 0.");
    return ok([`<strong>P = A/t =</strong> <kbd>${fmt(A / t)}</kbd> Вт`]);
  }
  if (A == null) return ok([`<strong>A = Pt =</strong> <kbd>${fmt(P * t)}</kbd> Дж`]);
  if (P === 0) {
    if (A !== 0) return err("При P = 0 работа A должна быть 0.");
    return err("Время не определяется при P = 0 и A = 0.");
  }
  return ok([`<strong>t = A/P =</strong> <kbd>${fmt(A / P)}</kbd> с`]);
}

function solvePowerFv(vals) {
  const { P, F, v } = vals;
  const bad = [P, F, v].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [P, F, v].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из P, F, v.");
  if (P == null) return ok([`<strong>P = Fv =</strong> <kbd>${fmt(F * v)}</kbd> Вт`]);
  if (F == null) {
    if (v === 0) return err("При v = 0 недостаточно данных для F.");
    return ok([`<strong>F = P/v =</strong> <kbd>${fmt(P / v)}</kbd> Н`]);
  }
  if (F === 0) {
    if (P !== 0) return err("При F = 0 мощность должна быть 0.");
    return err("Скорость не определяется.");
  }
  return ok([`<strong>v = P/F =</strong> <kbd>${fmt(P / F)}</kbd> м/с`]);
}

function solvePressure(vals) {
  const { p, F, S } = vals;
  const bad = [p, F, S].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [p, F, S].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из p, F, S.");
  if (p == null) {
    if (S === 0) return err("S не может быть 0.");
    return ok([`<strong>p = F/S =</strong> <kbd>${fmt(F / S)}</kbd> Па`]);
  }
  if (F == null) return ok([`<strong>F = pS =</strong> <kbd>${fmt(p * S)}</kbd> Н`]);
  if (p === 0) {
    if (F !== 0) return err("При p = 0 сила F должна быть 0.");
    return err("Площадь S не определяется из p = F/S при p = 0.");
  }
  return ok([`<strong>S = F/p =</strong> <kbd>${fmt(F / p)}</kbd> м²`]);
}

function solveDensity(vals) {
  const { rho, m, V } = vals;
  const bad = [rho, m, V].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [rho, m, V].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из ρ, m, V.");
  if (rho == null) {
    if (V === 0) return err("V = 0.");
    return ok([`<strong>ρ = m/V =</strong> <kbd>${fmt(m / V)}</kbd> кг/м³`]);
  }
  if (m == null) return ok([`<strong>m = ρV =</strong> <kbd>${fmt(rho * V)}</kbd> кг`]);
  if (rho === 0) {
    if (m !== 0) return err("При ρ = 0 масса m должна быть 0.");
    return err("Объём V не определяется при ρ = 0 и m = 0.");
  }
  return ok([`<strong>V = m/ρ =</strong> <kbd>${fmt(m / rho)}</kbd> м³`]);
}

function solveHydrostatic(vals, g) {
  const { p, rho, h } = vals;
  const bad = [p, rho, h].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [p, rho, h].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из p, ρ, h.");
  if (p == null) return ok([`<strong>p = ρgh =</strong> <kbd>${fmt(rho * g * h)}</kbd> Па`]);
  if (rho == null) {
    if (g * h === 0) return err("Нельзя найти ρ.");
    return ok([`<strong>ρ = p/(gh) =</strong> <kbd>${fmt(p / (g * h))}</kbd> кг/м³`]);
  }
  if (rho * g === 0) return err("Проверьте ρ и g - произведение не должно быть 0.");
  return ok([`<strong>h = p/(ρg) =</strong> <kbd>${fmt(p / (rho * g))}</kbd> м`]);
}

function solveOhm(vals) {
  const { U, I, R } = vals;
  const bad = [U, I, R].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [U, I, R].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из U, I, R.");
  if (U == null) return ok([`<strong>U = IR =</strong> <kbd>${fmt(I * R)}</kbd> В`]);
  if (I == null) {
    if (R === 0) return err("R = 0.");
    return ok([`<strong>I = U/R =</strong> <kbd>${fmt(U / R)}</kbd> А`]);
  }
  if (I === 0) {
    if (U !== 0) return err("При I = 0 должно быть U = 0 на участке (идеально).");
    return err("R не определяется из U = IR при I = 0.");
  }
  return ok([`<strong>R = U/I =</strong> <kbd>${fmt(U / I)}</kbd> Ом`]);
}

function solveElectricPower(vals) {
  const { P, U, I, R } = vals;
  const bad = [P, U, I, R].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const known = { P, U, I, R };
  const kn = Object.entries(known).filter(([, v]) => v != null);
  if (kn.length !== 2) return err("Укажите ровно две величины из P, U, I, R.");

  const has = (x) => known[x] != null;
  let p = P,
    u = U,
    ii = I,
    r = R;

  if (has("P") && has("U")) {
    if (U === 0) {
      if (P !== 0) return err("При U = 0 мощность P должна быть 0.");
      return ok([`<strong>I = 0</strong>, <strong>R</strong> не определяется из P = UI.`]);
    }
    ii = P / U;
    r = U / ii;
    return ok([
      `<strong>I = P/U =</strong> <kbd>${fmt(ii)}</kbd> А`,
      `<strong>R = U/I =</strong> <kbd>${fmt(r)}</kbd> Ом`,
    ]);
  }
  if (has("P") && has("I")) {
    if (I === 0) {
      if (P !== 0) return err("При I = 0 мощность P должна быть 0.");
      return ok([`<strong>U = 0</strong>, <strong>R</strong> не определяется.`]);
    }
    u = P / I;
    r = u / I;
    return ok([
      `<strong>U = P/I =</strong> <kbd>${fmt(u)}</kbd> В`,
      `<strong>R = U/I =</strong> <kbd>${fmt(r)}</kbd> Ом`,
    ]);
  }
  if (has("P") && has("R")) {
    if (R === 0) return err("R = 0.");
    if (P < 0) return err("P должно быть неотрицательным.");
    u = Math.sqrt(P * R);
    ii = u / R;
    return ok([
      `<strong>U = √(PR) =</strong> <kbd>${fmt(u)}</kbd> В`,
      `<strong>I = U/R =</strong> <kbd>${fmt(ii)}</kbd> А`,
    ]);
  }
  if (has("U") && has("I")) {
    p = U * I;
    r = U / I;
    return ok([
      `<strong>P = UI =</strong> <kbd>${fmt(p)}</kbd> Вт`,
      `<strong>R = U/I =</strong> <kbd>${fmt(r)}</kbd> Ом`,
    ]);
  }
  if (has("U") && has("R")) {
    if (R === 0) return err("R = 0.");
    ii = U / R;
    p = U * ii;
    return ok([
      `<strong>I = U/R =</strong> <kbd>${fmt(ii)}</kbd> А`,
      `<strong>P = UI =</strong> <kbd>${fmt(p)}</kbd> Вт`,
    ]);
  }
  if (has("I") && has("R")) {
    u = I * R;
    p = u * I;
    return ok([
      `<strong>U = IR =</strong> <kbd>${fmt(u)}</kbd> В`,
      `<strong>P = UI =</strong> <kbd>${fmt(p)}</kbd> Вт`,
    ]);
  }
  return err("Не удалось решить.");
}

function solveHeat(vals) {
  const { Q, c, m, dt } = vals;
  const bad = [Q, c, m, dt].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [Q, c, m, dt].filter((x) => x != null).length;
  if (k !== 3) return err("Заполните ровно три величины из Q, c, m, Δt.");
  if (Q == null) return ok([`<strong>Q = cmΔt =</strong> <kbd>${fmt(c * m * dt)}</kbd> Дж`]);
  if (c == null) {
    if (m * dt === 0) return err("Нельзя найти c.");
    return ok([`<strong>c = Q/(mΔt) =</strong> <kbd>${fmt(Q / (m * dt))}</kbd> Дж/(кг·°C)`]);
  }
  if (m == null) {
    if (c * dt === 0) return err("Нельзя найти m.");
    return ok([`<strong>m = Q/(cΔt) =</strong> <kbd>${fmt(Q / (c * dt))}</kbd> кг`]);
  }
  if (c * m === 0) return err("Нельзя найти Δt.");
  return ok([`<strong>Δt = Q/(cm) =</strong> <kbd>${fmt(Q / (c * m))}</kbd> °C`]);
}

function solveMelt(vals) {
  const { Q, lambda, m } = vals;
  const bad = [Q, lambda, m].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const k = [Q, lambda, m].filter((x) => x != null).length;
  if (k !== 2) return err("Заполните ровно две величины из Q, λ, m.");
  if (Q == null) return ok([`<strong>Q = λm =</strong> <kbd>${fmt(lambda * m)}</kbd> Дж`]);
  if (lambda == null) {
    if (m === 0) return err("m = 0.");
    return ok([`<strong>λ = Q/m =</strong> <kbd>${fmt(Q / m)}</kbd> Дж/кг`]);
  }
  if (lambda === 0) {
    if (Q !== 0) return err("При λ = 0 теплота Q должна быть 0.");
    return err("Масса m не определяется при λ = 0 и Q = 0.");
  }
  return ok([`<strong>m = Q/λ =</strong> <kbd>${fmt(Q / lambda)}</kbd> кг`]);
}

/** Гравитационная постоянная, СИ */
const G_GRAV = 6.6743e-11;

function solveArchimedes(vals, g) {
  const Fa = vals.Fa;
  const rho = vals.rho;
  const V = vals.V;
  const bad = [Fa, rho, V].some((x) => x != null && Number.isNaN(x));
  if (bad) return err("Некорректное число.");
  const kn = [Fa, rho, V].filter((x) => x != null).length;
  if (kn !== 2) return err("Заполните ровно две величины из Fₐ, ρ, V (g задаётся выше).");
  if (g <= 0 || !Number.isFinite(g)) return err("Выберите положительное g.");
  if (Fa == null) {
    if (rho <= 0 || V <= 0) return err("ρ и V должны быть положительными.");
    return ok([
      `<strong>Fₐ = ρgV =</strong> <kbd>${fmt(rho * g * V)}</kbd> Н`,
      `Формула: \\(F_A = \\rho g V\\).`,
    ]);
  }
  if (rho == null) {
    if (g * V === 0) return err("Знаменатель g·V не может быть 0.");
    if (Fa < 0) return err("В этой постановке Fₐ принимаем неотрицательной.");
    return ok([`<strong>ρ = Fₐ/(gV) =</strong> <kbd>${fmt(Fa / (g * V))}</kbd> кг/м³`]);
  }
  if (V == null) {
    if (rho * g === 0) return err("Знаменатель ρ·g не может быть 0.");
    if (Fa < 0) return err("Fₐ должна быть неотрицательной.");
    return ok([`<strong>V = Fₐ/(ρg) =</strong> <kbd>${fmt(Fa / (rho * g))}</kbd> м³`]);
  }
  return err("Оставьте одну неизвестную.");
}

function solveHooke(vals) {
  const { F, k, x } = vals;
  const bad = [F, k, x].some((v) => v != null && Number.isNaN(v));
  if (bad) return err("Некорректное число.");
  const kn = [F, k, x].filter((v) => v != null).length;
  if (kn !== 2) return err("Заполните ровно две величины из F, k, x.");
  if (F == null) return ok([`<strong>F = kx =</strong> <kbd>${fmt(k * x)}</kbd> Н`, `Закон Гука: \\(F = kx\\).`]);
  if (k == null) {
    if (x === 0) return err("При x = 0 жёсткость k из F = kx не определяется.");
    return ok([`<strong>k = F/x =</strong> <kbd>${fmt(F / x)}</kbd> Н/м`]);
  }
  if (k === 0) {
    if (F !== 0) return err("При k = 0 должно быть F = 0.");
    return err("Деформация x не определяется при k = 0 и F = 0.");
  }
  return ok([`<strong>x = F/k =</strong> <kbd>${fmt(F / k)}</kbd> м`]);
}

function solveFriction(vals) {
  const Ftr = vals.Ftr;
  const mu = vals.mu;
  const N = vals.N;
  const bad = [Ftr, mu, N].some((v) => v != null && Number.isNaN(v));
  if (bad) return err("Некорректное число.");
  const kn = [Ftr, mu, N].filter((v) => v != null).length;
  if (kn !== 2) return err("Заполните ровно две величины из Fтр, μ, N.");
  if (Ftr == null) {
    if (mu < 0 || N < 0) return err("Обычно μ ≥ 0 и N ≥ 0.");
    return ok([`<strong>Fтр = μN =</strong> <kbd>${fmt(mu * N)}</kbd> Н`, `\\(F_{\\text{тр}} = \\mu N\\).`]);
  }
  if (mu == null) {
    if (N === 0) return err("При N = 0 μ не определяется.");
    return ok([`<strong>μ = Fтр/N =</strong> <kbd>${fmt(Ftr / N)}</kbd>`]);
  }
  if (mu === 0) {
    if (Ftr !== 0) return err("При μ = 0 сила трения должна быть 0.");
    return err("N не определяется из Fтр = μN при μ = 0 и Fтр = 0.");
  }
  return ok([`<strong>N = Fтр/μ =</strong> <kbd>${fmt(Ftr / mu)}</kbd> Н`]);
}

function solveGravitation(vals) {
  const F = vals.F;
  const m1 = vals.m1;
  const m2 = vals.m2;
  const r = vals.r;
  const bad = [F, m1, m2, r].some((v) => v != null && Number.isNaN(v));
  if (bad) return err("Некорректное число.");
  const missing = [F, m1, m2, r].filter((v) => v == null).length;
  if (missing !== 1) return err("Оставьте ровно одну неизвестную среди F, m₁, m₂, r.");
  if (F == null) {
    if (r === 0) return err("r не может быть 0.");
    if (m1 <= 0 || m2 <= 0) return err("Массы должны быть положительными.");
    const Ff = (G_GRAV * m1 * m2) / (r * r);
    return ok([
      `<strong>F = Gm₁m₂/r² =</strong> <kbd>${fmt(Ff)}</kbd> Н`,
      `\\(G \\approx 6{,}67\\cdot 10^{-11}\\) Н·м²/кг².`,
    ]);
  }
  if (m1 == null) {
    if (r === 0 || m2 === 0 || G_GRAV * m2 === 0 || F === 0) {
      return err("Нужны ненулевые F, m₂ и r для нахождения m₁.");
    }
    const v = (F * r * r) / (G_GRAV * m2);
    if (v <= 0) return err("Получилась неположительная масса - проверьте знак F (для притяжения F > 0).");
    return ok([`<strong>m₁ = Fr²/(Gm₂) =</strong> <kbd>${fmt(v)}</kbd> кг`]);
  }
  if (m2 == null) {
    if (r === 0 || m1 === 0 || F === 0) return err("Нужны ненулевые F, m₁ и r.");
    const v = (F * r * r) / (G_GRAV * m1);
    if (v <= 0) return err("Получилась неположительная масса - проверьте F > 0 для притяжения.");
    return ok([`<strong>m₂ = Fr²/(Gm₁) =</strong> <kbd>${fmt(v)}</kbd> кг`]);
  }
  if (r == null) {
    if (F === 0) return err("При F = 0 расстояние r не определяется.");
    if (F < 0) return err("Введите модуль силы притяжения (F > 0), чтобы найти r.");
    if (m1 <= 0 || m2 <= 0) return err("Массы должны быть положительными.");
    const rv = Math.sqrt((G_GRAV * m1 * m2) / F);
    return ok([`<strong>r = √(Gm₁m₂/F) =</strong> <kbd>${fmt(rv)}</kbd> м`]);
  }
  return err("Не удалось решить.");
}

/** k = 1/(4πε₀), СИ */
const K_COULOMB = 8.9875517923e9;

function solveCoulomb(vals) {
  const F = vals.F;
  const q1 = vals.q1;
  const q2 = vals.q2;
  const r = vals.r;
  const bad = [F, q1, q2, r].some((v) => v != null && Number.isNaN(v));
  if (bad) return err("Некорректное число.");
  const missing = [F, q1, q2, r].filter((v) => v == null).length;
  if (missing !== 1) return err("Оставьте ровно одну неизвестную среди F, q₁, q₂, r.");
  if (F == null) {
    if (r === 0) return err("r не может быть 0.");
    const Ff = (K_COULOMB * q1 * q2) / (r * r);
    return ok([
      `<strong>F = kq₁q₂/r² =</strong> <kbd>${fmt(Ff)}</kbd> Н`,
      `\\(k \\approx 8{,}99\\cdot 10^9\\) Н·м²/кл².`,
    ]);
  }
  if (q1 == null) {
    if (r === 0 || K_COULOMB * q2 === 0 || F === 0) {
      return err("Нужны ненулевые F, q₂ и r.");
    }
    const v = (F * r * r) / (K_COULOMB * q2);
    return ok([`<strong>q₁ = Fr²/(kq₂) =</strong> <kbd>${fmt(v)}</kbd> Кл`]);
  }
  if (q2 == null) {
    if (r === 0 || K_COULOMB * q1 === 0 || F === 0) {
      return err("Нужны ненулевые F, q₁ и r.");
    }
    const v = (F * r * r) / (K_COULOMB * q1);
    return ok([`<strong>q₂ = Fr²/(kq₁) =</strong> <kbd>${fmt(v)}</kbd> Кл`]);
  }
  if (r == null) {
    if (F === 0) return err("При F = 0 расстояние r не определяется.");
    const rad = (K_COULOMB * q1 * q2) / F;
    if (rad <= 0) {
      return err("Для вещественного r нужно kq₁q₂/F > 0 - проверьте знаки F и зарядов.");
    }
    return ok([`<strong>r = √(kq₁q₂/F) =</strong> <kbd>${fmt(Math.sqrt(rad))}</kbd> м`]);
  }
  return err("Не удалось решить.");
}

const SOLVERS = {
  uniform: solveUniform,
  accel0: solveAccel0,
  accelFull: solveAccelFull,
  newton: solveNewton,
  weight: (vals) => solveWeight(vals, parseFloat(document.getElementById("select-g")?.value || "9.8")),
  work: solveWork,
  power: solvePower,
  powerFv: solvePowerFv,
  pressure: solvePressure,
  density: solveDensity,
  hydrostatic: (vals) =>
    solveHydrostatic(vals, parseFloat(document.getElementById("select-g-hydro")?.value || "9.8")),
  ohm: solveOhm,
  electricPower: solveElectricPower,
  heat: solveHeat,
  melt: solveMelt,
  archimedes: (vals) =>
    solveArchimedes(vals, parseFloat(document.getElementById("select-g-arch")?.value || "9.8")),
  hooke: solveHooke,
  friction: solveFriction,
  gravitation: solveGravitation,
  coulomb: solveCoulomb,
};

function runSolver(key) {
  const wrap = document.querySelector(`[data-solver="${key}"]`);
  if (!wrap) return;
  const vals = readInputs(wrap);
  const fn = SOLVERS[key];
  const res = fn(vals);
  if (!res.ok) {
    showResult(key, res.msg, true);
    return;
  }
  showResult(key, res.lines.join("<br>"), false);
}

/**
 * Задача «Васина ванна»: схема «дом - школа - почта», расход Q = V/40 л/мин.
 */
function solveBathProblem(V_liters) {
  const V = Number(V_liters);
  if (!Number.isFinite(V) || V <= 0) {
    return { ok: false, msg: "Введите положительный объём V в литрах." };
  }
  const Q_Lmin = V / 40;
  const tau_min = V / (8 * Q_Lmin);
  const t_sp_min = V / (4 * Q_Lmin);
  const t_pd_min = t_sp_min + tau_min;
  const T_total_min = tau_min + 10 + tau_min + t_sp_min + t_pd_min;
  const vol_in_L = Q_Lmin * T_total_min;
  const spill_L = Math.max(0, vol_in_L - V);

  const time_after_home_exit_min = tau_min + t_sp_min + t_pd_min;
  const water_at_exit_L = Q_Lmin * (tau_min + 10);
  const time_to_overflow_min = (V - water_at_exit_L) / Q_Lmin;
  const k_min = time_after_home_exit_min / time_to_overflow_min;

  const Q_m3s = (Q_Lmin / 60) * 1e-3;

  return {
    ok: true,
    V,
    Q_Lmin,
    Q_m3s,
    tau_min,
    t_sp_min,
    t_pd_min,
    T_total_min,
    spill_L,
    k_min,
    time_after_home_exit_min,
    time_to_overflow_min,
  };
}

function renderBathResult() {
  const input = document.getElementById("bath-V");
  const out = document.getElementById("bath-result");
  if (!input || !out) return;

  const res = solveBathProblem(input.value);
  if (!res.ok) {
    out.hidden = false;
    out.classList.add("is-error");
    out.textContent = res.msg;
    return;
  }
  out.classList.remove("is-error");
  out.hidden = false;
  out.innerHTML = [
    `<p><strong>1.</strong> Объёмный расход: <kbd>${fmt(res.Q_Lmin, 6)}</kbd> л/мин ≈ <kbd>${fmt(res.Q_m3s, 6)}</kbd> м³/с.</p>`,
    `<p><strong>2.</strong> Вылито на пол: <kbd>${fmt(res.spill_L, 4)}</kbd> л. Примечание: путь «почта→дом» при порядке точек «дом - школа - почта» равен ${fmt(res.t_sp_min, 2)} + ${fmt(res.tau_min, 2)} = ${fmt(res.t_pd_min, 2)} мин.</p>`,
    `<p><strong>3.</strong> Нужно двигаться не менее чем в <kbd>${fmt(res.k_min, 4)}</kbd> раз быстрее (после выхода из дома к письму: суммарно ${fmt(res.time_after_home_exit_min, 2)} мин при исходной скорости; до переполнения остаётся ${fmt(res.time_to_overflow_min, 2)} мин).</p>`,
  ].join("");

  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJax.typesetPromise([out]).catch(() => {});
  }
}

function escapeHtmlText(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

const AI_PROVIDER_PRESETS = {
  openai: { base: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  openrouter: { base: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
  groq: { base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
  together: { base: "https://api.together.xyz/v1", model: "meta-llama/Llama-3.3-70B-Instruct-Turbo" },
  ollama: { base: "http://127.0.0.1:11434/v1", model: "llama3.2" },
  custom: { base: "", model: "gpt-4o-mini" },
};

function applyAiProvider(providerEl, baseEl, modelEl) {
  if (!providerEl || !baseEl || !modelEl) return;
  const id = providerEl.value;
  const p = AI_PROVIDER_PRESETS[id];
  if (id === "custom") {
    baseEl.placeholder = "https://ваш-хост/v1";
    return;
  }
  if (p) {
    baseEl.value = p.base;
    modelEl.value = p.model;
  }
}

function formatAiError(raw) {
  const text = raw == null ? "" : String(raw);
  const esc = escapeHtmlText(text);
  if (/country|not supported|unsupported_country|unsupported country/i.test(text)) {
    return (
      `${esc}<p class="ai-err-extra">Выберите в списке <strong>OpenRouter</strong> или <strong>Groq</strong>, получите ключ на их сайте и вставьте в поле «Ключ API». Либо установите <strong>Ollama</strong> и выберите провайдер Ollama.</p>`
    );
  }
  return esc;
}

const AI_HISTORY_KEY = "physics_ai_history_v1";
const AI_HISTORY_LIMIT = 25;

function loadAiHistory() {
  try {
    const raw = localStorage.getItem(AI_HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveAiHistoryList(list) {
  try {
    localStorage.setItem(AI_HISTORY_KEY, JSON.stringify(list));
  } catch {
    /* квота или приватный режим */
  }
}

function addAiHistoryItem(entry) {
  const item = {
    id: entry.id || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    ts: entry.ts || Date.now(),
    text: String(entry.text || ""),
    solution: String(entry.solution || ""),
    provider: String(entry.provider || ""),
    model: String(entry.model || ""),
  };
  const list = loadAiHistory().filter((x) => x.id !== item.id);
  const next = [item, ...list].slice(0, AI_HISTORY_LIMIT);
  saveAiHistoryList(next);
}

function deleteAiHistoryItem(id) {
  saveAiHistoryList(loadAiHistory().filter((x) => x.id !== id));
}

function clearAiHistoryAll() {
  try {
    localStorage.removeItem(AI_HISTORY_KEY);
  } catch {
    /* ignore */
  }
}

function renderMarkdownSolution(solEl, raw) {
  const mark = typeof marked !== "undefined" ? marked : window.marked;
  const purify = typeof DOMPurify !== "undefined" ? DOMPurify : window.DOMPurify;
  const toStepMarkdown = (input) => {
    const text = String(input || "").trim();
    if (!text) return "1. Нет данных для отображения.";
    const blocks = text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.replace(/^(\d+[\).\:]|-|\*|•)\s*/, ""));
    const normalized = blocks.length ? blocks : [text];
    return normalized.map((line, i) => `${i + 1}. ${line}`).join("\n");
  };
  let html;
  if (mark && mark.parse && purify && purify.sanitize) {
    html = purify.sanitize(mark.parse(toStepMarkdown(raw)));
  } else {
    html = `<pre class="solution-md">${escapeHtmlText(toStepMarkdown(raw))}</pre>`;
  }
  solEl.innerHTML = html;
  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJax.typesetPromise([solEl]).catch(() => {});
  }
}

function setupAiHistoryUI(textEl, solEl, outWrap, errEl) {
  const listEl = document.getElementById("ai-history-list");
  const clearBtn = document.getElementById("ai-history-clear");
  if (!listEl) {
    return { refresh: () => {} };
  }

  function paint() {
    listEl.innerHTML = "";
    const items = loadAiHistory();
    if (items.length === 0) {
      const li = document.createElement("li");
      li.className = "ai-history-empty";
      li.textContent = "Пока нет сохранённых решений.";
      listEl.appendChild(li);
      return;
    }

    items.forEach((it) => {
      const li = document.createElement("li");
      li.className = "ai-history-item";

      const meta = document.createElement("div");
      meta.className = "ai-history-meta";
      meta.textContent = new Date(it.ts).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const preview = document.createElement("div");
      preview.className = "ai-history-preview";
      const oneLine = it.text.replace(/\s+/g, " ").trim();
      preview.textContent = oneLine.length > 140 ? `${oneLine.slice(0, 140)}…` : oneLine || "(пустой текст)";

      const sub = document.createElement("div");
      sub.className = "ai-history-sub";
      const parts = [];
      if (it.model) parts.push(it.model);
      if (it.provider) parts.push(it.provider);
      sub.textContent = parts.length ? parts.join(" · ") : "";

      const actions = document.createElement("div");
      actions.className = "ai-history-actions";

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "btn btn-history-open";
      openBtn.textContent = "Открыть";
      openBtn.dataset.historyOpen = it.id;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-history-del";
      delBtn.textContent = "Удалить";
      delBtn.dataset.historyDel = it.id;

      actions.append(openBtn, delBtn);
      li.append(meta, preview, sub, actions);
      listEl.appendChild(li);
    });
  }

  listEl.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-history-open]");
    const delBtn = e.target.closest("[data-history-del]");
    if (openBtn) {
      const id = openBtn.getAttribute("data-history-open");
      const it = loadAiHistory().find((x) => x.id === id);
      if (it) {
        textEl.value = it.text;
        errEl.hidden = true;
        errEl.textContent = "";
        errEl.innerHTML = "";
        renderMarkdownSolution(solEl, it.solution);
        outWrap.hidden = false;
        outWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    if (delBtn) {
      e.preventDefault();
      deleteAiHistoryItem(delBtn.getAttribute("data-history-del"));
      paint();
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (confirm("Удалить все записи из истории в этом браузере?")) {
        clearAiHistoryAll();
        paint();
      }
    });
  }

  paint();
  return { refresh: paint };
}

async function checkAiServer() {
  const el = document.getElementById("ai-server-banner");
  if (!el) return false;
  try {
    const r = await fetch("/api/health", { method: "GET" });
    if (r.ok) {
      el.className = "ai-banner is-ok";
      el.textContent = "Сервер доступен - можно отправить задачу.";
      return true;
    }
  } catch {
    /* offline or file:// */
  }
  el.className = "ai-banner is-warn";
  el.innerHTML =
    "Локальный сервер не найден. Windows: <code>start-server.bat</code> → <strong>http://127.0.0.1:5050</strong>. Телефон в Wi‑Fi: <code>start-server-public.bat</code>, затем адрес из консоли. Вручную: <code>py -m pip install -r requirements-server.txt</code> и <code>py server.py</code>. Файл <code>index.html</code> с диска открывать нельзя.";
  return false;
}

function initAiSolver() {
  const textEl = document.getElementById("ai-text");
  const fileEl = document.getElementById("ai-file");
  const fileNameEl = document.getElementById("ai-file-name");
  const providerEl = document.getElementById("ai-provider");
  const keyEl = document.getElementById("ai-api-key");
  const modelEl = document.getElementById("ai-model");
  const baseEl = document.getElementById("ai-base-url");
  const btn = document.getElementById("ai-submit");
  const outWrap = document.getElementById("ai-output-wrap");
  const solEl = document.getElementById("ai-solution");
  const errEl = document.getElementById("ai-error");

  if (!textEl || !btn) return;

  if (providerEl && baseEl && modelEl) {
    let savedP = "openai";
    try {
      savedP = sessionStorage.getItem("physics_ai_provider") || "openai";
    } catch {
      /* ignore */
    }
    if ([...providerEl.options].some((o) => o.value === savedP)) {
      providerEl.value = savedP;
    }
    applyAiProvider(providerEl, baseEl, modelEl);
    providerEl.addEventListener("change", () => {
      applyAiProvider(providerEl, baseEl, modelEl);
      try {
        sessionStorage.setItem("physics_ai_provider", providerEl.value);
      } catch {
        /* ignore */
      }
    });
  }

  try {
    const k = sessionStorage.getItem("physics_openai_key");
    if (k && keyEl) keyEl.value = k;
    const m = sessionStorage.getItem("physics_ai_model");
    if (m && modelEl) modelEl.value = m;
    const b = sessionStorage.getItem("physics_ai_base");
    if (b && baseEl && providerEl && providerEl.value === "custom") {
      baseEl.value = b;
    }
  } catch {
    /* private mode */
  }

  if (keyEl) {
    keyEl.addEventListener("change", () => {
      try {
        sessionStorage.setItem("physics_openai_key", keyEl.value);
      } catch {
        /* ignore */
      }
    });
  }
  if (modelEl) {
    modelEl.addEventListener("change", () => {
      try {
        sessionStorage.setItem("physics_ai_model", modelEl.value);
      } catch {
        /* ignore */
      }
    });
  }
  if (baseEl) {
    baseEl.addEventListener("change", () => {
      try {
        sessionStorage.setItem("physics_ai_base", baseEl.value);
      } catch {
        /* ignore */
      }
    });
  }

  textEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    textEl.classList.add("is-drag");
  });
  textEl.addEventListener("dragleave", () => textEl.classList.remove("is-drag"));
  textEl.addEventListener("drop", (e) => {
    e.preventDefault();
    textEl.classList.remove("is-drag");
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    if (fileNameEl) fileNameEl.textContent = f.name;
    const reader = new FileReader();
    reader.onload = () => {
      textEl.value = String(reader.result || "");
    };
    reader.readAsText(f, "UTF-8");
  });

  if (fileEl) {
    fileEl.addEventListener("change", () => {
      const f = fileEl.files && fileEl.files[0];
      if (!f) {
        if (fileNameEl) fileNameEl.textContent = "";
        return;
      }
      if (fileNameEl) fileNameEl.textContent = f.name;
      const reader = new FileReader();
      reader.onload = () => {
        textEl.value = String(reader.result || "");
      };
      reader.readAsText(f, "UTF-8");
    });
  }

  const { refresh: refreshAiHistory } = setupAiHistoryUI(textEl, solEl, outWrap, errEl);

  btn.addEventListener("click", async () => {
    const text = textEl.value.trim();
    errEl.hidden = true;
    outWrap.hidden = true;
    solEl.innerHTML = "";

    if (!text) {
      errEl.hidden = false;
      errEl.textContent = "Вставьте текст задачи или загрузите файл.";
      return;
    }

    const api_key = keyEl ? keyEl.value.trim() : "";
    const model = modelEl ? modelEl.value.trim() || "gpt-4o-mini" : "gpt-4o-mini";
    const base_url = baseEl ? baseEl.value.trim() : "";

    btn.disabled = true;
    const prev = btn.textContent;
    btn.textContent = "Решаем…";

    try {
      const payload = { text, api_key, model };
      if (base_url) payload.base_url = base_url;

      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        errEl.hidden = false;
        errEl.innerHTML = formatAiError(data.error || `Ошибка ${res.status}`);
        return;
      }

      const raw = data.solution || "";
      errEl.textContent = "";
      errEl.innerHTML = "";
      renderMarkdownSolution(solEl, raw);
      outWrap.hidden = false;

      addAiHistoryItem({
        text,
        solution: raw,
        provider: providerEl ? providerEl.value : "",
        model,
      });
      refreshAiHistory();
    } catch (e) {
      errEl.hidden = false;
      errEl.textContent =
        "Не удалось связаться с сервером. Запущен ли python server.py и открыта ли страница по http://127.0.0.1:5050 ?";
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  checkAiServer();
}

function initTabs() {
  const tabs = document.querySelectorAll(".tabs__btn");
  const panels = {
    home: document.getElementById("panel-home"),
    kinematics: document.getElementById("panel-kinematics"),
    dynamics: document.getElementById("panel-dynamics"),
    forces: document.getElementById("panel-forces"),
    energy: document.getElementById("panel-energy"),
    hydro: document.getElementById("panel-hydro"),
    electric: document.getElementById("panel-electric"),
    heat: document.getElementById("panel-heat"),
    theory: document.getElementById("panel-theory"),
    ai: document.getElementById("panel-ai"),
  };
  const homePanel = panels.home;
  const animateHomeEnter = () => {
    if (!homePanel) return;
    homePanel.classList.remove("panel-home-enter");
    void homePanel.offsetWidth;
    homePanel.classList.add("panel-home-enter");
  };
  const setActiveTab = (id) => {
    tabs.forEach((b) => {
      const isOn = b.dataset.tab === id;
      b.classList.toggle("is-active", isOn);
      b.setAttribute("aria-selected", isOn ? "true" : "false");
    });
    Object.entries(panels).forEach(([key, panel]) => {
      if (!panel) return;
      const on = key === id;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });
  };

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(btn.dataset.tab);
    });
  });

  document.querySelectorAll("[data-go-tab]").forEach((linkBtn) => {
    linkBtn.addEventListener("click", () => {
      const to = linkBtn.getAttribute("data-go-tab");
      if (!to || !panels[to]) return;
      setActiveTab(to);
      const menu = linkBtn.closest("details");
      if (menu && menu.open) menu.open = false;
      if (to === "home" || to === "theory") {
        if (to === "home") animateHomeEnter();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.querySelector(".tabs")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      if (to === "theory" && window.MathJax && window.MathJax.typesetPromise) {
        const el = document.getElementById("panel-theory");
        if (el) window.MathJax.typesetPromise([el]).catch(() => {});
      }
    });
  });

  const initialTab = document.querySelector(".tabs__btn.is-active")?.getAttribute("data-tab");
  if (initialTab && panels[initialTab]) setActiveTab(initialTab);
  else setActiveTab("home");
}

document.querySelectorAll(".btn-solve").forEach((btn) => {
  if (btn.id === "bath-solve" || btn.id === "ai-submit") return;
  btn.addEventListener("click", () => runSolver(btn.dataset.solve));
});

const bathBtn = document.getElementById("bath-solve");
if (bathBtn) {
  bathBtn.addEventListener("click", renderBathResult);
}
const bathV = document.getElementById("bath-V");
if (bathV) {
  bathV.addEventListener("change", renderBathResult);
}

initTabs();
renderBathResult();
initAiSolver();

function initThemeToggle() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;

  const root = document.documentElement;
  const KEY = "physics_theme";

  function apply(mode) {
    if (mode === "light") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      /* ignore */
    }
  }

  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") apply(saved);
  } catch {
    /* ignore */
  }

  btn.addEventListener("click", () => {
    const isLight = root.getAttribute("data-theme") === "light";
    apply(isLight ? "dark" : "light");
  });
}

initThemeToggle();
