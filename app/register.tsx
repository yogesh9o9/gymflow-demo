"use client";
import { useState, useRef, useEffect } from "react";
import {
  Camera,
  CameraOff,
  RefreshCw,
  ImagePlus,
  Check,
  CheckCircle2,
  X,
  UserRound,
  Smartphone,
  ShieldCheck,
  ScanFace,
  Wallet,
  Upload,
} from "lucide-react";
import { Member, plans, price, mid, dateText, Snapshot } from "./model";
export type Act = (data: Record<string, unknown>) => Promise<Snapshot | null>;
function square(src: CanvasImageSource, w: number, h: number, mirror = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 480;
  const ctx = c.getContext("2d")!,
    s = Math.min(w, h);
  if (!s) throw Error("Camera not ready");
  if (mirror) {
    ctx.translate(480, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 480, 480);
  const data = c.toDataURL("image/jpeg", 0.82);
  return data.length < 235000 ? data : c.toDataURL("image/jpeg", 0.6);
}
function Selfie({
  photo,
  change,
}: {
  photo: string;
  change: (s: string) => void;
}) {
  const [live, setLive] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const stream = useRef<MediaStream | null>(null),
    video = useRef<HTMLVideoElement>(null),
    camera = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null),
    token = useRef(0);
  function stop() {
    token.current++;
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
    setLoading(false);
    setLive(false);
  }
  useEffect(() => {
    function hidden() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      token.current++;
      stream.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);
  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      camera.current?.click();
      return;
    }
    const tag = ++token.current;
    setLoading(true);
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      if (tag !== token.current) {
        next.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = next;
      setLive(true);
      const v = video.current!;
      v.srcObject = next;
      await v.play();
      setLoading(false);
    } catch {
      if (token.current === tag) {
        stop();
        setError(
          "Live camera unavailable. Use your phone camera below, or upload a photo.",
        );
      }
    }
  }
  function take() {
    const v = video.current!;
    try {
      change(square(v, v.videoWidth, v.videoHeight, true));
      stop();
      setError("");
    } catch {
      setError("Wait for the camera, then try again.");
    }
  }
  async function sample() {
    stop();
    setError("");
    try {
      const source = new Image();
      source.src = "/roster.webp";
      await source.decode();
      const c = document.createElement("canvas");
      c.width = c.height = 480;
      c.getContext("2d")!.drawImage(
        source,
        0,
        0,
        source.naturalWidth / 3,
        source.naturalHeight / 2,
        0,
        0,
        480,
        480,
      );
      change(square(c, 480, 480));
    } catch {
      setError("Could not open the sample. Please choose a file.");
    }
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    stop();
    if (f.size > 20000000) {
      setError("Select a photo under 20 MB.");
      return;
    }
    const url = URL.createObjectURL(f),
      img = new Image();
    try {
      img.src = url;
      await img.decode();
      change(square(img, img.naturalWidth, img.naturalHeight));
      setError("");
    } catch {
      setError("Cannot open this image. Try a JPEG or PNG.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return (
    <>
      <div className="finder">
        <video ref={video} playsInline autoPlay muted hidden={!live} />
        {!live &&
          (photo ? (
            <img src={photo} alt="Selfie preview" />
          ) : (
            <ScanFace size={72} strokeWidth={1.2} />
          ))}
        {live && <span className="faceguide" />}
      </div>
      <input
        hidden
        type="file"
        accept="image/*"
        capture="user"
        ref={camera}
        onChange={upload}
        aria-label="Use phone camera"
      />
      <input
        hidden
        type="file"
        accept="image/*"
        ref={file}
        onChange={upload}
        aria-label="Photo file"
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions centered">
        {live ? (
          <>
            <button
              className="btn dark"
              type="button"
              disabled={loading}
              onClick={take}
            >
              <Camera />
              Capture
            </button>
            <button className="btn" type="button" onClick={stop}>
              <CameraOff />
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              className="btn dark"
              type="button"
              disabled={loading}
              onClick={error ? () => camera.current?.click() : start}
            >
              {photo ? <RefreshCw /> : <Camera />}
              {loading
                ? "Opening…"
                : error
                  ? "Phone camera"
                  : photo
                    ? "Retake"
                    : "Take selfie"}
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => file.current?.click()}
            >
              <ImagePlus />
              Upload photo
            </button>
          </>
        )}
      </div>
      {!live && !loading && !photo && (
        <button className="link sample" type="button" onClick={sample}>
          Use a sample photo
        </button>
      )}
      {loading && !live && (
        <button type="button" className="link" onClick={stop}>
          Cancel camera
        </button>
      )}
    </>
  );
}
export default function Register({
  act,
  busy,
  close,
  review,
}: {
  act: Act;
  busy: boolean;
  close: () => void;
  review: (m: Member) => void;
}) {
  const [stage, setStage] = useState(0),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [plan, setPlan] = useState(0),
    [photo, setPhoto] = useState(""),
    [wa, setWa] = useState(true),
    [consent, setConsent] = useState(false),
    [done, setDone] = useState<Member | null>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage, done]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (stage < 2) {
      setStage(stage + 1);
      return;
    }
    const res = await act({
      type: "register",
      name: name.trim(),
      phone,
      photo,
      plan,
      wa,
      consent,
    });
    if (res) setDone(res.club.members[0]);
  }
  async function pay() {
    const res = await act({
      type: "payment",
      member: done!.id,
      plan,
      mode: "Online",
    });
    if (res) setDone(res.club.members.find((m) => m.id === done!.id)!);
  }
  return (
    <div className="registration">
      <div className="regtop">
        <span className="brand">
          <img src="/favicon.svg" alt="" />
          GymFlow
        </span>
        <button className="btn regclose" disabled={busy} onClick={close}>
          <X />
          Close
        </button>
      </div>
      <main className="regcard">
        <div className="regbanner">
          <span className="eyebrow">IRON CLUB</span>
          <h1>
            {done
              ? "Welcome, " + done.name.split(" ")[0] + "!"
              : "Join the club"}
          </h1>
        </div>
        {done ? (
          <div className="regbody success">
            <img className="portrait" src={photo} alt="Your photo" />
            <h2>
              <CheckCircle2 />{" "}
              {done.until ? "Membership active" : "Registration complete"}
            </h2>
            <p>
              {done.name} · {mid(done.id)}
            </p>
            <div className="inset">
              <div className="between">
                <b>{plans[plan].label}</b>
                <b>{price(plans[plan].fee)}</b>
              </div>
              <p>
                {done.until
                  ? "Valid through " + dateText(done.until, true)
                  : "Pay at reception or try the payment demo."}
              </p>
            </div>
            {!done.until && (
              <button className="btn lime wide" disabled={busy} onClick={pay}>
                <Wallet />
                Simulate online payment
              </button>
            )}
            <button
              className="btn wide dark"
              disabled={busy}
              onClick={() => review(done)}
            >
              View in dashboard
            </button>
            <button className="link" disabled={busy} onClick={close}>
              Finish
            </button>
            <p className="note">
              Private demo · No money collected or messages sent.
            </p>
          </div>
        ) : (
          <form className="regbody" onSubmit={submit}>
            <div className="steps">
              {["Details", "Photo", "Review"].map((x, i) => (
                <span key={x} className={stage >= i ? "reached" : ""}>
                  <i>{i < stage ? <Check size={15} /> : i + 1}</i>
                  {x}
                </span>
              ))}
            </div>
            {stage === 0 ? (
              <>
                <h2>Member details</h2>
                <p>Private demo. Use a test name and number.</p>
                <label>
                  Full name
                  <input
                    required
                    minLength={2}
                    maxLength={60}
                    pattern=".*\S.*\S.*"
                    value={name}
                    placeholder="Your full name"
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="off"
                  />
                </label>
                <label>
                  Mobile number
                  <span className="phone">
                    <span>+91</span>
                    <input
                      autoComplete="off"
                      required
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[6-9][0-9]{9}"
                      title="Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9"
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="10-digit number"
                    />
                  </span>
                </label>
                <fieldset>
                  <legend>Choose a plan</legend>
                  <div className="planGrid">
                    {plans.map((p, i) => (
                      <button
                        key={i}
                        type="button"
                        className={plan === i ? "chosen" : ""}
                        aria-pressed={plan === i}
                        onClick={() => setPlan(i)}
                      >
                        <span>{p.label}</span>
                        <b>{price(p.fee)}</b>
                        {plan === i && <CheckCircle2 size={17} />}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : stage === 1 ? (
              <>
                <h2>Take your member photo</h2>
                <p>
                  Centre your face in the frame. You can retake the photo before
                  submitting.
                </p>
                <Selfie photo={photo} change={setPhoto} />
                <p className="note">
                  Your photo stays on this device until you submit.
                </p>
              </>
            ) : (
              <>
                <h2>Review your details</h2>
                <div className="personal">
                  <img src={photo} alt="Selfie" />
                  <div>
                    <b>{name}</b>
                    <p>+91 {phone}</p>
                  </div>
                </div>
                <div className="between inset">
                  <b>{plans[plan].label} plan</b>
                  <strong>{price(plans[plan].fee)}</strong>
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  I agree to store my details and photo in this private demo
                  until the owner deletes my profile or resets the demo.
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={wa}
                    onChange={(e) => setWa(e.target.checked)}
                  />
                  Include me in simulated WhatsApp reminders. No messages will
                  be sent.
                </label>
              </>
            )}
            <div className="actions stepfoot">
              {stage > 0 && (
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => setStage(stage - 1)}
                >
                  Back
                </button>
              )}
              <button
                className="btn lime"
                key={stage}
                disabled={
                  busy || (stage === 1 && !photo) || (stage === 2 && !consent)
                }
                type="submit"
              >
                {busy
                  ? "Saving…"
                  : [
                      "Continue to photo",
                      "Review details",
                      "Submit registration",
                    ][stage]}
              </button>
            </div>
          </form>
        )}
      </main>
      <p className="regbottom">
        <ShieldCheck size={16} />
        Private GymFlow demo
      </p>
    </div>
  );
}
