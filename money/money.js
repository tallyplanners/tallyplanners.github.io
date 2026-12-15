/* TallyPlanners Money Tools: every calculator runs in the browser. Nothing is sent anywhere. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("tp_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("tp_" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var CUR = store.get("cur", "$");
  function fmt(n, dec) {
    if (!isFinite(n)) return "–";
    var d = dec === undefined ? (Math.abs(n) < 100 && n % 1 ? 2 : 0) : dec;
    var s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    return (n < 0 ? "-" : "") + (CUR === "€" ? s + " €" : CUR + s);
  }
  function num(el) { var v = parseFloat(String(el.value).replace(/,/g, "")); return isFinite(v) ? v : 0; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function dateStr(d) { return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function months(n) {
    if (!isFinite(n)) return "never at this payment";
    var y = Math.floor(n / 12), m = Math.round(n % 12);
    if (m === 12) { y++; m = 0; }
    return (y ? y + " yr" + (y > 1 ? "s" : "") + " " : "") + (m || !y ? m + " mo" : "");
  }

  /* currency picker shared by all tools */
  $$("select.cur").forEach(function (s) {
    s.value = CUR;
    s.addEventListener("change", function () { CUR = s.value; store.set("cur", CUR); $$("select.cur").forEach(function (o) { o.value = CUR; }); run(); });
  });
  var runners = [];
  function run() { runners.forEach(function (f) { f(); }); }
  function bind(root, f) { runners.push(f); $$("input,select", root).forEach(function (i) { if (!i.classList.contains("cur")) i.addEventListener("input", f); }); f(); }

  /* 52-week savings challenge */
  var w52 = $("#t-52");
  if (w52) {
    var done52 = store.get("w52", {});
    var f52 = function () {
      var start = num($("#w-start")), step = num($("#w-step")), rev = $("#w-mode").value === "rev";
      var d0 = $("#w-date").value ? new Date($("#w-date").value + "T12:00:00") : new Date();
      var rows = "", total = 0, saved = 0;
      for (var i = 1; i <= 52; i++) {
        var k = rev ? 53 - i : i, amt = start + step * (k - 1);
        total += amt;
        var dt = new Date(d0.getTime() + (i - 1) * 7 * 864e5), on = !!done52[i];
        if (on) saved += amt;
        rows += "<tr" + (on ? ' class="ok"' : "") + "><td><label><input type=checkbox data-w='" + i + "'" + (on ? " checked" : "") + "> Week " + i + "</label></td><td>" + dateStr(dt) + "</td><td>" + fmt(amt, 2) + "</td></tr>";
      }
      $("#w-rows").innerHTML = rows;
      $("#w-total").textContent = fmt(total, 2);
      $("#w-saved").textContent = fmt(saved, 2);
      $("#w-left").textContent = fmt(total - saved, 2);
      $("#w-bar").style.width = (total ? saved / total * 100 : 0) + "%";
      $$("#w-rows input").forEach(function (c) {
        c.addEventListener("change", function () { done52[c.dataset.w] = c.checked; store.set("w52", done52); f52(); });
      });
    };
    if (!$("#w-date").value) $("#w-date").value = new Date().toISOString().slice(0, 10);
    $("#w-reset").addEventListener("click", function () { done52 = {}; store.set("w52", done52); f52(); });
    bind(w52, f52);
  }

  /* 100 / 50 envelope challenge */
  var env = $("#t-env");
  if (env) {
    var fEnv = function () {
      var n = parseInt($("#e-count").value, 10), mult = num($("#e-mult")) || 1, key = "env" + n;
      var got = store.get(key, {}), html = "", saved = 0, total = 0, left = 0;
      for (var i = 1; i <= n; i++) {
        var v = i * mult; total += v;
        if (got[i]) saved += v; else left++;
        html += "<button type=button class='env" + (got[i] ? " on" : "") + "' data-e='" + i + "' aria-pressed='" + !!got[i] + "'>" + fmt(v, mult % 1 ? 2 : 0) + "</button>";
      }
      $("#e-grid").innerHTML = html;
      $("#e-total").textContent = fmt(total, 0);
      $("#e-saved").textContent = fmt(saved, 0);
      $("#e-left").textContent = left + " envelopes";
      $("#e-bar").style.width = saved / total * 100 + "%";
      $$("#e-grid .env").forEach(function (b) {
        b.addEventListener("click", function () { got[b.dataset.e] = !got[b.dataset.e]; store.set(key, got); fEnv(); });
      });
    };
    $("#e-random").addEventListener("click", function () {
      var n = parseInt($("#e-count").value, 10), got = store.get("env" + n, {}), open = [];
      for (var i = 1; i <= n; i++) if (!got[i]) open.push(i);
      if (!open.length) { $("#e-pick").textContent = "All envelopes are done. Well saved."; return; }
      var p = open[Math.floor(Math.random() * open.length)];
      $("#e-pick").textContent = "Today: envelope " + p + " (" + fmt(p * (num($("#e-mult")) || 1), 2) + "). Tap it in the grid once it is in.";
    });
    bind(env, fEnv);
  }

  /* 50/30/20 */
  var b5 = $("#t-503020");
  if (b5) {
    bind(b5, function () {
      var inc = num($("#b-inc")), per = $("#b-per").value;
      var m = per === "year" ? inc / 12 : per === "biweekly" ? inc * 26 / 12 : per === "weekly" ? inc * 52 / 12 : inc;
      var n = num($("#b-n")), w = num($("#b-w")), s = num($("#b-s"));
      var sum = n + w + s;
      $("#b-warn").textContent = sum === 100 ? "" : "Your split adds up to " + sum + "%. Adjust it to 100%.";
      [["n", n], ["w", w], ["s", s]].forEach(function (p) {
        $("#b-" + p[0] + "-m").textContent = fmt(m * p[1] / 100, 0);
        $("#b-" + p[0] + "-y").textContent = fmt(m * p[1] / 100 * 12, 0) + " a year";
        $("#b-" + p[0] + "-c").textContent = fmt(m * p[1] / 100 * 12 / 26, 0) + " per biweekly check";
      });
      $("#b-month").textContent = fmt(m, 0);
    });
  }

  /* dynamic row tables (sinking funds, debts, expenses) */
  function rowsTool(id, key, defaults, cols, calc) {
    var root = $(id); if (!root) return;
    var data = store.get(key, defaults), body = $("tbody", root);
    function draw() {
      body.innerHTML = data.map(function (r, i) {
        return "<tr>" + cols.map(function (c) {
          return "<td><input aria-label='" + c.label + "' data-i='" + i + "' data-k='" + c.k + "' type='" + (c.type || "number") + "' value='" + esc(r[c.k]) + "'" + (c.step ? " step='" + c.step + "'" : "") + (c.type ? "" : " inputmode='decimal' min='0'") + "></td>";
        }).join("") + "<td><button type=button class='x' data-del='" + i + "' aria-label='Remove row'>×</button></td></tr>";
      }).join("");
      $$("input", body).forEach(function (inp) {
        inp.addEventListener("input", function () { var c = inp.dataset.k; data[inp.dataset.i][c] = inp.type === "number" ? inp.value : inp.value; store.set(key, data); calc(data); });
      });
      $$("[data-del]", body).forEach(function (b) { b.addEventListener("click", function () { data.splice(+b.dataset.del, 1); store.set(key, data); draw(); }); });
      calc(data);
    }
    $(".add", root).addEventListener("click", function () { var r = {}; cols.forEach(function (c) { r[c.k] = c.def || ""; }); data.push(r); store.set(key, data); draw(); });
    $(".reset", root) && $(".reset", root).addEventListener("click", function () { data = JSON.parse(JSON.stringify(defaults)); store.set(key, data); draw(); });
    runners.push(function () { calc(data); });
    $$("input:not([data-i]),select:not(.cur)", root).forEach(function (i) { i.addEventListener("input", function () { calc(data); }); });
    draw();
  }

  /* sinking funds */
  var yr = new Date().getFullYear() + 1;
  rowsTool("#t-sink", "sink", [
    { n: "Christmas gifts", a: 600, d: yr + "-12-01", h: 0 },
    { n: "Car insurance", a: 900, d: yr + "-06-15", h: 150 },
    { n: "Summer trip", a: 1500, d: yr + "-07-20", h: 200 },
    { n: "Birthdays", a: 300, d: yr + "-10-01", h: 0 }
  ], [{ k: "n", label: "Fund", type: "text", def: "New fund" }, { k: "a", label: "Target", def: 500 }, { k: "d", label: "Due date", type: "date", def: yr + "-12-31" }, { k: "h", label: "Saved already", def: 0 }],
  function (data) {
    var now = new Date(), tm = 0, tw = 0, out = "";
    data.forEach(function (r) {
      var due = new Date(r.d + "T12:00:00"), need = Math.max(0, (parseFloat(r.a) || 0) - (parseFloat(r.h) || 0));
      var mo = Math.max(1, (due - now) / (864e5 * 30.437)), wk = Math.max(1, (due - now) / (864e5 * 7));
      if (due <= now) { mo = 1; wk = 1; }
      tm += need / mo; tw += need / wk;
      out += "<li><strong>" + esc(r.n || "Fund") + "</strong>: " + fmt(need / mo, 2) + " a month, or " + fmt(need / wk, 2) + " a week, for " + Math.round(mo) + " months</li>";
    });
    $("#s-list").innerHTML = out;
    $("#s-month").textContent = fmt(tm, 2);
    $("#s-week").textContent = fmt(tw, 2);
    $("#s-check").textContent = fmt(tm * 12 / 26, 2);
  });

  /* debt snowball vs avalanche */
  function simulate(debts, extra, order) {
    var ds = debts.map(function (d) { return { n: d.n, b: parseFloat(d.b) || 0, r: (parseFloat(d.r) || 0) / 1200, m: parseFloat(d.m) || 0 }; }).filter(function (d) { return d.b > 0; });
    var budget = ds.reduce(function (s, d) { return s + d.m; }, 0) + extra, month = 0, interest = 0, paidOrder = [];
    while (ds.some(function (d) { return d.b > 0.005; }) && month < 600) {
      month++;
      ds.forEach(function (d) { if (d.b > 0) { var i = d.b * d.r; interest += i; d.b += i; } });
      var left = budget;
      ds.forEach(function (d) { if (d.b > 0) { var p = Math.min(d.m, d.b); d.b -= p; left -= p; } });
      var open = ds.filter(function (d) { return d.b > 0.005; }).sort(order);
      for (var j = 0; j < open.length && left > 0.005; j++) { var p2 = Math.min(left, open[j].b); open[j].b -= p2; left -= p2; }
      ds.forEach(function (d) { if (d.b <= 0.005 && !d.done) { d.done = month; paidOrder.push(d.n + " (month " + month + ")"); } });
    }
    return { months: month >= 600 ? Infinity : month, interest: interest, order: paidOrder };
  }
  rowsTool("#t-debt", "debt", [
    { n: "Credit card", b: 3200, r: 24.9, m: 90 },
    { n: "Car loan", b: 7800, r: 7.5, m: 210 },
    { n: "Store card", b: 650, r: 29.9, m: 35 },
    { n: "Personal loan", b: 2400, r: 12, m: 80 }
  ], [{ k: "n", label: "Debt", type: "text", def: "Debt" }, { k: "b", label: "Balance", def: 1000 }, { k: "r", label: "APR %", def: 18, step: "0.1" }, { k: "m", label: "Minimum payment", def: 40 }],
  function (data) {
    var extra = num($("#d-extra"));
    var mins = data.reduce(function (s, d) { return s + (parseFloat(d.m) || 0); }, 0);
    var sb = simulate(data, extra, function (a, b) { return a.b - b.b; });
    var av = simulate(data, extra, function (a, b) { return b.r - a.r; });
    var base = simulate(data, 0, function (a, b) { return a.b - b.b; });
    $("#d-sb-t").textContent = months(sb.months); $("#d-sb-i").textContent = fmt(sb.interest, 0);
    $("#d-av-t").textContent = months(av.months); $("#d-av-i").textContent = fmt(av.interest, 0);
    $("#d-sb-o").textContent = sb.order.join(" → ");
    $("#d-av-o").textContent = av.order.join(" → ");
    $("#d-pay").textContent = fmt(mins + extra, 0);
    var diff = sb.interest - av.interest;
    $("#d-verdict").textContent = !isFinite(sb.months) ? "Your payments do not cover the interest. Raise the extra payment." :
      "Avalanche saves " + fmt(Math.max(0, diff), 0) + " in interest. Snowball clears your first debt sooner. " +
      (isFinite(base.months) ? "Paying only minimums would take " + months(base.months) + " and cost " + fmt(base.interest, 0) + " in interest." : "Paying only minimums would never clear it.");
  });

  /* emergency fund */
  rowsTool("#t-ef", "ef", [
    { n: "Rent or mortgage", a: 1100 }, { n: "Groceries", a: 380 }, { n: "Utilities and phone", a: 190 },
    { n: "Transport", a: 160 }, { n: "Insurance", a: 120 }, { n: "Minimum debt payments", a: 100 }
  ], [{ k: "n", label: "Expense", type: "text", def: "Expense" }, { k: "a", label: "Per month", def: 100 }],
  function (data) {
    var m = data.reduce(function (s, d) { return s + (parseFloat(d.a) || 0); }, 0), have = num($("#f-have")), save = num($("#f-save"));
    var mult = parseFloat($("#f-months").value);
    $("#f-month").textContent = fmt(m, 0);
    $("#f-3").textContent = fmt(m * 3, 0); $("#f-6").textContent = fmt(m * 6, 0);
    var target = m * mult, gap = Math.max(0, target - have);
    $("#f-target").textContent = fmt(target, 0);
    $("#f-gap").textContent = fmt(gap, 0);
    $("#f-time").textContent = gap === 0 ? "You are already there." : save > 0 ? months(Math.ceil(gap / save)) + " at " + fmt(save, 0) + " a month" : "Add a monthly amount to see the time";
    $("#f-cover").textContent = m ? (have / m).toFixed(1) + " months" : "–";
  });

  /* savings goal */
  var sg = $("#t-goal");
  if (sg) {
    bind(sg, function () {
      var goal = num($("#g-goal")), have = num($("#g-have")), rate = num($("#g-rate")) / 100, freq = parseFloat($("#g-freq").value);
      var mode = $("#g-mode").value;
      $$(".g-by").forEach(function (e) { e.hidden = mode !== "date"; });
      $$(".g-pay").forEach(function (e) { e.hidden = mode !== "pay"; });
      var r = rate / freq, need = goal - have;
      if (need <= 0) { $("#g-out").textContent = "You have already reached this goal."; $("#g-sub").textContent = ""; return; }
      if (mode === "date") {
        var d = new Date($("#g-date").value + "T12:00:00"), n = Math.max(1, Math.ceil((d - new Date()) / (864e5 * 365.25 / freq)));
        var fvHave = have * Math.pow(1 + r, n), pmt = r ? (goal - fvHave) * r / (Math.pow(1 + r, n) - 1) : (goal - have) / n;
        $("#g-out").textContent = fmt(Math.max(0, pmt), 2) + " per " + $("#g-freq").selectedOptions[0].dataset.u;
        $("#g-sub").textContent = n + " deposits. You put in " + fmt(Math.max(0, pmt) * n, 0) + ", interest adds " + fmt(Math.max(0, goal - have - Math.max(0, pmt) * n), 0) + ".";
      } else {
        var p = num($("#g-amt")), bal = have, k = 0;
        while (bal < goal && k < freq * 100) { bal = bal * (1 + r) + p; k++; }
        if (bal < goal) { $("#g-out").textContent = "Add a deposit amount to see the date"; $("#g-sub").textContent = ""; return; }
        var when = new Date(Date.now() + k * 864e5 * 365.25 / freq);
        $("#g-out").textContent = dateStr(when);
        $("#g-sub").textContent = k + " deposits of " + fmt(p, 2) + " (" + months(k * 12 / freq) + ").";
      }
    });
    if (!$("#g-date").value) { var t = new Date(); t.setFullYear(t.getFullYear() + 1); $("#g-date").value = t.toISOString().slice(0, 10); }
    run();
  }

  /* three-paycheck months */
  var pc = $("#t-pay");
  if (pc) {
    bind(pc, function () {
      var first = new Date(($("#p-first").value || "2027-01-08") + "T12:00:00"), year = parseInt($("#p-year").value, 10);
      var pay = num($("#p-amt")), bills = num($("#p-bills"));
      var d = new Date(first), byMonth = {};
      while (d.getFullYear() > year) d = new Date(d.getTime() - 14 * 864e5);
      while (d.getFullYear() < year) d = new Date(d.getTime() + 14 * 864e5);
      while (d.getFullYear() === year) { var m = d.getMonth(); (byMonth[m] = byMonth[m] || []).push(new Date(d)); d = new Date(d.getTime() + 14 * 864e5); }
      var names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], html = "", three = [];
      for (var i = 0; i < 12; i++) {
        var l = byMonth[i] || [];
        if (l.length === 3) three.push(names[i]);
        html += "<tr" + (l.length === 3 ? ' class="ok"' : "") + "><td>" + names[i] + "</td><td>" + l.map(function (x) { return x.getDate(); }).join(", ") + "</td><td>" + l.length + (l.length === 3 ? " (extra)" : "") + "</td></tr>";
      }
      $("#p-rows").innerHTML = html;
      $("#p-three").textContent = three.length ? three.join(" and ") : "none";
      $("#p-extra").textContent = fmt(pay * three.length, 0);
      $("#p-per").textContent = fmt(bills / 2, 0);
      $("#p-left").textContent = fmt(pay - bills / 2, 0);
    });
  }
  /* no-spend challenge */
  var ns = $("#t-nospend");
  if (ns) {
    var fNs = function () {
      var days = parseInt($("#n-days").value, 10), avg = num($("#n-avg"));
      var d0 = $("#n-date").value ? new Date($("#n-date").value + "T12:00:00") : new Date();
      var key = "ns" + days, got = store.get(key, {}), html = "", count = 0, streak = 0, best = 0;
      for (var i = 1; i <= days; i++) {
        var dt = new Date(d0.getTime() + (i - 1) * 864e5);
        if (got[i]) { count++; streak++; best = Math.max(best, streak); } else streak = 0;
        html += "<button type=button class='env" + (got[i] ? " on" : "") + "' data-n='" + i + "' aria-pressed='" + !!got[i] + "'><small style='display:block;font-size:11px;opacity:.7'>" + dt.toLocaleDateString("en-US", { month: "short" }) + "</small>" + dt.getDate() + "</button>";
      }
      $("#n-grid").innerHTML = html;
      $("#n-count").textContent = count + " of " + days;
      $("#n-best").textContent = best + " days";
      $("#n-saved").textContent = fmt(count * avg, 0);
      $("#n-pot").textContent = fmt(days * avg, 0);
      $$("#n-grid .env").forEach(function (b) { b.addEventListener("click", function () { got[b.dataset.n] = !got[b.dataset.n]; store.set(key, got); fNs(); }); });
    };
    if (!$("#n-date").value) $("#n-date").value = new Date().toISOString().slice(0, 10);
    bind(ns, fNs);
  }

  /* 26-week challenge */
  var w26 = $("#t-26");
  if (w26) {
    var fW26 = function () {
      var goal = num($("#x-goal")), mode = $("#x-mode").value, done = store.get("w26", {});
      var d0 = $("#x-date").value ? new Date($("#x-date").value + "T12:00:00") : new Date();
      var step = goal / 351, rows = "", saved = 0, total = 0; /* 1+2+...+26 = 351 */
      for (var i = 1; i <= 26; i++) {
        var amt = mode === "flat" ? goal / 26 : mode === "up" ? step * i : step * (27 - i);
        total += amt; if (done[i]) saved += amt;
        rows += "<tr" + (done[i] ? ' class="ok"' : "") + "><td><label><input type=checkbox data-x='" + i + "'" + (done[i] ? " checked" : "") + "> Week " + i + "</label></td><td>" + dateStr(new Date(d0.getTime() + (i - 1) * 7 * 864e5)) + "</td><td>" + fmt(amt, 2) + "</td></tr>";
      }
      $("#x-rows").innerHTML = rows;
      $("#x-saved").textContent = fmt(saved, 2); $("#x-left").textContent = fmt(total - saved, 2);
      $("#x-week").textContent = fmt(goal / 26, 2);
      $("#x-bar").style.width = (total ? saved / total * 100 : 0) + "%";
      $$("#x-rows input").forEach(function (c) { c.addEventListener("change", function () { done[c.dataset.x] = c.checked; store.set("w26", done); fW26(); }); });
    };
    if (!$("#x-date").value) $("#x-date").value = new Date().toISOString().slice(0, 10);
    $("#x-reset").addEventListener("click", function () { store.set("w26", {}); fW26(); });
    bind(w26, fW26);
  }

  /* penny challenge */
  var pen = $("#t-penny");
  if (pen) {
    var fPen = function () {
      var unit = num($("#y-unit")) || 0.01, rev = $("#y-mode").value === "rev", got = store.get("penny", {}), html = "", saved = 0, total = 0, n = 0;
      for (var i = 1; i <= 365; i++) {
        var v = (rev ? 366 - i : i) * unit; total += v;
        if (got[i]) { saved += v; n++; }
        html += "<button type=button class='env sm" + (got[i] ? " on" : "") + "' data-y='" + i + "' title='Day " + i + "'>" + fmt(v, 2) + "</button>";
      }
      $("#y-grid").innerHTML = html;
      $("#y-total").textContent = fmt(total, 2); $("#y-saved").textContent = fmt(saved, 2); $("#y-days").textContent = n + " of 365";
      $("#y-bar").style.width = saved / total * 100 + "%";
      $$("#y-grid .env").forEach(function (b) { b.addEventListener("click", function () { got[b.dataset.y] = !got[b.dataset.y]; store.set("penny", got); fPen(); }); });
    };
    bind(pen, fPen);
  }

  /* credit card payoff */
  var cc = $("#t-cc");
  if (cc) {
    var payoff = function (bal, r, pay) {
      var m = 0, int = 0;
      while (bal > 0.005 && m < 1200) { var i = bal * r; if (pay <= i) return { m: Infinity, i: Infinity }; int += i; bal = bal + i - pay; m++; }
      return { m: m, i: int };
    };
    bind(cc, function () {
      var bal = num($("#c-bal")), r = num($("#c-apr")) / 1200, pay = num($("#c-pay")), tgt = num($("#c-months"));
      var a = payoff(bal, r, pay);
      $("#c-time").textContent = isFinite(a.m) ? months(a.m) : "never";
      $("#c-int").textContent = isFinite(a.i) ? fmt(a.i, 0) : "–";
      $("#c-total").textContent = isFinite(a.i) ? fmt(bal + a.i, 0) : "–";
      var need = r ? bal * r / (1 - Math.pow(1 + r, -tgt)) : bal / tgt;
      $("#c-need").textContent = fmt(need, 2);
      $("#c-needint").textContent = fmt(need * tgt - bal, 0);
      var minPay = function (b) { return Math.max(25, b * 0.01 + b * r); }, b = bal, m2 = 0, i2 = 0;
      while (b > 0.005 && m2 < 1200) { var it = b * r; i2 += it; b = b + it - Math.min(b + it, minPay(b)); m2++; }
      $("#c-min").textContent = "Paying only a typical minimum (1% + interest, at least 25) would take " + months(m2) + " and cost " + fmt(i2, 0) + " in interest." + (isFinite(a.m) ? " Your plan saves " + fmt(Math.max(0, i2 - a.i), 0) + "." : " Your payment does not cover the monthly interest; raise it.");
    });
  }

  /* cash stuffing */
  var DEN = [100, 50, 20, 10, 5, 1];
  rowsTool("#t-cash", "cash", [
    { n: "Groceries", a: 400 }, { n: "Gas", a: 160 }, { n: "Eating out", a: 80 }, { n: "Personal care", a: 40 }, { n: "Fun money", a: 60 }, { n: "Gifts sinking fund", a: 50 }
  ], [{ k: "n", label: "Envelope", type: "text", def: "Envelope" }, { k: "a", label: "Per month", def: 50 }],
  function (data) {
    var per = parseFloat($("#h-checks").value), tot = 0, need = {}, out = "";
    DEN.forEach(function (d) { need[d] = 0; });
    data.forEach(function (r) {
      var amt = Math.round((parseFloat(r.a) || 0) / per); tot += amt;
      var left = amt, parts = [];
      DEN.forEach(function (d) { if (d === 100 && !$("#h-100").checked) return; var c = Math.floor(left / d); if (c) { parts.push(c + "×" + d); need[d] += c; left -= c * d; } });
      out += "<tr><td>" + esc(r.n || "Envelope") + "</td><td>" + fmt(amt, 0) + "</td><td>" + (parts.join(" + ") || "–") + "</td></tr>";
    });
    $("#h-rows").innerHTML = out;
    $("#h-total").textContent = fmt(tot, 0);
    $("#h-month").textContent = fmt(tot * per, 0);
    $("#h-bills").textContent = DEN.filter(function (d) { return need[d]; }).map(function (d) { return need[d] + " × " + fmt(d, 0); }).join(", ") || "–";
  });

  /* net worth */
  var nwA = null, nwL = null;
  function nwUpdate() {
    var a = nwA, l = nwL;
    if (!a || !l || !$("#w-net")) return;
    var sa = a.reduce(function (s, r) { return s + (parseFloat(r.a) || 0); }, 0), sl = l.reduce(function (s, r) { return s + (parseFloat(r.a) || 0); }, 0);
    $("#w-assets").textContent = fmt(sa, 0); $("#w-debts").textContent = fmt(sl, 0); $("#w-net").textContent = fmt(sa - sl, 0);
    $("#w-ratio").textContent = sa ? Math.round(sl / sa * 100) + "% of assets" : "–";
  }
  rowsTool("#t-nwa", "nwa", [{ n: "Checking and savings", a: 4200 }, { n: "Retirement accounts", a: 12500 }, { n: "Investments", a: 3000 }, { n: "Car (resale value)", a: 9000 }],
    [{ k: "n", label: "Asset", type: "text", def: "Asset" }, { k: "a", label: "Value", def: 0 }], function (d) { nwA = d; nwUpdate(); });
  rowsTool("#t-nwl", "nwl", [{ n: "Car loan", a: 7800 }, { n: "Credit cards", a: 1900 }, { n: "Student loans", a: 18000 }],
    [{ k: "n", label: "Debt", type: "text", def: "Debt" }, { k: "a", label: "Balance", def: 0 }], function (d) { nwL = d; nwUpdate(); });
  /* hourly to salary */
  var hs = $("#t-hourly");
  if (hs) bind(hs, function () {
    var rate = num($("#s-rate")), hrs = num($("#s-hours")), wks = num($("#s-weeks")), tax = num($("#s-tax")) / 100, ot = num($("#s-ot"));
    var year = rate * hrs * wks + rate * 1.5 * ot * wks, net = year * (1 - tax);
    $("#s-year").textContent = fmt(year, 0); $("#s-month").textContent = fmt(year / 12, 0);
    $("#s-bi").textContent = fmt(year / 26, 0); $("#s-week").textContent = fmt(year / 52, 0);
    $("#s-net").textContent = fmt(net, 0) + " a year, " + fmt(net / 12, 0) + " a month";
    $("#s-day").textContent = fmt(rate * hrs / 5, 0);
  });

  /* compound interest */
  var ci = $("#t-ci");
  if (ci) bind(ci, function () {
    var p = num($("#i-start")), m = num($("#i-month")), r = num($("#i-rate")) / 100, y = Math.min(80, Math.round(num($("#i-years"))));
    var bal = p, put = p, rows = "";
    for (var k = 1; k <= y; k++) {
      for (var j = 0; j < 12; j++) { bal = bal * (1 + r / 12) + m; put += m; }
      if (k <= 10 || k % 5 === 0 || k === y) rows += "<tr><td>Year " + k + "</td><td>" + fmt(put, 0) + "</td><td>" + fmt(bal - put, 0) + "</td><td>" + fmt(bal, 0) + "</td></tr>";
    }
    $("#i-end").textContent = fmt(bal, 0); $("#i-put").textContent = fmt(put, 0); $("#i-int").textContent = fmt(bal - put, 0);
    $("#i-rows").innerHTML = rows;
    $("#i-72").textContent = r > 0 ? "At " + (r * 100).toFixed(1) + "%, money doubles in about " + (72 / (r * 100)).toFixed(1) + " years (rule of 72)." : "";
  });

  /* tick tables: $5 challenge and biweekly challenge */
  function tickTable(id, key, build) {
    var root = $(id); if (!root) return;
    $$("input[type=date]", root).forEach(function (d) { if (!d.value) d.value = new Date().toISOString().slice(0, 10); });
    var f = function () {
      var done = store.get(key, {}), list = build(), rows = "", saved = 0, total = 0;
      list.forEach(function (it, i) {
        var n = i + 1; total += it.a; if (done[n]) saved += it.a;
        rows += "<tr" + (done[n] ? ' class="ok"' : "") + "><td><label><input type=checkbox data-t='" + n + "'" + (done[n] ? " checked" : "") + "> " + it.l + "</label></td><td>" + it.d + "</td><td>" + fmt(it.a, 2) + "</td></tr>";
      });
      $(".t-rows", root).innerHTML = rows;
      $(".t-total", root).textContent = fmt(total, 2); $(".t-saved", root).textContent = fmt(saved, 2); $(".t-left", root).textContent = fmt(total - saved, 2);
      $(".bar i", root).style.width = (total ? saved / total * 100 : 0) + "%";
      $$(".t-rows input", root).forEach(function (c) { c.addEventListener("change", function () { done[c.dataset.t] = c.checked; store.set(key, done); f(); }); });
    };
    $(".t-reset", root).addEventListener("click", function () { store.set(key, {}); f(); });
    bind(root, f);
  }
  tickTable("#t-five", "five", function () {
    var n = Math.max(1, Math.min(365, parseInt($("#v-count").value, 10) || 52)), den = num($("#v-den")) || 5, per = $("#v-per").value;
    var d0 = new Date($("#v-date").value + "T12:00:00"), step = per === "week" ? 7 : 1, out = [];
    for (var i = 0; i < n; i++) out.push({ l: (per === "week" ? "Week " : "Day ") + (i + 1), d: dateStr(new Date(d0.getTime() + i * step * 864e5)), a: den });
    return out;
  });
  tickTable("#t-bi", "biw", function () {
    var start = num($("#b2-start")), step = num($("#b2-step")), d0 = new Date($("#b2-date").value + "T12:00:00"), out = [];
    for (var i = 0; i < 26; i++) out.push({ l: "Payday " + (i + 1), d: dateStr(new Date(d0.getTime() + i * 14 * 864e5)), a: start + step * i });
    return out;
  });

  /* Christmas savings */
  var xm = $("#t-xmas");
  if (xm) bind(xm, function () {
    var yr = parseInt($("#c2-year").value, 10), people = num($("#c2-people")), gift = num($("#c2-gift")), extra = num($("#c2-extra")), have = num($("#c2-have"));
    var total = people * gift + extra, need = Math.max(0, total - have), due = new Date(yr + "-12-01T12:00:00"), now = new Date();
    var wks = Math.max(1, (due - now) / (7 * 864e5)), mos = Math.max(1, (due - now) / (30.437 * 864e5));
    $("#c2-total").textContent = fmt(total, 0); $("#c2-need").textContent = fmt(need, 0);
    $("#c2-week").textContent = fmt(need / wks, 2); $("#c2-month").textContent = fmt(need / mos, 2); $("#c2-check").textContent = fmt(need / Math.max(1, wks / 2), 2);
    $("#c2-left").textContent = Math.round(wks) + " weeks until December 1, " + yr;
  });

  /* credit utilization */
  rowsTool("#t-util", "util", [{ n: "Card A", b: 450, l: 2000 }, { n: "Card B", b: 1200, l: 3000 }, { n: "Store card", b: 0, l: 800 }],
    [{ k: "n", label: "Card", type: "text", def: "Card" }, { k: "b", label: "Balance", def: 0 }, { k: "l", label: "Credit limit", def: 1000 }],
    function (data) {
      var b = 0, l = 0, worst = 0, out = "";
      data.forEach(function (r) { var bb = parseFloat(r.b) || 0, ll = parseFloat(r.l) || 0; b += bb; l += ll; var u = ll ? bb / ll * 100 : 0; worst = Math.max(worst, u); out += "<li>" + esc(r.n || "Card") + ": " + u.toFixed(0) + "%</li>"; });
      var u = l ? b / l * 100 : 0;
      $("#u-total").textContent = u.toFixed(1) + "%"; $("#u-worst").textContent = worst.toFixed(0) + "%";
      $("#u-30").textContent = fmt(Math.max(0, b - l * 0.3), 0); $("#u-10").textContent = fmt(Math.max(0, b - l * 0.1), 0);
      $("#u-list").innerHTML = out;
      $("#u-band").textContent = u < 10 ? "Excellent: under 10%." : u < 30 ? "Good: under 30%." : u < 50 ? "Fair: try to get under 30%." : "High: paying this down could help your score.";
    });
})();
