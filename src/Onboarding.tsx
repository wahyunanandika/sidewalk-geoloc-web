import { useEffect, useState } from "react";
import { fetchClasses, type ClassInfo } from "./api";
import type { Dict } from "./i18n";
import { FlowDiagram, GpsDiagram, PhoneNeeds, ShootingDiagram } from "./Illustrations";
import { CONFIG } from "./config";

const SEEN_KEY = "sog_onboarding_seen";

export function onboardingSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export default function Onboarding({ t, onClose }: { t: Dict; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [dontShow, setDontShow] = useState(false);
  const [classes, setClasses] = useState<ClassInfo[]>([]);

  useEffect(() => {
    // daftar kelas langsung dari model di backend; kalau gagal, pakai daftar yang sudah diketahui
    fetchClasses().then(setClasses).catch(() => setClasses([]));
  }, []);
  const classList: ClassInfo[] = classes.length
    ? classes
    : Object.keys(t.classNames).map((name) => ({ name, color: "#8a968f" }));

  const slides = [
    {
      title: t.s1Title,
      body: (
        <>
          <p>{t.s1Body}</p>
          <div className="pair">
            <img src="img/sample_photo_172550.jpg" alt="" />
            <img src="img/qgis_172550.jpg" alt="" />
          </div>
          <p className="cap">{t.s1Cap}</p>
        </>
      ),
    },
    {
      title: t.sDetTitle,
      body: (
        <>
          <p>{t.sDetBody}</p>
          <div className="pair">
            <figure>
              <img src="img/example_seg.jpg" alt="" onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }} />
              <figcaption>{t.sDetSeg}</figcaption>
            </figure>
            <figure>
              <img src="img/example_det.jpg" alt="" onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }} />
              <figcaption>{t.sDetDet}</figcaption>
            </figure>
          </div>
          <h3 className="mini">{t.sDetClasses}</h3>
          <div className="chips">
            {classList.map((c) => (
              <span className="chip" key={c.name}><i style={{ background: c.color }} />{t.classNames[c.name] || c.name}</span>
            ))}
          </div>
        </>
      ),
    },
    {
      title: t.s2Title,
      body: (
        <>
          <p>{t.s2Body}</p>
          <FlowDiagram labels={t.s2Flow} />
          <p>
            <a href={CONFIG.paperUrl} target="_blank" rel="noreferrer">{t.s2Link} ↗</a>
          </p>
        </>
      ),
    },
    {
      title: t.s3Title,
      body: (
        <div className="side">
          <PhoneNeeds />
          <div>
            <ol className="steps">{t.s3Items.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="cap">{t.s3Note}</p>
          </div>
        </div>
      ),
    },
    {
      title: t.s4Title,
      body: (
        <>
          <ShootingDiagram heightLabel={t.s4Height} />
          <ul className="checks">{t.s4Items.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      ),
    },
    {
      title: t.s5Title,
      body: (
        <>
          <p>{t.s5Body}</p>
          <GpsDiagram />
          <div className="pair">
            <figure><img src="img/qgis_172550.jpg" alt="" /><figcaption>{t.s5CapOpen}</figcaption></figure>
            <figure><img src="img/qgis_173043.jpg" alt="" /><figcaption>{t.s5CapTree}</figcaption></figure>
          </div>
          <p className="cap">
            {t.s5Src}:{" "}
            <a href="https://doi.org/10.1093/forestry/cpw031" target="_blank" rel="noreferrer">Tomaštík et al. 2017 (Forestry)</a>
            {" · "}
            <a href="https://arxiv.org/abs/2603.26706" target="_blank" rel="noreferrer">arXiv:2603.26706</a>
          </p>
        </>
      ),
    },
    {
      title: t.s6Title,
      body: <ul className="checks">{t.s6Items.map((s) => <li key={s}>{s}</li>)}</ul>,
    },
  ];
  const last = i === slides.length - 1;

  const close = () => {
    if (dontShow) {
      try { localStorage.setItem(SEEN_KEY, "1"); } catch { /* storage tidak tersedia */ }
    }
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" && !last) setI(i + 1);
      if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="modal">
        <button className="x" onClick={close} aria-label={t.close}>×</button>
        <div className="modal-step">{i + 1} / {slides.length}</div>
        <h2 id="ob-title">{slides[i].title}</h2>
        <div className="modal-body">{slides[i].body}</div>
        <div className="modal-foot">
          <label className="dont">
            <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} /> {t.dontShow}
          </label>
          <div className="dots">
            {slides.map((_, k) => (
              <button key={k} className={k === i ? "dot on" : "dot"} onClick={() => setI(k)} aria-label={`${k + 1}`} />
            ))}
          </div>
          <div className="nav">
            {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>{t.back}</button>}
            {!last && <button className="btn" onClick={() => setI(i + 1)}>{t.next}</button>}
            {last && <button className="btn" onClick={close}>{t.start}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
