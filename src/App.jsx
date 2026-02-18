import React, { useEffect, useMemo, useState } from "react";

/**
 * INPAS Kapel App — Persoonlike Stil Tyd (Afrikaans)
 * - “Daaglikse Kapel” vloei: Begin → Gebed → Stilte → Skrif → Amen
 * - Ingeboude stilte-tyd timer
 * - Gebedsjoernaal (stoor plaaslik in jou blaaier)
 * - Standaard Bybelweergawe: Afrikaans 1953 (soek via Bible.com)
 *
 * Belangrik:
 * - Plaas jou INPAS-logo by: public/inpas-logo.png
 * - YouVersion/Bible.com word oopgemaak in ’n nuwe venster/oortjie.
 */

const INPAS_LOGO = "/inpas-logo.png";
const YT_PLAYLIST_ID = "PLstjxhP36JR86zHgrYkgt4zJJc7zF1Qxk";

const dae = [
  "Sondag",
  "Maandag",
  "Dinsdag",
  "Woensdag",
  "Donderdag",
  "Vrydag",
  "Saterdag",
];

const VLOEI = [
  { key: "begin", titel: "Begin" },
  { key: "gebed", titel: "Gebed" },
  { key: "stilte", titel: "Stilte" },
  { key: "skrif", titel: "Skrif" },
  { key: "amen", titel: "Amen" },
];

function gebruikPlaaslikeStoor(sleutel, aanvanklik) {
  const [waarde, setWaarde] = useState(() => {
    try {
      const raw = localStorage.getItem(sleutel);
      return raw ? JSON.parse(raw) : aanvanklik;
    } catch {
      return aanvanklik;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(sleutel, JSON.stringify(waarde));
    } catch {
      // ignoreer
    }
  }, [sleutel, waarde]);
  return [waarde, setWaarde];
}

function kryVolgendePublikasie(nou = new Date()) {
  // Nuwe gebede: Ma/Wo/Vr om 09:00
  const publikasieDae = [1, 3, 5];
  const vandag = nou.getDay();
  const volgende = publikasieDae
    .map((d) => {
      let verskil = (d - vandag + 7) % 7;
      if (verskil === 0 && nou.getHours() >= 9) verskil = 7;
      return { d, verskil };
    })
    .sort((a, b) => a.verskil - b.verskil)[0];

  const datum = new Date(nou);
  datum.setDate(nou.getDate() + volgende.verskil);
  datum.setHours(9, 0, 0, 0);
  return datum;
}

