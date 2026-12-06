import s from "./home.module.css";

/** The round "free · private · no sign-up" sticker; its ring turns slowly (still under reduced motion). */
export function Sticker() {
  const text = "FREE · PRIVATE · NO SIGN-UP · NO UPLOADS · ";
  return (
    <div className={s.sticker} aria-hidden="true">
      <svg viewBox="0 0 200 200" className={s.stickerRing}>
        <defs>
          <path id="sticker-circle" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0" />
        </defs>
        <text>
          <textPath href="#sticker-circle" startOffset="0" textLength="452">
            {text}
          </textPath>
        </text>
      </svg>
      <svg viewBox="0 0 24 24" className={s.stickerStar}>
        <path d="M12 2.5 13.9 9.3 21 9.6 15.3 13.8 17.4 20.6 12 16.6 6.6 20.6 8.7 13.8 3 9.6 10.1 9.3z" fill="currentColor" />
      </svg>
    </div>
  );
}
