import { useBrand } from '../brands/active'
const icons = {
  cup: (
    <>
      <path
        fill="#ffb309"
        d="M7 3H2v4q0 6 7 6l2 2v3H7v3h10v-3h-4v-3l2-2q7 0 7-6V3h-5v2h3q0 6-4 6H8Q4 11 4 5h3Z"
      />
      <path fill="#ffdc27" d="M6 2h12v6a6 7 0 0 1-12 0Z" />
      <path fill="white" d="M8 4h2v6H8z" />
    </>
  ),
  play: (
    <>
      <path d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 23 5 20Z" />
    </>
  ),
  pause: (
    <>
      <path d="M5 4h5v16H5zm9 0h5v16h-5z" />
    </>
  ),
  gear: (
    <>
      <path
        fillRule="evenodd"
        d="M10 1h4l1 3 2 1 3-.5 2 4-2 2v3l2 2-2 4-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-4 2-2v-3l-2-2 2-4 3 .5 2-1zM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0"
      />
    </>
  ),
  music: <path d="M9 5 21 2v14a4 3.5 0 1 1-3-3.4V7L12 8.5V18a4 3.5 0 1 1-3-3.4Z" />,
  musicOff: (
    <>
      <path d="M9 5 21 2v14a4 3.5 0 1 1-3-3.4V7L12 8.5V18a4 3.5 0 1 1-3-3.4Z" />
      <path d="M3 3 21 21" stroke="#102954" strokeWidth="5" />
      <path d="M3 3 21 21" stroke="#ff8678" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  sound: (
    <>
      <path d="M2 8h4l6-5v18l-6-5H2Z" />
      <path
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        d="M15 8q4 4 0 8m3-11q7 7 0 14"
      />
    </>
  ),
  mute: (
    <>
      <path d="M2 8h4l6-5v18l-6-5H2Z" />
      <path stroke="currentColor" strokeWidth="2.6" d="M15 9l7 7m0-7-7 7" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="11" fill="#ff9502" />
      <circle cx="12" cy="11" r="9" stroke="#ffe765" strokeWidth="2.5" fill="#ffbf00" />
      <path fill="#fff991" d="m12 4 4 7-4 7-4-7z" />
    </>
  ),
  star: (
    <>
      <path fill="#ffcf09" d="m12 1 3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z" />
    </>
  ),
  magnet: (
    <>
      <path fill="none" stroke="#ff5246" strokeWidth="6" d="M5 4v9a7 7 0 0 0 14 0V4" />
      <path d="M2 3h6v5H2zm14 0h6v5h-6z" />
    </>
  ),
  shield: (
    <>
      <path fill="#46faff" d="m12 1 10 4q0 14-10 18Q2 19 2 5Z" />
    </>
  ),
  road: (
    <>
      <path d="M5 2h14l4 20H1zm6 2v6h2V4zm0 10v6h2v-6z" fillRule="evenodd" />
    </>
  ),
  again: (
    <>
      <path d="M4 4v7h7L8 8a6 6 0 1 1-1 7H3A10 10 0 1 0 6 5Z" />
    </>
  ),
}

export function Icon({ name }: { name: keyof typeof icons }) {
  const coin = useBrand((s) => s.assets.coin)
  if (name === 'coin' && coin) return <img className="coinImage" src={coin} alt="" />
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      {icons[name]}
    </svg>
  )
}