function formaatAftelling(ms) {
  const sek = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(sek / 86400);
  const ure = Math.floor((sek % 86400) / 3600);
  const min = Math.floor((sek % 3600) / 60);
  const s = sek % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d ? d + "d " : ""}${pad(ure)}:${pad(min)}:${pad(s)}`;
}

function bouBybelSkakel(verwysing, weergaweKode) {
  // Bible.com het nie altyd ’n “perfekte” kode vir elke vertaling nie.
  // Ons gebruik ’n soektog sodat dit betroubaar werk.
  const teks = (verwysing || "").trim();
  if (!teks) return "https://www.bible.com";
  const q = encodeURIComponent(`${teks} ${weergaweKode}`);
  return `https://www.bible.com/search/bible?q=${q}`;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function StilteTimer({ standaardMinute = 3, kapelModus }) {
  const [minute, setMinute] = useState(standaardMinute);
  const [hardloop, setHardloop] = useState(false);
  const [oor, setOor] = useState(standaardMinute * 60);

  useEffect(() => {
    setOor(minute * 60);
  }, [minute]);

  useEffect(() => {
    if (!hardloop) return;
    if (oor <= 0) {
      setHardloop(false);
      return;
    }
    const t = setInterval(() => setOor((x) => x - 1), 1000);
    return () => clearInterval(t);
  }, [hardloop, oor]);

  const mm = Math.floor(oor / 60);
  const ss = oor % 60;

  return (
    <div
      className={
        "rounded-3xl p-4 shadow-sm ring-1 " +
        (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-lg font-semibold">Stilte-tyd</div>
          <div className="text-sm opacity-80">
            Sit net in God se teenwoordigheid. Laat gedagtes kom en gaan.
          </div>
        </div>
        <div className="text-right text-xs opacity-80">
          <div className="font-mono text-base">{pad2(mm)}:{pad2(ss)}</div>
          {oor === 0 && <div className="mt-1">Klaar.</div>}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label className="block text-sm font-medium">Minute</label>
          <input
            type="number"
            min={1}
            max={20}
            value={minute}
            onChange={(e) => setMinute(Math.max(1, Math.min(20, Number(e.target.value || 3))))}
            className={
              "mt-1 w-full rounded-2xl px-3 py-2 text-sm outline-none ring-1 " +
              (kapelModus
                ? "bg-slate-950/40 ring-white/15 focus:ring-white/30"
                : "bg-white ring-black/10 focus:ring-black/20")
            }
          />
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-end gap-2">
          <button
            onClick={() => setHardloop((v) => !v)}
            className={
              "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
              (kapelModus
                ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
            }
          >
            {hardloop ? "Pouse" : "Begin"}
          </button>
          <button
            onClick={() => {
              setHardloop(false);
              setOor(minute * 60);
            }}
            className={
              "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
              (kapelModus
                ? "bg-white/10 ring-white/15 hover:bg-white/15"
                : "bg-black/5 ring-black/10 hover:bg-black/10")
            }
          >
            Herstel
          </button>
          <div className="ml-auto flex flex-wrap gap-2">
            {[2, 3, 5].map((m) => (
              <button
                key={m}
                onClick={() => setMinute(m)}
                className={
                  "rounded-2xl px-3 py-2 text-sm ring-1 transition " +
                  (kapelModus
                    ? "bg-white/5 ring-white/10 hover:bg-white/10"
                    : "bg-black/5 ring-black/10 hover:bg-black/10")
                }
              >
                {m} min
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={
          "mt-4 rounded-2xl p-3 text-sm ring-1 " +
          (kapelModus ? "bg-black/20 ring-white/10" : "bg-black/5 ring-black/10")
        }
      >
        <div className="font-semibold">’n Eenvoudige fokus</div>
        <div className="mt-1 opacity-80">Sê stilweg: “Here, ek is hier.” Elke keer as jou gedagtes afdwaal, keer terug na dié sin.</div>
      </div>
    </div>
  );
}

function VloeiKop({ stapIndex, setStapIndex, kapelModus }) {
  return (
    <div
      className={
        "rounded-3xl p-4 ring-1 shadow-sm " +
        (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs opacity-80">Daaglikse Kapel</div>
          <div className="text-lg font-semibold">
            {VLOEI[stapIndex].titel}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {VLOEI.map((s, i) => (
            <button
              key={s.key}
              onClick={() => setStapIndex(i)}
              className={
                "rounded-full px-3 py-1 text-xs font-medium ring-1 transition " +
                (i === stapIndex
                  ? kapelModus
                    ? "bg-indigo-400/20 ring-indigo-300/25"
                    : "bg-indigo-600/10 ring-indigo-700/20"
                  : kapelModus
                    ? "bg-white/5 ring-white/10 hover:bg-white/10"
                    : "bg-black/5 ring-black/10 hover:bg-black/10")
              }
            >
              {s.titel}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() => setStapIndex((i) => Math.max(0, i - 1))}
          disabled={stapIndex === 0}
          className={
            "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition disabled:opacity-50 " +
            (kapelModus
              ? "bg-white/10 ring-white/15 hover:bg-white/15"
              : "bg-black/5 ring-black/10 hover:bg-black/10")
          }
        >
          Terug
        </button>
        <button
          onClick={() => setStapIndex((i) => Math.min(VLOEI.length - 1, i + 1))}
          disabled={stapIndex === VLOEI.length - 1}
          className={
            "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition disabled:opacity-50 " +
            (kapelModus
              ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
              : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
          }
        >
          Volgende
        </button>

        <div className="ml-auto text-xs opacity-80">
          Stap {stapIndex + 1} van {VLOEI.length}
        </div>
      </div>
    </div>
  );
}

export default function InpasKapelApp() {
  const [kapelModus, setKapelModus] = useState(true);
  const [stapIndex, setStapIndex] = useState(0);

  const [nou, setNou] = useState(() => new Date());
  const volgendePublikasie = useMemo(() => kryVolgendePublikasie(nou), [nou]);
  const aftelling = useMemo(
    () => formaatAftelling(volgendePublikasie - nou),
    [volgendePublikasie, nou]
  );

  const [verwysing, setVerwysing] = useState("Psalm 23");
  const [weergawe, setWeergawe] = useState("AFR1953");
  const bybelSkakel = useMemo(
    () => bouBybelSkakel(verwysing, weergawe),
    [verwysing, weergawe]
  );

  const [joernaal, setJoernaal] = gebruikPlaaslikeStoor("inpas_joernaal", []);
  const [joernaalTeks, setJoernaalTeks] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNou(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const stoorJoernaal = () => {
    const teks = joernaalTeks.trim();
    if (!teks) return;
    const item = {
      id: (crypto?.randomUUID?.() || String(Date.now())) + "",
      tyd: new Date().toISOString(),
      teks,
    };
    setJoernaal([item, ...joernaal]);
    setJoernaalTeks("");
  };

  const herbegin = () => {
    setStapIndex(0);
    setJoernaalTeks("");
  };

  const stap = VLOEI[stapIndex].key;

  return (
    <div
      className={
        "min-h-screen w-full " +
        (kapelModus
          ? "bg-slate-950 text-slate-100"
          : "bg-slate-50 text-slate-900")
      }
    >
      {/* sagte vignette */}
      <div
        className={
          "pointer-events-none fixed inset-0 " +
          (kapelModus
            ? "bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.08),rgba(0,0,0,0.85))]"
            : "bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.06),rgba(255,255,255,0.0))]")
        }
      />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-3">
          <img
            src={INPAS_LOGO}
            alt="INPAS"
            className={
              "h-10 w-10 rounded-full ring-1 object-contain p-1 " +
              (kapelModus ? "bg-slate-900 ring-white/10" : "bg-white ring-black/10")
            }
          />
          <div>
            <div className="text-sm opacity-80">INPAS</div>
            <div className="text-lg font-semibold">Kapel</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden text-right text-xs opacity-80 sm:block">
            <div className="font-medium">Nuwe begeleide gebede</div>
            <div>
              Ma · Wo · Vr — volgende op {dae[volgendePublikasie.getDay()]} {volgendePublikasie.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
            <div className="font-mono">{aftelling}</div>
          </div>
          <button
            onClick={() => setKapelModus((v) => !v)}
            className={
              "rounded-2xl px-3 py-2 text-sm shadow-sm ring-1 transition " +
              (kapelModus
                ? "bg-white/10 ring-white/15 hover:bg-white/15"
                : "bg-black/5 ring-black/10 hover:bg-black/10")
            }
          >
            {kapelModus ? "Kapel-modus" : "Dag-modus"}
          </button>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-6xl gap-6 px-4 pb-10">
        <VloeiKop stapIndex={stapIndex} setStapIndex={setStapIndex} kapelModus={kapelModus} />

        {/* INHOUD */}
        {stap === "begin" && (
          <div className="grid gap-6 md:grid-cols-5">
            <section className="md:col-span-3">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <h1 className="text-xl font-semibold">Welkom by jou Stil Tyd</h1>
                <p className="mt-2 text-sm opacity-80 leading-relaxed">
                  Neem ’n oomblik. Asem stadig in en uit. Jy is nie haastig nie.
                  Hierdie app help jou om te luister, te bid, en in die Skrif te bly.
                </p>

                <div
                  className={
                    "mt-4 rounded-2xl p-3 text-sm ring-1 " +
                    (kapelModus ? "bg-black/20 ring-white/10" : "bg-black/5 ring-black/10")
                  }
                >
                  <div className="font-semibold">Vandag se eenvoudige rigting</div>
                  <ol className="mt-2 list-decimal pl-5 space-y-1 opacity-90">
                    <li>Begin met ’n begeleide gebed.</li>
                    <li>Sit vir ’n paar minute in stilte.</li>
                    <li>Lees ’n Skrifgedeelte stadig.</li>
                    <li>Skryf 2–3 sinne in jou joernaal.</li>
                    <li>Sluit af met “Amen”.</li>
                  </ol>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setStapIndex(1)}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                        : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
                    }
                  >
                    Begin nou
                  </button>
                  <button
                    onClick={() => setVerwysing("Psalm 23")}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-white/10 ring-white/15 hover:bg-white/15"
                        : "bg-black/5 ring-black/10 hover:bg-black/10")
                    }
                  >
                    Stel Skrif voor (Psalm 23)
                  </button>
                </div>
              </div>
            </section>

            <section className="md:col-span-2">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <div className="text-lg font-semibold">Standaard Bybelweergawe</div>
                <p className="mt-1 text-sm opacity-80">
                  Ons stel dit op Afrikaans 1953. (Bible.com word gebruik vir die soektog.)
                </p>
                <div className="mt-4">
                  <label className="block text-sm font-medium">Weergawe</label>
                  <select
                    value={weergawe}
                    onChange={(e) => setWeergawe(e.target.value)}
                    className={
                      "mt-1 w-full rounded-2xl px-3 py-2 text-sm outline-none ring-1 " +
                      (kapelModus
                        ? "bg-slate-950/40 ring-white/15 focus:ring-white/30"
                        : "bg-white ring-black/10 focus:ring-black/20")
                    }
                  >
                    <option value="AFR1953">Afrikaans 1953 (AFR1953)</option>
                    <option value="AFR">Afrikaans (AFR)</option>
                    <option value="NIV">NIV</option>
                    <option value="ESV">ESV</option>
                    <option value="KJV">KJV</option>
                  </select>
                </div>
              </div>
            </section>
          </div>
        )}

        {stap === "gebed" && (
          <div className="grid gap-6 md:grid-cols-5">
            <section className="md:col-span-3">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">Begeleide Gebed</h2>
                    <p className="mt-1 text-sm opacity-80">
                      Druk speel. As jy klaar is, gaan aan na “Stilte”.
                    </p>
                  </div>
                  <button
                    onClick={() => setStapIndex(2)}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                        : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
                    }
                  >
                    Ek is klaar → Stilte
                  </button>
                </div>

                <div className="mt-4 aspect-video w-full overflow-hidden rounded-2xl ring-1 ring-black/10">
                  <iframe
                    title="INPAS Begeleide Gebede"
                    className="h-full w-full"
                    src={`https://www.youtube.com/embed/videoseries?list=${YT_PLAYLIST_ID}&rel=0`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>

                <div
                  className={
                    "mt-4 rounded-2xl p-3 text-sm ring-1 " +
                    (kapelModus ? "bg-black/20 ring-white/10" : "bg-black/5 ring-black/10")
                  }
                >
                  <div className="font-semibold">Kort gebed voor jy begin</div>
                  <div className="mt-1 opacity-90">
                    “Here, maak my hart oop. Help my om te luister en te vertrou.”
                  </div>
                </div>
              </div>
            </section>

            <section className="md:col-span-2">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <div className="text-lg font-semibold">Skrif-voorstel</div>
                <p className="mt-1 text-sm opacity-80">
                  Kies nou al ’n gedeelte om ná die stilte te lees.
                </p>
                <div className="mt-3">
                  <label className="block text-sm font-medium">Skrifgedeelte</label>
                  <input
                    value={verwysing}
                    onChange={(e) => setVerwysing(e.target.value)}
                    className={
                      "mt-1 w-full rounded-2xl px-3 py-2 text-sm outline-none ring-1 " +
                      (kapelModus
                        ? "bg-slate-950/40 ring-white/15 focus:ring-white/30"
                        : "bg-white ring-black/10 focus:ring-black/20")
                    }
                    placeholder="bv. Johannes 15:1–8"
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Psalm 23", "Matteus 6:9-13", "Romeine 8", "Filippense 4:6-7"].map((r) => (
                    <button
                      key={r}
                      onClick={() => setVerwysing(r)}
                      className={
                        "rounded-2xl px-3 py-2 text-sm ring-1 transition " +
                        (kapelModus
                          ? "bg-white/5 ring-white/10 hover:bg-white/10"
                          : "bg-black/5 ring-black/10 hover:bg-black/10")
                      }
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {stap === "stilte" && (
          <div className="grid gap-6 md:grid-cols-5">
            <section className="md:col-span-3">
              <StilteTimer standaardMinute={3} kapelModus={kapelModus} />
            </section>
            <section className="md:col-span-2">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <div className="text-lg font-semibold">Vra een vraag</div>
                <div className="mt-2 text-sm opacity-80 leading-relaxed">
                  Terwyl jy stil is, vra: <span className="font-semibold">“Here, wat wil U vandag vir my wys?”</span>
                  Moenie jaag vir antwoorde nie—bly net oop.
                </div>
                <button
                  onClick={() => setStapIndex(3)}
                  className={
                    "mt-4 w-full rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                    (kapelModus
                      ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                      : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
                  }
                >
                  Gaan aan na Skrif
                </button>
              </div>
            </section>
          </div>
        )}

        {stap === "skrif" && (
          <div className="grid gap-6 md:grid-cols-5">
            <section className="md:col-span-3">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <h2 className="text-xl font-semibold">Lees die Skrif</h2>
                <p className="mt-1 text-sm opacity-80">
                  Maak oop in YouVersion/Bible.com. Lees stadig—meer as een keer.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium">Skrifgedeelte</label>
                    <input
                      value={verwysing}
                      onChange={(e) => setVerwysing(e.target.value)}
                      className={
                        "mt-1 w-full rounded-2xl px-3 py-2 text-sm outline-none ring-1 " +
                        (kapelModus
                          ? "bg-slate-950/40 ring-white/15 focus:ring-white/30"
                          : "bg-white ring-black/10 focus:ring-black/20")
                      }
                      placeholder="bv. Psalm 121"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Weergawe</label>
                    <select
                      value={weergawe}
                      onChange={(e) => setWeergawe(e.target.value)}
                      className={
                        "mt-1 w-full rounded-2xl px-3 py-2 text-sm outline-none ring-1 " +
                        (kapelModus
                          ? "bg-slate-950/40 ring-white/15 focus:ring-white/30"
                          : "bg-white ring-black/10 focus:ring-black/20")
                      }
                    >
                      <option value="AFR1953">Afrikaans 1953 (AFR1953)</option>
                      <option value="AFR">Afrikaans (AFR)</option>
                      <option value="NIV">NIV</option>
                      <option value="ESV">ESV</option>
                      <option value="KJV">KJV</option>
                      <option value="NLT">NLT</option>
                    </select>
                  </div>
                </div>

                <a
                  href={bybelSkakel}
                  target="_blank"
                  rel="noreferrer"
                  className={
                    "mt-4 block rounded-2xl px-4 py-3 text-center text-sm font-medium ring-1 transition " +
                    (kapelModus
                      ? "bg-indigo-400/15 ring-indigo-300/25 hover:bg-indigo-400/20"
                      : "bg-indigo-600/10 ring-indigo-700/20 hover:bg-indigo-600/15")
                  }
                >
                  Maak oop in YouVersion / Bible.com
                </a>

                <div
                  className={
                    "mt-4 rounded-2xl p-3 text-sm ring-1 " +
                    (kapelModus ? "bg-black/20 ring-white/10" : "bg-black/5 ring-black/10")
                  }
                >
                  <div className="font-semibold">Kort Lectio-riglyne</div>
                  <ol className="mt-2 list-decimal pl-5 space-y-1 opacity-90">
                    <li>Lees: Wat sê dit?</li>
                    <li>Let op: Watter woord/vers tref my?</li>
                    <li>Reageer: Wat wil ek vir God sê?</li>
                    <li>Rus: Sit vir 1 minuut stil.</li>
                  </ol>
                </div>

                <button
                  onClick={() => setStapIndex(4)}
                  className={
                    "mt-4 rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                    (kapelModus
                      ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                      : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
                  }
                >
                  Gaan aan na Amen
                </button>
              </div>
            </section>

            <section className="md:col-span-2">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <div className="text-lg font-semibold">Gebedsjoernaal</div>
                <p className="mt-1 text-sm opacity-80">
                  Skryf 2–3 sinne: Wat het uitgestaan? Wat is God se uitnodiging vandag?
                </p>

                <textarea
                  value={joernaalTeks}
                  onChange={(e) => setJoernaalTeks(e.target.value)}
                  className={
                    "mt-3 w-full min-h-28 rounded-2xl px-3 py-2 text-sm outline-none ring-1 " +
                    (kapelModus
                      ? "bg-slate-950/40 ring-white/15 focus:ring-white/30"
                      : "bg-white ring-black/10 focus:ring-black/20")
                  }
                  placeholder="Skryf hier…"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={stoorJoernaal}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                        : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
                    }
                  >
                    Stoor
                  </button>
                  <button
                    onClick={() => setJoernaalTeks("")}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-white/10 ring-white/15 hover:bg-white/15"
                        : "bg-black/5 ring-black/10 hover:bg-black/10")
                    }
                  >
                    Maak skoon
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  {joernaal.length === 0 ? (
                    <div className="text-sm opacity-80">Nog geen inskrywings nie.</div>
                  ) : (
                    joernaal.slice(0, 3).map((j) => (
                      <div
                        key={j.id}
                        className={
                          "rounded-2xl p-3 text-sm ring-1 " +
                          (kapelModus
                            ? "bg-black/20 ring-white/10"
                            : "bg-black/5 ring-black/10")
                        }
                      >
                        <div className="text-xs opacity-70">
                          {new Date(j.tyd).toLocaleString()}
                        </div>
                        <div className="mt-1 whitespace-pre-wrap opacity-90">{j.teks}</div>
                      </div>
                    ))
                  )}

                  {joernaal.length > 3 && (
                    <div className="text-xs opacity-70">
                      Wys net die laaste 3 hier.
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {stap === "amen" && (
          <div className="grid gap-6 md:grid-cols-5">
            <section className="md:col-span-3">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <h2 className="text-xl font-semibold">Amen</h2>
                <p className="mt-2 text-sm opacity-80 leading-relaxed">
                  Sluit af met dankbaarheid. Jy kan jou dag ingaan met rustigheid en vertroue.
                </p>

                <div
                  className={
                    "mt-4 rounded-2xl p-3 text-sm ring-1 " +
                    (kapelModus ? "bg-black/20 ring-white/10" : "bg-black/5 ring-black/10")
                  }
                >
                  <div className="font-semibold">Afsluitingsgebed</div>
                  <div className="mt-1 opacity-90">
                    “Here, dankie vir U teenwoordigheid. Help my om te leef wat ek vandag gehoor het.
                    Lei my in liefde, nederigheid en gehoorsaamheid. Amen.”
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={herbegin}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-emerald-400/15 ring-emerald-300/25 hover:bg-emerald-400/20"
                        : "bg-emerald-600/10 ring-emerald-700/20 hover:bg-emerald-600/15")
                    }
                  >
                    Begin weer
                  </button>
                  <button
                    onClick={() => setStapIndex(3)}
                    className={
                      "rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                      (kapelModus
                        ? "bg-white/10 ring-white/15 hover:bg-white/15"
                        : "bg-black/5 ring-black/10 hover:bg-black/10")
                    }
                  >
                    Terug na Skrif
                  </button>
                </div>
              </div>
            </section>

            <section className="md:col-span-2">
              <div
                className={
                  "rounded-3xl p-4 shadow-sm ring-1 " +
                  (kapelModus ? "bg-white/5 ring-white/10" : "bg-white ring-black/10")
                }
              >
                <div className="text-lg font-semibold">Jou opsomming</div>
                <div className="mt-2 text-sm opacity-80">
                  <div><span className="font-medium">Skrif:</span> {verwysing}</div>
                  <div><span className="font-medium">Weergawe:</span> {weergawe}</div>
                  <div className="mt-2"><span className="font-medium">Joernaal-inskrywings:</span> {joernaal.length}</div>
                </div>

                <button
                  onClick={() => window.open(bybelSkakel, "_blank", "noreferrer")}
                  className={
                    "mt-4 w-full rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                    (kapelModus
                      ? "bg-indigo-400/15 ring-indigo-300/25 hover:bg-indigo-400/20"
                      : "bg-indigo-600/10 ring-indigo-700/20 hover:bg-indigo-600/15")
                  }
                >
                  Maak Skrif weer oop
                </button>

                <button
                  onClick={() => {
                    setJoernaal([]);
                  }}
                  className={
                    "mt-2 w-full rounded-2xl px-4 py-2 text-sm font-medium ring-1 transition " +
                    (kapelModus
                      ? "bg-white/10 ring-white/15 hover:bg-white/15"
                      : "bg-black/5 ring-black/10 hover:bg-black/10")
                  }
                >
                  Vee joernaal uit (hierdie toestel)
                </button>

                <div className="mt-3 text-xs opacity-70">
                  Let wel: Joernaal word plaaslik gestoor in jou blaaier.
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="relative mx-auto max-w-6xl px-4 pb-10 text-center text-xs opacity-70">
        © {new Date().getFullYear()} INPAS — “Wees stil en weet dat Ek God is.” (Psalm 46:10)
      </footer>
    </div>
  );
}
